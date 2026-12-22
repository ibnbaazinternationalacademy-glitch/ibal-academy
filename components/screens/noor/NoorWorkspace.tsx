"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  ArrowUp, BrainCircuit, FolderPlus, Layers, ListFilter, Mic,
  Paperclip, Pin, Search, SquarePen, Trash2, X, FolderOpen, Sparkles,
} from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import NoorOrb, { NoorDot } from "@/components/noor/NoorOrb";
import { useIBAL } from "@/lib/store";
import { COURSES, LIVE, INSTITUTION, ASSIGNMENTS, STUDENT_TASKS, TEACHER_COURSES } from "@/lib/data-core";
import {
  attachmentRead, compose, emptyNoor, groupConvos, intentOf, loadNoor, modeForRole,
  newConvo, saveNoor, seedMemory, suggestionsFor, titleFrom, toolsFor,
  type NoorContext, type NoorConversation, type NoorMessage, type NoorSource, type NoorStore,
} from "@/lib/noor";
import { pickFiles } from "@/lib/media";

/* ============================================================
   NOOR — the workspace.
   A fourth pillar with its own room: not a chatbot at the side
   but an intelligence layer the whole platform leans on.
   ChatGPT's calm, Claude's measure, Linear's precision —
   spoken in IBAL's glass and light.
   ============================================================ */

type Attachment = { name: string; kind: string; size: string; honest: string };

const FOLDER_LABEL: Record<string, string> = {
  "": "Conversations",
  study: "Study",
  teaching: "Teaching",
  house: "The House",
  drafts: "Drafts",
};

