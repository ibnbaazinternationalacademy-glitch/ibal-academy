"use client";

/* ============================================================
   NOOR — the React layer of the intelligence engine.
   Owns conversations, memory, settings, the prompt library and
   the tool log; pumps provider events into messages. The UI in
   components/noor never touches a provider directly — it asks
   this store, and the store asks the provider the settings
   name. Persistence follows the main app's law: debounced save,
   pagehide flush, quiet in private mode.
   ============================================================ */

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type {
  NoorAttachment, NoorContext, NoorConversation, NoorMemory, NoorMessage,
  NoorReceipt, NoorReasoning, NoorSavedPrompt, NoorSettings, NoorStoreV2,
} from "./types";
import { convoToMarkdown, download, emptyNoor, exportAll, loadNoor, memoryToText, saveNoor } from "./storage";
import { resolveProvider, type GenerateEvent } from "./providers";
import { logAttempt, modeOf, runTool } from "./tools";
import { seedMemory, seedPrompts, titleFrom } from "./prompts";

/* the words currently arriving — held apart until the answer stands */
type StreamState = {
  convoId: string;
  text: string;
  reasoning?: NoorReasoning;
  receipts: NoorReceipt[];
} | null;

export type NoorApi = {
  store: NoorStoreV2;
  hydrated: boolean;
  ctx: NoorContext;
  /* the room's cursor */
  currentId: string | null;
  setCurrentId: (id: string | null) => void;
  current: NoorConversation | null;
  /* the words arriving */
  stream: StreamState;
  isStreaming: boolean;
  /* asking */
  ask: (text: string, attachments?: NoorAttachment[], toolId?: string, opts?: { temporary?: boolean }) => void;
  stop: () => void;
  regenerate: () => void;
  continueLast: () => void;
  forkFrom: (messageId: string) => void;
  editUser: (messageId: string, newText: string) => void;
  rate: (messageId: string, r: "up" | "down" | null) => void;
  /* conversation governance */
  patchConvo: (id: string, patch: Partial<NoorConversation>) => void;
  deleteConvo: (id: string) => void;
  duplicateConvo: (id: string) => void;
  renameConvo: (id: string, title: string) => void;
  exportConvo: (id: string) => void;
  addFolder: (name: string) => void;
  removeFolder: (name: string) => void;
  /* memory governance */
  addMemory: (text: string, source?: NoorMemory["source"], scope?: NoorMemory["scope"]) => void;
  toggleMemory: (id: string) => void;
  deleteMemory: (id: string) => void;
  clearMemory: () => void;
  exportMemory: () => void;
  /* prompt library */
  savePrompt: (name: string, body: string) => void;
  deletePrompt: (id: string) => void;
  /* settings + data */
  updateSettings: (patch: Partial<NoorSettings>) => void;
  setScratchpad: (text: string) => void;
  clearAllData: () => void;
  exportAllData: () => void;
  finishOnboarding: () => void;
};

const Ctx = createContext<NoorApi | null>(null);

export function useNoor(): NoorApi {
  const v = useContext(Ctx);
  if (!v) throw new Error("useNoor outside NoorProvider");
  return v;
}