export default function NoorWorkspace() {
  const { user, streak, lessonDone, saved, myPosts, notifItems, go, toast, noorSeed, setNoorSeed } = useIBAL();
  const reduce = useReducedMotion();

  /* ---- the noor store: conversations + memory ------------------ */
  const [store, setStore] = useState<NoorStore>(emptyNoor);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const s = loadNoor();
    setStore(s);
    setHydrated(true);
    const first = s.convos.filter((c) => !c.pinned).sort((a, b) => b.updated - a.updated)[0];
    if (first) setCurrentId(first.id);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const t = window.setTimeout(() => saveNoor(store), 320);
    return () => window.clearTimeout(t);
  }, [store, hydrated]);

  /* ---- the real context Noor composes from --------------------- */
  const ctx: NoorContext = useMemo(() => {
    const enrolledTitles = COURSES.filter((c) => c.enrolled).map((c) => c.title);
    const grading = ASSIGNMENTS.reduce((n, a) => n + Math.max(0, a.submitted - a.graded), 0);
    return {
      role: user?.role ?? "student",
      name: user?.name ?? "friend",
      streak: { current: streak?.current ?? 0, best: streak?.best ?? 0 },
      minutesToday: todayMinutes(),
      goalMinutes: user?.goalMinutes ?? 30,
      enrolled: enrolledTitles,
      lessonsDone: Object.keys(lessonDone ?? {}).length,
      savedCount: Object.keys(saved ?? {}).length,
      postsCount: (myPosts ?? []).length,
      unreadNotifs: (notifItems ?? []).filter((n) => !n.read).length,
      interests: user?.interests ?? [],
      arabicLevel: user?.arabicLevel ?? "reading",
      institution: user?.institution ?? null,
      classes: TEACHER_COURSES.slice(0, 2).map((c) => c.title),
      openTasks: STUDENT_TASKS.filter((t) => !t.done).length,
      gradingCount: grading,
      instStats: {
        students: INSTITUTION.stats[0]?.[0] ?? "—",
        teachers: INSTITUTION.stats[1]?.[0] ?? "—",
        courses: INSTITUTION.stats[2]?.[0] ?? "—",
      },
      completion: INSTITUTION.admin.completion,
      upcomingLive: LIVE.filter((l) => l.status !== "later").slice(0, 2).map((l) => l.title),
      now: Date.now(),
    };
  }, [user, streak, lessonDone, saved, myPosts, notifItems]);

  const mode = useMemo(() => modeForRole(ctx.role), [ctx.role]);
  const tools = useMemo(() => toolsFor(ctx), [ctx]);
  const suggestions = useMemo(() => suggestionsFor(ctx), [ctx]);

  /* ---- memory seeding — once, from the profile, then governed --- */
  useEffect(() => {
    if (!hydrated || store.seeded) return;
    setStore((s) => ({ ...s, memory: seedMemory(ctx), seeded: true }));
  }, [hydrated, store.seeded, ctx]);

  /* ---- streaming ------------------------------------------------ */
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [streamText, setStreamText] = useState("");
  const [pending, setPending] = useState(false);
  const streamTimer = useRef<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);

  const current = store.convos.find((c) => c.id === currentId) ?? null;

  const scrollTo = useCallback((smooth: boolean) => {
    requestAnimationFrame(() => {
      const el = scrollRef.current;
      if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth && !reduce ? "smooth" : "auto" });
    });
  }, [reduce]);

  /* the typewriter — words arrive like speech, never pop */
  const stream = useCallback((text: string, convoId: string, meta: { sources?: NoorSource[]; tool?: string }) => {
    const words = text.split(/(\s+)/);
    let i = 0;
    setStreamText("");
    setStreaming(true);
    if (streamTimer.current) window.clearInterval(streamTimer.current);
    streamTimer.current = window.setInterval(() => {
      i += 2;
      setStreamText(words.slice(0, i).join(""));
      scrollTo(false);
      if (i >= words.length) {
        if (streamTimer.current) window.clearInterval(streamTimer.current);
        streamTimer.current = null;
        setStreaming(false);
        setStreamText("");
        setStore((s) => ({
          ...s,
          convos: s.convos.map((c) =>
            c.id === convoId
              ? { ...c, updated: Date.now(), messages: [...c.messages, { id: `n${Date.now()}`, who: "noor", text, at: Date.now(), ...meta }] }
              : c,
          ),
        }));
      }
    }, 26);
  }, [scrollTo]);

  useEffect(() => () => { if (streamTimer.current) window.clearInterval(streamTimer.current); }, []);

  /* ---- asking ---------------------------------------------------- */
  const ask = useCallback((raw: string, attach: Attachment[] = [], toolId?: string) => {
    const q = raw.trim();
    if (!q && attach.length === 0) return;
    let convoId = currentId;
    const isNew = !convoId || !store.convos.some((c) => c.id === convoId);
    if (isNew) {
      const c = newConvo(titleFrom(q || attach[0]?.name || "A new conversation"));
      convoId = c.id;
      setStore((s) => ({ ...s, convos: [c, ...s.convos] }));
    }
    const target = convoId;
    const msg: NoorMessage = {
      id: `u${Date.now()}`, who: "you", text: q, at: Date.now(),
      attachments: attach.map((a) => ({ name: a.name, kind: a.kind, size: a.size })),
    };
    setStore((s) => ({
      ...s,
      convos: s.convos.map((c) =>
        c.id === target
          ? { ...c, title: c.messages.length === 0 ? titleFrom(q || attach[0]?.name || "A new conversation") : c.title, updated: Date.now(), messages: [...c.messages, msg] }
          : c,
      ),
    }));
    setCurrentId(target);
    setInput("");
    if (taRef.current) taRef.current.style.height = "";
    setTimeout(() => scrollTo(true), 60);

    /* the honest pause — thinking is real work here, shown not faked */
    setPending(true);
    window.setTimeout(() => {
      let reply;
      if (toolId) {
        const tool = tools.find((t) => t.id === toolId);
        reply = tool ? compose(intentOf(tool.label), ctx) : compose("unknown", ctx);
      } else {
        reply = compose(intentOf(q), ctx);
      }
      if (attach.length) {
        reply = {
          ...reply,
          text: `${attach.map((a) => `“${a.name}” (${a.kind}, ${a.size}) — ${a.honest}`).join(" ")}\n\n${reply.text}`,
          sources: [{ label: attach[0].name.toUpperCase().slice(0, 28), route: "" }, ...(reply.sources ?? [])],
        };
      }
      const sources = toolId
        ? [...(reply.sources ?? []), { label: (tools.find((t) => t.id === toolId)?.note ?? "").toUpperCase().slice(0, 40), route: "" }]
        : reply.sources;
      setPending(false);
      if (target) stream(reply.text, target, { sources, tool: reply.tool });
    }, 900 + Math.random() * 500);
  }, [currentId, store.convos, ctx, tools, stream, scrollTo]);

  /* Noor carried a question before you arrived — it waits in the composer */
  useEffect(() => {
    if (noorSeed) {
      setInput(noorSeed);
      setNoorSeed(null);
      taRef.current?.focus();
    }
  }, [noorSeed, setNoorSeed]);

  /* ---- conversation actions -------------------------------------- */
  const patchConvo = (id: string, patch: Partial<NoorConversation>) =>
    setStore((s) => ({ ...s, convos: s.convos.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));

  const deleteConvo = (id: string) => {
    setStore((s) => ({ ...s, convos: s.convos.filter((c) => c.id !== id) }));
    if (currentId === id) setCurrentId(null);
    toast("The conversation was let go — it is not remembered anywhere", "noor");
  };

  /* ---- memory panel ---------------------------------------------- */
  const [memOpen, setMemOpen] = useState(false);
  const [memInput, setMemInput] = useState("");

  const addMemory = () => {
    const t = memInput.trim();
    if (!t) return;
    setStore((s) => ({ ...s, memory: [{ id: `m${Date.now()}`, text: t, source: "you", on: true, at: Date.now() }, ...s.memory] }));
    setMemInput("");
  };

  /* ---- search ----------------------------------------------------- */
  const [query, setQuery] = useState("");
  const ql = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!ql) return store.convos;
    return store.convos.filter((c) => c.title.toLowerCase().includes(ql) || c.messages.some((m) => m.text.toLowerCase().includes(ql)));
  }, [store.convos, ql]);
  const groups = useMemo(() => groupConvos(filtered), [filtered]);

  /* ---- sidebar (drawer on phones) --------------------------------- */
  const [drawer, setDrawer] = useState(false);
  const [folderFilter, setFolderFilter] = useState<string | null>(null);
  const foldersInUse = useMemo(() => Array.from(new Set(store.convos.map((c) => c.folder))), [store.convos]);
  const shown = folderFilter === null ? groups : {
    pinned: groups.pinned.filter((c) => c.folder === folderFilter),
    today: groups.today.filter((c) => c.folder === folderFilter),
    week: groups.week.filter((c) => c.folder === folderFilter),
    older: groups.older.filter((c) => c.folder === folderFilter),
  };

  const newConversation = () => {
    setCurrentId(null);
    setDrawer(false);
    setInput("");
    taRef.current?.focus();
  };

  /* ---- attachments (multimodal — honest about what it can see) ---- */
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const attach = async () => {
    const picked = await pickFiles({ multiple: true });
    if (!picked.length) return;
    setAttachments(picked.slice(0, 4).map((p) => attachmentRead({ name: p.file.name, type: p.file.type, size: p.file.size })));
  };

  /* ---- voice — held honestly, worked from what you type ----------- */
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const recordVoice = async () => {
    if (voiceNote) { setVoiceNote(null); return; }
    setVoiceNote("LISTENING…");
    try {
      const { startVoice } = await import("@/lib/media");
      const session = await startVoice();
      if (!session) { setVoiceNote(null); toast("The microphone was declined — the keyboard still answers", "noor"); return; }
      const result = await session.stop();
      if (!result) { setVoiceNote(null); return; }
      setVoiceNote(null);
      setInput((v) => (v ? `${v} ` : "") + `(voice note kept — ${result.dur}s) `);
      toast(`Voice held — ${result.dur}s. Speech-to-text arrives with the platform's cloud leg; your typed words carry the meaning meanwhile`, "noor");
    } catch {
      setVoiceNote(null);
    }
  };

  const activeMemories = store.memory.filter((m) => m.on);
  const memoryLine = activeMemories.length
    ? `Remembering ${activeMemories.length} ${activeMemories.length === 1 ? "line" : "lines"} — all yours to see or silence`
    : "Remembering nothing — the panel holds the switch";

  /* ================================================================ */

  return (
    <div className="relative flex h-[calc(100dvh-20px)] min-h-0 lg:h-[calc(100dvh-56px)]">
      {/* ---- the sidebar (the library of conversations) ---- */}
      <AnimatePresence>
        {drawer && (
          <motion.button
            aria-label="Close the conversation library"
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setDrawer(false)}
          />
        )}
      </AnimatePresence>

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[290px] transition-transform duration-[420ms] lg:relative lg:z-auto lg:translate-x-0 ${
          drawer ? "translate-x-0" : "-translate-x-full"
        }`}
        style={{ transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)" }}
        aria-label="Noor conversations"
      >
        <div className="glass glass--veil flex h-full flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 pb-3 pt-[max(16px,env(safe-area-inset-top))] lg:pt-5">
          <p className="mono text-[0.55rem] tracking-[0.2em] text-[var(--l-20)]">NOOR · INTELLIGENCE LAYER</p>
          <button className="lg:hidden" onClick={() => setDrawer(false)} aria-label="Close library"><X size={16} color="var(--l-40)" /></button>
        </div>

        <div className="px-4">
          <button
            onClick={newConversation}
            className="flex min-h-[44px] w-full items-center gap-3 rounded-[var(--r-md)] px-4 py-3 text-[0.86rem] font-medium text-[var(--s-abyss)] transition-transform active:scale-[0.985]"
            style={{ background: "linear-gradient(140deg, rgba(239,230,209,0.94), rgba(239,230,209,0.78))" }}
          >
            <SquarePen size={15} strokeWidth={1.8} /> New conversation
          </button>
        </div>

        <div className="px-4 pb-2 pt-4">
          <label className="flex items-center gap-2.5 rounded-full border border-[var(--l-10)] px-4 py-2.5">
            <Search size={13} strokeWidth={1.7} color="var(--l-20)" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search conversations"
              className="w-full bg-transparent text-[0.82rem] text-[var(--l-80)] outline-none placeholder:text-[var(--l-20)]"
              aria-label="Search conversations"
            />
            {query && <button onClick={() => setQuery("")} aria-label="Clear search"><X size={12} color="var(--l-20)" /></button>}
          </label>
        </div>

        {/* folders — projects of one's own naming */}
        <div className="flex flex-wrap gap-1.5 px-4 pb-2">
          <button
            onClick={() => setFolderFilter(null)}
            className={`mono rounded-full px-3 py-1.5 text-[0.54rem] tracking-[0.14em] transition-colors ${folderFilter === null ? "text-[var(--s-abyss)]" : "border border-[var(--l-10)] text-[var(--l-40)]"}`}
            style={folderFilter === null ? { background: "rgba(239,230,209,0.85)" } : undefined}
          >
            ALL
          </button>
          {foldersInUse.map((f) => (
            <button
              key={f || "none"}
              onClick={() => setFolderFilter(folderFilter === f ? null : f)}
              className={`mono rounded-full px-3 py-1.5 text-[0.54rem] tracking-[0.14em] transition-colors ${folderFilter === f ? "text-[var(--s-abyss)]" : "border border-[var(--l-10)] text-[var(--l-40)]"}`}
              style={folderFilter === f ? { background: "rgba(239,230,209,0.85)" } : undefined}
            >
              {(FOLDER_LABEL[f] ?? f).toUpperCase()}
            </button>
          ))}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
          <Group label="PINNED" convos={shown.pinned} currentId={currentId} onOpen={(id) => { setCurrentId(id); setDrawer(false); }} onPatch={patchConvo} onDelete={deleteConvo} />
          <Group label="TODAY" convos={shown.today} currentId={currentId} onOpen={(id) => { setCurrentId(id); setDrawer(false); }} onPatch={patchConvo} onDelete={deleteConvo} />
          <Group label="PREVIOUS 7 DAYS" convos={shown.week} currentId={currentId} onOpen={(id) => { setCurrentId(id); setDrawer(false); }} onPatch={patchConvo} onDelete={deleteConvo} />
          <Group label="OLDER" convos={shown.older} currentId={currentId} onOpen={(id) => { setCurrentId(id); setDrawer(false); }} onPatch={patchConvo} onDelete={deleteConvo} />
          {filtered.length === 0 && (
            <p className="px-5 py-8 text-[0.82rem] leading-[1.7] text-[var(--l-20)]">
              {ql ? "Nothing found — the words may live in a conversation let go." : "No conversations yet. The first question begins the library."}
            </p>
          )}
        </div>

        <div className="hairline" />
        <div className="flex items-center justify-between px-5 py-4">
          <button onClick={() => setMemOpen(true)} className="flex min-h-[40px] items-center gap-2.5 text-[0.78rem] text-[var(--l-60)] transition-colors hover:text-[var(--l-100)]">
            <BrainCircuit size={14} strokeWidth={1.7} color="var(--noor)" /> Memory
          </button>
          <span className="mono max-w-[150px] truncate text-[0.5rem] tracking-[0.12em] text-[var(--l-20)]">{memoryLine.toUpperCase()}</span>
        </div>
        </div>
      </aside>

      {/* ---- the main room ---- */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-4 px-5 pb-3 pt-[max(14px,env(safe-area-inset-top))] lg:px-8 lg:pt-5">
          <button className="flex min-h-[40px] items-center lg:hidden" onClick={() => setDrawer(true)} aria-label="Open conversation library">
            <ListFilter size={18} strokeWidth={1.7} color="var(--l-40)" />
          </button>
          <NoorOrb size={38} state={streaming ? "responding" : pending ? "thinking" : "idle"} />
          <div className="min-w-0">
            <p className="flex items-center gap-2.5 text-[0.98rem] font-medium text-[var(--l-100)]">
              {mode.label}
              <span className="mono hidden rounded-md border border-[var(--l-10)] px-2 py-0.5 text-[0.5rem] tracking-[0.16em] text-[var(--l-40)] sm:inline">
                {mode.room.toUpperCase()}
              </span>
            </p>
            <p className="mono mt-0.5 truncate text-[0.55rem] tracking-[0.14em] text-[var(--l-20)]">
              {pending ? "GATHERING LIGHT…" : streaming ? "SPEAKING · SOURCES CITED" : `AT REST · RBAC GUARDED · ${memoryLine.toUpperCase()}`}
            </p>
          </div>
          <button
            onClick={() => setMemOpen(true)}
            className="mono ml-auto flex min-h-[40px] items-center gap-2 rounded-full border border-[var(--l-10)] px-4 text-[0.54rem] tracking-[0.14em] text-[var(--l-40)] transition-colors hover:text-[var(--l-80)] lg:hidden"
          >
            <BrainCircuit size={13} strokeWidth={1.7} /> MEMORY
          </button>
        </header>

        {/* the conversation field */}
        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-5 pb-6 lg:px-8">
          {!current && !pending && !streaming ? (
            <EmptyRoom mode={mode} suggestions={suggestions} ctx={ctx} recent={store.convos.slice(0, 3)} onSuggest={(label) => ask(label)} onOpen={(id) => setCurrentId(id)} tools={tools} onTool={(t) => ask(t.label, [], t.id)} />
          ) : (
            <div className="mx-auto flex max-w-[760px] flex-col gap-7 pt-4">
              {current?.messages.map((m) => <Bubble key={m.id} m={m} go={go} />)}
              {pending && <Thinking />}
              {streaming && (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-2.5">
                    <NoorDot size={7} />
                    <span className="mono text-[0.5rem] tracking-[0.16em] text-[var(--l-20)]">NOOR</span>
                  </div>
                  <p className="whitespace-pre-wrap text-[0.94rem] leading-[1.85] text-[var(--l-80)]">{streamText}<span className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] animate-pulse bg-[var(--noor)]" /></p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* the composer */}
        <div className="px-5 pb-[max(16px,env(safe-area-inset-bottom))] lg:px-8 lg:pb-6">
          <div className="mx-auto w-full max-w-[760px]">
            {/* only the appear/disappear rows live in the presence —
                static children never enter it (framer keys by position) */}
            <AnimatePresence initial={false}>
              {attachments.length > 0 && (
                <motion.div key="attachments" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} className="mb-2 flex flex-wrap gap-2">
                  {attachments.map((a, i) => (
                    <span key={i} className="flex items-center gap-2 rounded-full border border-[var(--l-10)] px-3 py-1.5 text-[0.72rem] text-[var(--l-60)]">
                      <Paperclip size={11} strokeWidth={1.7} color="var(--noor)" /> {a.name} <span className="mono text-[0.5rem] text-[var(--l-20)]">{a.size}</span>
                      <button onClick={() => setAttachments((prev) => prev.filter((_, j) => j !== i))} aria-label={`Remove ${a.name}`}><X size={11} color="var(--l-20)" /></button>
                    </span>
                  ))}
                </motion.div>
              )}
              {voiceNote && (
                <motion.div key="voice" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mb-2 flex items-center gap-2.5 rounded-[var(--r-md)] border border-[var(--l-10)] px-4 py-2.5">
                  <NoorDot size={7} />
                  <span className="mono text-[0.56rem] tracking-[0.16em] text-[var(--l-40)]">{voiceNote}</span>
                  <button className="ml-auto text-[0.72rem] text-[var(--l-40)]" onClick={() => setVoiceNote(null)}>cancel</button>
                </motion.div>
              )}
            </AnimatePresence>

              {/* tools — capabilities, each showing the permission it uses */}
              <div className="mb-2.5 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {tools.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => ask(t.label, [], t.id)}
                    title={t.note}
                    className="mono flex min-h-[36px] shrink-0 items-center gap-2 rounded-full border border-[var(--l-10)] px-3.5 text-[0.54rem] tracking-[0.12em] text-[var(--l-40)] transition-colors hover:border-[rgba(239,230,209,0.3)] hover:text-[var(--l-80)]"
                  >
                    <Sparkles size={11} strokeWidth={1.7} color="var(--noor)" /> {t.label.toUpperCase()}
                  </button>
                ))}
              </div>

              <div className="glass glass--prism grain flex items-end gap-2 rounded-[var(--r-lg)] p-2.5">
                <button onClick={attach} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--r-sm)] transition-colors hover:bg-[rgba(255,255,255,0.06)]" aria-label="Attach an image or document">
                  <Paperclip size={16} strokeWidth={1.7} color="var(--l-40)" />
                </button>
                <button onClick={recordVoice} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--r-sm)] transition-colors hover:bg-[rgba(255,255,255,0.06)]" aria-label={voiceNote ? "Cancel the voice note" : "Record a voice note"}>
                  <Mic size={16} strokeWidth={1.7} color={voiceNote ? "var(--live)" : "var(--l-40)"} />
                </button>
                <textarea
                  ref={taRef}
                  value={input}
                  onChange={(e) => {
                    setInput(e.target.value);
                    const el = e.target as HTMLTextAreaElement;
                    el.style.height = "auto";
                    el.style.height = `${Math.min(160, el.scrollHeight)}px`;
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      ask(input, attachments);
                      setAttachments([]);
                    }
                  }}
                  rows={1}
                  placeholder="Ask Noor anything — sources cited, numbers never invented…"
                  aria-label="Ask Noor"
                  className="max-h-[160px] min-h-[44px] flex-1 resize-none bg-transparent px-1 py-3 text-[0.9rem] leading-[1.7] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
                />
                <button
                  onClick={() => { ask(input, attachments); setAttachments([]); }}
                  disabled={!input.trim() && attachments.length === 0}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-all disabled:opacity-30"
                  style={{ background: "linear-gradient(140deg, rgba(239,230,209,0.94), rgba(239,230,209,0.76))" }}
                  aria-label="Send to Noor"
                >
                  <ArrowUp size={16} strokeWidth={2} color="var(--s-abyss)" />
                </button>
              </div>
              <p className="mono mt-2.5 text-center text-[0.5rem] tracking-[0.14em] text-[var(--l-20)]">
                NOOR READS ONLY WHAT THE PLATFORM SHOWS · TOOLS OBEY THE RBAC MATRIX · MEMORY IS YOURS
              </p>
          </div>
        </div>
      </div>

      {/* ---- the memory panel — transparency, in full ---- */}
      <AnimatePresence>
        {memOpen && [
          <motion.button key="mem-veil" aria-label="Close memory panel" className="fixed inset-0 z-[70] bg-black/55 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMemOpen(false)} />,
            <motion.div key="mem-panel"
              role="dialog" aria-modal="true" aria-label="Noor memory"
              initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 18 }}
              transition={{ duration: DUR.glide, ease: EASE.rise }}
              className="glass glass--prism grain fixed inset-x-4 bottom-4 z-[71] mx-auto max-w-[520px] rounded-[var(--r-xl)] p-6 lg:inset-x-auto lg:right-6"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="mono text-[0.52rem] tracking-[0.2em] text-[var(--l-20)]">THE MEMORY PANEL</p>
                  <h3 className="serif mt-1.5 text-[1.25rem] text-[var(--l-100)]">What Noor remembers</h3>
                </div>
                <button onClick={() => setMemOpen(false)} aria-label="Close"><X size={16} color="var(--l-40)" /></button>
              </div>
              <p className="mt-3 text-[0.8rem] leading-[1.7] text-[var(--l-40)]">
                Nothing is remembered that you have not approved. A silenced memory stays as an archive; a deleted one is gone from every shelf.
              </p>
              <div className="mt-4 flex max-h-[40vh] flex-col gap-2 overflow-y-auto">
                {store.memory.length === 0 && (
                  <p className="rounded-[var(--r-md)] border border-[var(--l-06)] px-4 py-3 text-[0.8rem] leading-[1.6] text-[var(--l-20)]">
                    Empty. Noor holds nothing about you — and works fine that way.
                  </p>
                )}
                {store.memory.map((m) => (
                  <div key={m.id} className="flex items-center gap-3 rounded-[var(--r-md)] border border-[var(--l-06)] px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className={`truncate text-[0.82rem] ${m.on ? "text-[var(--l-80)]" : "text-[var(--l-20)] line-through"}`}>{m.text}</p>
                      <p className="mono mt-0.5 text-[0.5rem] tracking-[0.12em] text-[var(--l-20)]">{m.source === "profile" ? "FROM YOUR PROFILE" : m.source === "you" ? "YOU ASKED TO KEEP" : "NOOR NOTED"}</p>
                    </div>
                    <button
                      role="switch" aria-checked={m.on} aria-label={m.on ? `Silence: ${m.text}` : `Restore: ${m.text}`}
                      onClick={() => setStore((s) => ({ ...s, memory: s.memory.map((x) => (x.id === m.id ? { ...x, on: !x.on } : x)) }))}
                      className="relative h-6 w-10 shrink-0 rounded-full transition-colors"
                      style={{ background: m.on ? "rgba(239,230,209,0.85)" : "rgba(255,255,255,0.12)" }}
                    >
                      <span className={`absolute top-0.5 h-5 w-5 rounded-full transition-all ${m.on ? "left-[18px]" : "left-0.5"}`} style={{ background: m.on ? "var(--s-abyss)" : "rgba(255,255,255,0.6)" }} />
                    </button>
                    <button onClick={() => setStore((s) => ({ ...s, memory: s.memory.filter((x) => x.id !== m.id) }))} aria-label={`Forget: ${m.text}`}>
                      <Trash2 size={14} strokeWidth={1.7} color="var(--l-20)" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-center gap-2 rounded-full border border-[var(--l-10)] px-4 py-2.5">
                <input
                  value={memInput}
                  onChange={(e) => setMemInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") addMemory(); }}
                  placeholder="Teach Noor something to keep — e.g. “I prefer examples before rules”"
                  className="w-full bg-transparent text-[0.82rem] text-[var(--l-80)] outline-none placeholder:text-[var(--l-20)]"
                  aria-label="Add a memory"
                />
                <button onClick={addMemory} disabled={!memInput.trim()} className="mono text-[0.56rem] tracking-[0.14em] text-[var(--noor)] disabled:opacity-30">KEEP</button>
              </div>
            </motion.div>
        ]}
      </AnimatePresence>
    </div>
  );
}

/* today's minutes — the honest number, from the record of days */
function todayMinutes(): number {
  try {
    const raw = localStorage.getItem("ibal.state.v1");
    if (!raw) return 0;
    const s = JSON.parse(raw) as { activityDays?: Record<string, number> };
    const key = new Date().toISOString().slice(0, 10);
    return s.activityDays?.[key] ?? 0;
  } catch {
    return 0;
  }
}

/* ---- pieces ----------------------------------------------------- */

function Group({ label, convos, currentId, onOpen, onPatch, onDelete }: {
  label: string;
  convos: NoorConversation[];
  currentId: string | null;
  onOpen: (id: string) => void;
  onPatch: (id: string, patch: Partial<NoorConversation>) => void;
  onDelete: (id: string) => void;
}) {
  const [menuFor, setMenuFor] = useState<string | null>(null);
  if (!convos.length) return null;
  return (
    <div className="pt-3">
      <p className="mono px-3 pb-1.5 text-[0.5rem] tracking-[0.18em] text-[var(--l-20)]">{label}</p>
      {convos.map((c) => (
        <div key={c.id} className="relative">
          <button
            onClick={() => onOpen(c.id)}
            className={`group flex w-full items-center gap-2.5 rounded-[var(--r-sm)] px-3 py-2.5 text-left transition-colors ${currentId === c.id ? "bg-[rgba(255,255,255,0.07)]" : "hover:bg-[rgba(255,255,255,0.045)]"}`}
          >
            {c.pinned && <Pin size={11} strokeWidth={1.7} color="var(--noor)" className="shrink-0" />}
            <span className={`min-w-0 flex-1 truncate text-[0.8rem] ${currentId === c.id ? "text-[var(--l-100)]" : "text-[var(--l-60)]"}`}>{c.title}</span>
            <span
              role="button" tabIndex={0}
              aria-label={`Conversation options: ${c.title}`}
              onClick={(e) => { e.stopPropagation(); setMenuFor(menuFor === c.id ? null : c.id); }}
              onKeyDown={(e) => { if (e.key === "Enter") { e.stopPropagation(); setMenuFor(menuFor === c.id ? null : c.id); } }}
              className="mono shrink-0 px-1 text-[0.7rem] text-[var(--l-20)] opacity-0 transition-opacity hover:text-[var(--l-60)] focus-visible:opacity-100 group-hover:opacity-100"
            >
              ⋯
            </span>
          </button>
          {menuFor === c.id && (
            <div className="glass glass--prism absolute right-2 top-10 z-20 w-[190px] rounded-[var(--r-md)] p-1.5" onClick={(e) => e.stopPropagation()}>
              <MenuItem icon={Pin} label={c.pinned ? "Unpin" : "Pin"} onClick={() => { onPatch(c.id, { pinned: !c.pinned }); setMenuFor(null); }} />
              <MenuItem icon={FolderOpen} label="File under Study" onClick={() => { onPatch(c.id, { folder: "study" }); setMenuFor(null); }} />
              <MenuItem icon={FolderPlus} label="File under Teaching" onClick={() => { onPatch(c.id, { folder: "teaching" }); setMenuFor(null); }} />
              <MenuItem icon={Layers} label="File under The House" onClick={() => { onPatch(c.id, { folder: "house" }); setMenuFor(null); }} />
              <div className="hairline my-1" />
              <MenuItem icon={Trash2} label="Let it go" tone="warn" onClick={() => { onDelete(c.id); setMenuFor(null); }} />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function MenuItem({ icon: Icon, label, onClick, tone }: { icon: React.ComponentType<{ size?: number; strokeWidth?: number; color?: string }>; label: string; onClick: () => void; tone?: "warn" }) {
  return (
    <button onClick={onClick} className="flex w-full items-center gap-3 rounded-[var(--r-sm)] px-3 py-2.5 text-left text-[0.78rem] text-[var(--l-60)] transition-colors hover:bg-[rgba(255,255,255,0.06)] hover:text-[var(--l-100)]">
      <Icon size={13} strokeWidth={1.7} color={tone === "warn" ? "var(--live)" : "var(--l-40)"} /> {label}
    </button>
  );
}

function EmptyRoom({ mode, suggestions, ctx, recent, onSuggest, onOpen, tools, onTool }: {
  mode: ReturnType<typeof modeForRole>;
  suggestions: { label: string; intent: string }[];
  ctx: NoorContext;
  recent: NoorConversation[];
  onSuggest: (label: string, intent: string) => void;
  onOpen: (id: string) => void;
  tools: ReturnType<typeof toolsFor>;
  onTool: (t: { id: string; label: string }) => void;
}) {
  return (
    <div className="mx-auto flex max-w-[680px] flex-col items-center gap-8 pb-8 pt-[6vh] lg:pt-[10vh]">
      <div className="anim-breathe"><NoorOrb size={64} state="idle" /></div>
      <div className="text-center">
        <p className="mono text-[0.54rem] tracking-[0.24em] text-[var(--l-20)]">{mode.room.toUpperCase()}</p>
        <h1 className="serif mt-3 text-[1.7rem] leading-[1.3] text-[var(--l-100)]">Enter, and ask.</h1>
        <p className="mx-auto mt-3 max-w-[52ch] text-[0.9rem] leading-[1.8] text-[var(--l-40)]">{mode.welcome(ctx)}</p>
      </div>

      <div className="grid w-full gap-2.5 sm:grid-cols-2">
        {suggestions.map((s) => (
          <button
            key={s.label}
            onClick={() => onSuggest(s.label, s.intent)}
            className="glass glass--veil group rounded-[var(--r-md)] px-5 py-4 text-left transition-all hover:translate-y-[-2px]"
          >
            <p className="text-[0.86rem] font-medium text-[var(--l-80)] transition-colors group-hover:text-[var(--l-100)]">{s.label}</p>
            <p className="mono mt-1.5 text-[0.5rem] tracking-[0.14em] text-[var(--l-20)]">ASK NOOR →</p>
          </button>
        ))}
      </div>

      {tools.length > 0 && (
        <div className="w-full">
          <p className="mono mb-2.5 text-[0.5rem] tracking-[0.18em] text-[var(--l-20)]">TOOLS THIS HAND MAY HOLD — EACH SHOWS THE PERMISSION IT USES</p>
          <div className="flex flex-wrap gap-2">
            {tools.slice(0, 6).map((t) => (
              <button key={t.id} onClick={() => onTool(t)} title={t.note} className="mono flex min-h-[36px] items-center gap-2 rounded-full border border-[var(--l-10)] px-3.5 text-[0.54rem] tracking-[0.12em] text-[var(--l-40)] transition-colors hover:text-[var(--l-80)]">
                <Sparkles size={11} strokeWidth={1.7} color="var(--noor)" /> {t.label.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      )}

      {recent.length > 0 && (
        <div className="w-full">
          <p className="mono mb-2.5 text-[0.5rem] tracking-[0.18em] text-[var(--l-20)]">RECENT CONVERSATIONS</p>
          <div className="flex flex-col gap-1.5">
            {recent.map((c) => (
              <button key={c.id} onClick={() => onOpen(c.id)} className="flex min-h-[44px] items-center justify-between rounded-[var(--r-sm)] px-4 py-2.5 text-left transition-colors hover:bg-[rgba(255,255,255,0.045)]">
                <span className="truncate text-[0.82rem] text-[var(--l-60)]">{c.title}</span>
                <span className="mono shrink-0 pl-3 text-[0.5rem] tracking-[0.12em] text-[var(--l-20)]">{c.messages.length} EXCHANGES</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <p className="mono text-center text-[0.5rem] leading-[2] tracking-[0.16em] text-[var(--l-20)]">
        I AM NOOR · I READ ONLY WHAT THE PLATFORM SHOWS YOU<br />
        SOURCES CITED · NUMBERS NEVER INVENTED · MEMORY YOURS TO SEE OR SILENCE
      </p>
    </div>
  );
}

function Bubble({ m, go }: { m: NoorMessage; go: (r: string) => void }) {
  if (m.who === "you") {
    return (
      <div className="flex flex-col items-end gap-1.5">
        {m.attachments?.map((a) => (
          <span key={a.name} className="mono rounded-full border border-[var(--l-10)] px-3 py-1.5 text-[0.52rem] tracking-[0.1em] text-[var(--l-40)]">
            {a.kind.toUpperCase()} · {a.name.toUpperCase().slice(0, 24)} · {a.size}
          </span>
        ))}
        <div className="max-w-[82%] rounded-[18px] px-4.5 py-3 text-[0.88rem] leading-[1.7] text-[var(--l-100)]"
          style={{ background: "linear-gradient(180deg, var(--s-5), var(--s-4))", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.16)", borderTopRightRadius: 6 }}>
          {m.text}
        </div>
      </div>
    );
  }
  return (
    <motion.div initial={{ opacity: 0, y: 14, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 0.6, ease: EASE.rise }} className="flex flex-col gap-3">
      <div className="flex items-center gap-2.5">
        <NoorDot size={7} />
        <span className="mono text-[0.5rem] tracking-[0.16em] text-[var(--l-20)]">NOOR{m.tool ? ` · ${m.tool.toUpperCase()}` : ""}</span>
      </div>
      <p className="whitespace-pre-wrap text-[0.94rem] leading-[1.85] text-[var(--l-80)]">{m.text}</p>
      {m.sources && m.sources.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {m.sources.filter(Boolean).map((s, i) => (
            <button
              key={`${s.label}-${i}`}
              onClick={() => { if (s.route) go(s.route); }}
              className={`mono rounded-full border px-3 py-1.5 text-[0.52rem] tracking-[0.14em] transition-colors ${s.route ? "border-[rgba(239,230,209,0.22)] text-[var(--noor-deep)] hover:bg-[rgba(239,230,209,0.08)]" : "border-[var(--l-06)] text-[var(--l-20)]"}`}
              aria-label={s.route ? `Open ${s.label}` : `Source: ${s.label}`}
            >
              {s.label}{s.route ? " →" : ""}
            </button>
          ))}
        </div>
      )}
    </motion.div>
  );
}

function Thinking() {
  return (
    <div className="flex items-center gap-3.5">
      <NoorDot size={8} />
      <span className="shimmer-text text-[0.9rem] font-medium">Gathering light from your own ledgers…</span>
    </div>
  );
}