export function NoorProvider({ ctx, children }: { ctx: NoorContext; children: React.ReactNode }) {
  const [store, setStore] = useState<NoorStoreV2>(emptyNoor);
  const [hydrated, setHydrated] = useState(false);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [stream, setStream] = useState<StreamState>(null);

  /* refs mirror the state so ask() never reads a stale closure */
  const storeRef = useRef(store);
  const currentIdRef = useRef(currentId);
  const streamRef = useRef(stream);
  const ctxRef = useRef(ctx);
  const abortRef = useRef<AbortController | null>(null);
  storeRef.current = store;
  currentIdRef.current = currentId;
  streamRef.current = stream;
  ctxRef.current = ctx;

  /* ---- hydration + migration + one-time seeding ---------------- */
  useEffect(() => {
    const s = loadNoor();
    setStore(s);
    setHydrated(true);
    const first = s.convos.filter((c) => !c.pinned && !c.archived).sort((a, b) => b.updated - a.updated)[0];
    if (first) setCurrentId(first.id);
  }, []);

  /* memory seeded once from the profile, then governed by the user */
  useEffect(() => {
    if (!hydrated || store.seeded) return;
    setStore((s) => ({ ...s, memory: seedMemory(ctxRef.current), seeded: true }));
  }, [hydrated, store.seeded]);

  /* the prompt library is born with its room's seeds, once */
  useEffect(() => {
    if (!hydrated || store.prompts.length) return;
    setStore((s) => (s.prompts.length ? s : { ...s, prompts: seedPrompts(modeOf(ctxRef.current.role)) }));
  }, [hydrated, store.prompts.length]);

  /* ---- persistence: debounced, flushed on the way out ----------- */
  useEffect(() => {
    if (!hydrated) return;
    const t = window.setTimeout(() => saveNoor(store), 400);
    return () => window.clearTimeout(t);
  }, [store, hydrated]);

  useEffect(() => {
    const flush = () => { if (storeRef.current && storeRef.current.convos.length) saveNoor(storeRef.current); };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(); });
    return () => window.removeEventListener("pagehide", flush);
  }, []);

  useEffect(() => () => abortRef.current?.abort(), []);

  /* ---- the current conversation --------------------------------- */
  const current = useMemo(
    () => store.convos.find((c) => c.id === currentId) ?? null,
    [store.convos, currentId],
  );

  /* ---- finalizing a stream into a message ------------------------ */
  const finalize = useCallback((convoId: string, st: NonNullable<StreamState>, opts: { stopped?: boolean; sources?: NoorMessage["sources"]; followUps?: string[]; model?: string; errorText?: string }) => {
    const text = opts.errorText ?? st.text;
    if (!text.trim() && !st.receipts.length && !opts.stopped) return;
    const msg: NoorMessage = {
      id: `n${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      who: "noor",
      text:
        text.trim() ||
        (opts.stopped ? "Stopped before the first word arrived — nothing was kept, nothing was guessed." : ""),
      at: Date.now(),
      receipts: st.receipts.length ? st.receipts : undefined,
      reasoning: st.reasoning,
      sources: opts.sources,
      followUps: opts.followUps,
      model: opts.model,
      stopped: opts.stopped === true,
      rating: null,
    };
    setStore((s) => ({
      ...s,
      convos: s.convos.map((c) =>
        c.id === convoId ? { ...c, updated: Date.now(), messages: [...c.messages, msg] } : c,
      ),
    }));
  }, []);

  /* ---- asking ---------------------------------------------------- */
  const ask = useCallback((raw: string, attachments: NoorAttachment[] = [], toolId?: string, opts?: { temporary?: boolean }) => {
    const q = raw.trim();
    if (!q && attachments.length === 0) return;

    const s = storeRef.current;
    const c0 = ctxRef.current;

    /* resolve the conversation */
    let convoId = currentIdRef.current;
    let convo = s.convos.find((c) => c.id === convoId);
    if (!convo || convo.archived) {
      const now = Date.now();
      const created: NoorConversation = {
        id: `c${now}-${Math.random().toString(36).slice(2, 7)}`,
        title: titleFrom(q || attachments[0]?.name || "A new conversation"),
        folder: "",
        tags: [],
        pinned: false,
        favorite: false,
        archived: false,
        temporary: opts?.temporary === true,
        mode: modeOf(c0.role),
        created: now,
        updated: now,
        messages: [],
      };
      convoId = created.id;
      setStore((st) => ({ ...st, convos: [created, ...st.convos].slice(0, 80) }));
      setCurrentId(convoId);
      convo = created;
    }

    const target = convoId!;
    const userMsg: NoorMessage = {
      id: `u${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      who: "you",
      text: q,
      at: Date.now(),
      attachments: attachments.length ? attachments : undefined,
    };

    setStore((st) => ({
      ...st,
      convos: st.convos.map((c) =>
        c.id === target
          ? {
              ...c,
              title: c.messages.length === 0 ? titleFrom(q || attachments[0]?.name || c.title) : c.title,
              updated: Date.now(),
              messages: [...c.messages, userMsg],
            }
          : c,
      ),
    }));

    /* "remember this" — a memory written by the hand, confirmed honestly */
    const rem = q.match(/^remember(?: that| this)?[:,]?\s+(.{3,})/i);
    if (rem && !toolId) {
      const text = rem[1].trim();
      const mem: NoorMemory = { id: `m${Date.now()}`, text, source: "you", scope: "permanent", on: true, at: Date.now() };
      window.setTimeout(() => {
        setStore((st) => ({
          ...st,
          memory: [mem, ...st.memory].slice(0, 60),
          convos: st.convos.map((c) =>
            c.id === target
              ? {
                  ...c,
                  updated: Date.now(),
                  messages: [
                    ...c.messages,
                    {
                      id: `n${Date.now()}`, who: "noor" as const, at: Date.now(),
                      text: `Kept: “${text}” — it now lives in the memory panel, marked as *you asked to keep*. Silence or delete it there anytime; it will not travel anywhere beyond this device.`,
                      reasoning: { summary: "Wrote a memory at your hand's request", steps: ["Parsed the request", "Wrote to the memory panel", "Confirmed honestly"] },
                    },
                  ],
                }
              : c,
          ),
        }));
      }, 420);
      return;
    }

    /* build the request — history, memories, context */
    const history = [...(convo!.messages ?? []), userMsg]
      .filter((m) => m.text.trim())
      .slice(-24)
      .map((m) => ({ role: m.who === "you" ? ("user" as const) : ("assistant" as const), content: m.text }));

    const memories = s.settings.memoryEnabled
      ? s.memory.filter((m) => m.on).map((m) => m.text)
      : [];

    const provider = resolveProvider(s.settings);
    const ctrl = new AbortController();
    abortRef.current?.abort();
    abortRef.current = ctrl;

    setStream({ convoId: target, text: "", receipts: [] });

    const handle = (e: GenerateEvent) => {
      if (ctrl.signal.aborted && e.type !== "done") return;
      if (e.type === "reasoning") {
        setStream((st) => (st ? { ...st, reasoning: { summary: e.summary, steps: e.steps } } : st));
      } else if (e.type === "receipt") {
        setStream((st) => (st ? { ...st, receipts: [...st.receipts, e.receipt] } : st));
        setStore((st) => ({
          ...st,
          toolLog: logAttempt(st.toolLog, { ...e.receipt, question: q || toolId || "handed tool" }),
        }));
      } else if (e.type === "delta") {
        setStream((st) => (st && st.convoId === target ? { ...st, text: st.text + e.text } : st));
      } else if (e.type === "done") {
        const st = streamRef.current;
        if (st && st.convoId === target) finalize(target, st, { sources: e.sources, followUps: e.followUps, model: e.model });
        setStream((cur) => (cur && cur.convoId === target ? null : cur));
        abortRef.current = null;
      } else if (e.type === "error") {
        const st = streamRef.current;
        if (st && st.convoId === target) finalize(target, st, { errorText: e.message });
        setStream((cur) => (cur && cur.convoId === target ? null : cur));
        abortRef.current = null;
      }
    };

    provider
      .generate(
        {
          history,
          context: c0,
          mode: modeOf(c0.role),
          memories,
          tool: toolId ? { id: toolId, question: q || toolByIdLabel(toolId) } : undefined,
          attachments: attachments.length ? attachments : undefined,
          speed: s.settings.speed,
          signal: ctrl.signal,
        },
        handle,
      )
      .catch((err: unknown) => {
        finalize(target, streamRef.current ?? { convoId: target, text: "", receipts: [] }, {
          errorText: `Something faltered inside the engine: ${err instanceof Error ? err.message : "unknown"}. The room is still here; ask again.`,
        });
        setStream(null);
        abortRef.current = null;
      });
  }, [finalize]);

  const stop = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    const st = streamRef.current;
    if (st) {
      finalize(st.convoId, st, { stopped: true });
      setStream(null);
    }
  }, [finalize]);

  const regenerate = useCallback(() => {
    const c = storeRef.current.convos.find((x) => x.id === currentIdRef.current);
    if (!c) return;
    const lastYou = [...c.messages].reverse().find((m) => m.who === "you");
    if (!lastYou) return;
    /* drop every noor message after the last user word */
    setStore((st) => ({
      ...st,
      convos: st.convos.map((x) =>
        x.id === c.id
          ? { ...x, messages: x.messages.slice(0, x.messages.lastIndexOf(lastYou) + 1) }
          : x,
      ),
    }));
    window.setTimeout(() => ask(lastYou.text, lastYou.attachments ?? []), 40);
  }, [ask]);

  const continueLast = useCallback(() => {
    ask("Continue.");
  }, [ask]);

  const forkFrom = useCallback((messageId: string) => {
    const c = storeRef.current.convos.find((x) => x.id === currentIdRef.current);
    if (!c) return;
    const idx = c.messages.findIndex((m) => m.id === messageId);
    if (idx < 0) return;
    const now = Date.now();
    const fork: NoorConversation = {
      ...c,
      id: `c${now}-${Math.random().toString(36).slice(2, 7)}`,
      title: `Forked — ${c.title}`,
      pinned: false,
      favorite: false,
      tags: [],
      created: now,
      updated: now,
      messages: c.messages.slice(0, idx + 1).map((m) => ({ ...m, id: `${m.id}f${now % 100000}` })),
    };
    setStore((st) => ({ ...st, convos: [fork, ...st.convos].slice(0, 80) }));
    setCurrentId(fork.id);
  }, []);

  const editUser = useCallback((messageId: string, newText: string) => {
    const c = storeRef.current.convos.find((x) => x.id === currentIdRef.current);
    if (!c) return;
    const idx = c.messages.findIndex((m) => m.id === messageId);
    if (idx < 0) return;
    const edited: NoorMessage = { ...c.messages[idx], text: newText.trim(), edited: true, at: Date.now() };
    setStore((st) => ({
      ...st,
      convos: st.convos.map((x) =>
        x.id === c.id ? { ...x, messages: [...x.messages.slice(0, idx), edited] } : x,
      ),
    }));
    window.setTimeout(() => ask(newText.trim(), edited.attachments ?? []), 40);
  }, [ask]);

  const rate = useCallback((messageId: string, r: "up" | "down" | null) => {
    setStore((st) => ({
      ...st,
      convos: st.convos.map((c) =>
        c.id === currentIdRef.current
          ? { ...c, messages: c.messages.map((m) => (m.id === messageId ? { ...m, rating: r } : m)) }
          : c,
      ),
    }));
  }, []);

  /* ---- conversation governance ----------------------------------- */
  const patchConvo = useCallback((id: string, patch: Partial<NoorConversation>) => {
    setStore((s) => ({ ...s, convos: s.convos.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
  }, []);

  const deleteConvo = useCallback((id: string) => {
    setStore((s) => ({ ...s, convos: s.convos.filter((c) => c.id !== id) }));
    if (currentIdRef.current === id) setCurrentId(null);
  }, []);

  const duplicateConvo = useCallback((id: string) => {
    const c = storeRef.current.convos.find((x) => x.id === id);
    if (!c) return;
    const now = Date.now();
    const copy: NoorConversation = {
      ...c,
      id: `c${now}-${Math.random().toString(36).slice(2, 7)}`,
      title: `Copy — ${c.title}`,
      pinned: false,
      created: now,
      updated: now,
      messages: c.messages.map((m) => ({ ...m, id: `${m.id}d${now % 100000}` })),
    };
    setStore((s) => ({ ...s, convos: [copy, ...s.convos].slice(0, 80) }));
  }, []);

  const renameConvo = useCallback((id: string, title: string) => {
    const t = title.trim();
    if (!t) return;
    patchConvo(id, { title: t.slice(0, 80) });
  }, [patchConvo]);

  const exportConvo = useCallback((id: string) => {
    const c = storeRef.current.convos.find((x) => x.id === id);
    if (!c) return;
    download(`${c.title.replace(/[^\w\u0600-\u06FF -]/g, "").slice(0, 40) || "conversation"}.md`, convoToMarkdown(c), "text/markdown");
  }, []);

  const addFolder = useCallback((name: string) => {
    const n = name.trim().toLowerCase().replace(/\s+/g, "-").slice(0, 24);
    if (!n) return;
    setStore((s) => (s.folders.includes(n) ? s : { ...s, folders: [...s.folders, n] }));
  }, []);

  const removeFolder = useCallback((name: string) => {
    setStore((s) => ({
      ...s,
      folders: s.folders.filter((f) => f !== name),
      convos: s.convos.map((c) => (c.folder === name ? { ...c, folder: "" } : c)),
    }));
  }, []);

  /* ---- memory governance ------------------------------------------ */
  const addMemory = useCallback((text: string, source: NoorMemory["source"] = "you", scope: NoorMemory["scope"] = "permanent") => {
    const t = text.trim();
    if (!t) return;
    setStore((s) => ({
      ...s,
      memory: [{ id: `m${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, text: t.slice(0, 240), source, scope, on: true, at: Date.now() }, ...s.memory].slice(0, 60),
    }));
  }, []);

  const toggleMemory = useCallback((id: string) => {
    setStore((s) => ({ ...s, memory: s.memory.map((m) => (m.id === id ? { ...m, on: !m.on } : m)) }));
  }, []);

  const deleteMemory = useCallback((id: string) => {
    setStore((s) => ({ ...s, memory: s.memory.filter((m) => m.id !== id) }));
  }, []);

  const clearMemory = useCallback(() => {
    setStore((s) => ({ ...s, memory: [] }));
  }, []);

  const exportMemory = useCallback(() => {
    download("noor-memory.txt", memoryToText(storeRef.current.memory));
  }, []);

  /* ---- prompt library ---------------------------------------------- */
  const savePrompt = useCallback((name: string, body: string) => {
    if (!body.trim()) return;
    const p: NoorSavedPrompt = {
      id: `p${Date.now()}`,
      name: (name.trim() || body.trim().slice(0, 28)).slice(0, 40),
      body: body.trim().slice(0, 600),
      mode: modeOf(ctxRef.current.role),
    };
    setStore((s) => ({ ...s, prompts: [p, ...s.prompts].slice(0, 60) }));
  }, []);

  const deletePrompt = useCallback((id: string) => {
    setStore((s) => ({ ...s, prompts: s.prompts.filter((p) => p.id !== id) }));
  }, []);

  /* ---- settings + data ---------------------------------------------- */
  const updateSettings = useCallback((patch: Partial<NoorSettings>) => {
    setStore((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  }, []);

  const setScratchpad = useCallback((text: string) => {
    setStore((s) => ({ ...s, scratchpad: text.slice(0, 8000) }));
  }, []);

  const clearAllData = useCallback(() => {
    setStore((s) => ({ ...s, convos: [], memory: [], toolLog: [], prompts: seedPrompts(modeOf(ctxRef.current.role)), seeded: true }));
    setCurrentId(null);
  }, []);

  const exportAllData = useCallback(() => {
    download("noor-data.json", exportAll(storeRef.current), "application/json");
  }, []);

  const finishOnboarding = useCallback(() => {
    setStore((s) => ({ ...s, onboarded: true }));
  }, []);

  const api: NoorApi = useMemo(() => ({
    store,
    hydrated,
    ctx,
    currentId,
    setCurrentId,
    current,
    stream,
    isStreaming: stream !== null,
    ask,
    stop,
    regenerate,
    continueLast,
    forkFrom,
    editUser,
    rate,
    patchConvo,
    deleteConvo,
    duplicateConvo,
    renameConvo,
    exportConvo,
    addFolder,
    removeFolder,
    addMemory,
    toggleMemory,
    deleteMemory,
    clearMemory,
    exportMemory,
    savePrompt,
    deletePrompt,
    updateSettings,
    setScratchpad,
    clearAllData,
    exportAllData,
    finishOnboarding,
  }), [store, hydrated, ctx, currentId, current, stream, ask, stop, regenerate, continueLast, forkFrom, editUser, rate, patchConvo, deleteConvo, duplicateConvo, renameConvo, exportConvo, addFolder, removeFolder, addMemory, toggleMemory, deleteMemory, clearMemory, exportMemory, savePrompt, deletePrompt, updateSettings, setScratchpad, clearAllData, exportAllData, finishOnboarding]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

function toolByIdLabel(id: string): string {
  return id.replace(/-/g, " ");
}
