"use client";

/* ============================================================
   NOOR — the workspace shell.
   Entering #/noor is entering a different room: its own
   library, its own memory, its own tools, its own settings,
   its own keyboard. ChatGPT's calm, Claude's measure, Linear's
   precision — spoken in IBAL's glass and light. The shell is
   honest at every edge: the provider status is real, the
   experimental label is load-bearing, the welcome-back is
   computed from real activity, the milestones from real counts.
   ============================================================ */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookMarked, BookOpen, Ghost, ListFilter, Maximize, Minimize, NotebookPen, Scan, Settings2, Sparkles, X,
} from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import NoorOrb, { NoorDot } from "@/components/noor/NoorOrb";
import { Composer } from "@/components/noor/Composer";
import { Message } from "@/components/noor/Message";
import { Library } from "@/components/noor/Library";
import { PanelHost, type PanelKind } from "@/components/noor/Panels";
import { useIBAL } from "@/lib/store";
import { useNoor } from "@/lib/noor/store";
import { speak, hush } from "@/lib/noor/voice";
import { modeForRole } from "@/lib/noor/providers/local";
import { suggestionsFor } from "@/lib/noor/prompts";
import { toolsFor } from "@/lib/noor/tools";
import { resolveProvider } from "@/lib/noor/providers";
import type { NoorConversation } from "@/lib/noor/types";


export default function NoorShell() {
  const { go, toast, noorSeed, setNoorSeed } = useIBAL();
  const {
    store, hydrated, ctx, current, currentId, setCurrentId, stream, isStreaming,
    ask, stop, regenerate, forkFrom, editUser, rate,
    patchConvo, deleteConvo, duplicateConvo, renameConvo,
    addFolder, removeFolder, finishOnboarding,
  } = useNoor();

  const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  const mode = useMemo(() => modeForRole(ctx.role), [ctx.role]);
  const tools = useMemo(() => toolsFor(ctx), [ctx]);
  const suggestions = useMemo(() => suggestionsFor(ctx), [ctx]);
  const providerStatus = useMemo(() => resolveProvider(store.settings).status(), [store.settings]);

  /* ---- workspace-local state ------------------------------------ */
  const [drawer, setDrawer] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [panel, setPanel] = useState<PanelKind>(null);
  const [draft, setDraft] = useState("");
  const [temporary, setTemporary] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [full, setFull] = useState(false);
  const [reading, setReading] = useState(false);
  const [welcomeBack, setWelcomeBack] = useState<{ text: string; convoId: string } | null>(null);
  const taRef = useRef<HTMLTextAreaElement | null>(null);
  const addFilesRef = useRef<((files: File[]) => void) | null>(null);
  const registerAddFiles = useCallback((fn: ((files: File[]) => void) | null) => { addFilesRef.current = fn; }, []);
  const registerTextarea = useCallback((el: HTMLTextAreaElement | null) => { taRef.current = el; }, []);
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollTo = useCallback((smooth: boolean) => {
    requestAnimationFrame(() => {
      const el = scrollRef.current;
      if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth && !reduce ? "smooth" : "auto" });
    });
  }, [reduce]);

  useEffect(() => { scrollTo(true); }, [current?.messages.length, isStreaming, scrollTo]);

  /* Noor carried a question before you arrived — it waits in the composer */
  useEffect(() => {
    if (noorSeed) {
      setDraft(noorSeed);
      setNoorSeed(null);
      taRef.current?.focus();
    }
  }, [noorSeed, setNoorSeed]);

  /* welcome back — computed from real activity, shown once per visit */
  useEffect(() => {
    if (!hydrated || welcomeBack !== null) return;
    const last = store.convos.filter((c) => !c.archived && !c.temporary).sort((a, b) => b.updated - a.updated)[0];
    const gap = last ? Date.now() - last.updated : 0;
    const key = "ibal.noor.wb";
    const seen = typeof window !== "undefined" && sessionStorage.getItem(key) === "1";
    if (last && gap > 4 * 3600_000 && !seen && !current) {
      const hour = new Date().getHours();
      const part = hour < 12 ? "this morning" : hour < 17 ? "this afternoon" : hour < 21 ? "this evening" : "tonight";
      setWelcomeBack({
        text: `Welcome back, ${first(ctx.name)} — ${part}. ${ctx.streak.current > 1 ? `Day ${ctx.streak.current} of your streak stands. ` : ""}“${last.title}” waits where you left it.`,
        convoId: last.id,
      });
      try { sessionStorage.setItem(key, "1"); } catch { /* private mode */ }
    }
  }, [hydrated, store.convos, current, welcomeBack, ctx]);

  /* the keyboard — few keys, chosen with care */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const meta = e.metaKey || e.ctrlKey;
      if (meta && e.shiftKey && e.key.toLowerCase() === "o") {
        e.preventDefault();
        setCurrentId(null);
        setDraft("");
        setPanel(null);
        taRef.current?.focus();
        return;
      }
      if (meta && e.shiftKey && e.key.toLowerCase() === "f") {
        e.preventDefault();
        setFocusMode((v) => !v);
        return;
      }
      if (meta && e.key.toLowerCase() === "k") return; // the platform's search keeps its meaning
      if (e.key === "Escape") {
        if (isStreaming) { stop(); return; }
        if (panel) { setPanel(null); return; }
        if (drawer) { setDrawer(false); return; }
        return;
      }
      if (e.key === "?" && !meta && document.activeElement?.tagName !== "TEXTAREA" && document.activeElement?.tagName !== "INPUT") {
        e.preventDefault();
        setPanel("shortcuts");
        return;
      }
      if (e.key === "/" && !meta && document.activeElement?.tagName !== "TEXTAREA" && document.activeElement?.tagName !== "INPUT") {
        e.preventDefault();
        taRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isStreaming, stop, panel, drawer, setCurrentId]);

  /* fullscreen — a real request, honestly refused when absent */
  const toggleFull = () => {
    if (typeof document === "undefined" || !document.documentElement.requestFullscreen) {
      toast("This browser offers no fullscreen — the room already fills what it can", "noor");
      return;
    }
    if (document.fullscreenElement) void document.exitFullscreen().then(() => setFull(false));
    else void document.documentElement.requestFullscreen().then(() => setFull(true)).catch(() => setFull(false));
  };

  /* drag-and-drop — files land in the composer's honest hands */
  const onDragOver = (e: React.DragEvent) => {
    if (Array.from(e.dataTransfer.types).includes("Files")) {
      e.preventDefault();
      setDragging(true);
    }
  };
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const files = Array.from(e.dataTransfer.files ?? []);
    if (files.length) addFilesRef.current?.(files);
  };

  const messages = current?.messages ?? [];
  const streamingForMe = stream !== null && (currentId === null || stream.convoId === (current?.id ?? stream.convoId));
  const pending = stream !== null && !stream.text && stream.receipts.length === 0;
  const activeMemories = store.memory.filter((m) => m.on).length;
  const memoryLine = !store.settings.memoryEnabled
    ? "MEMORY OFF — NOTHING IS READ, NOTHING IS KEPT"
    : activeMemories > 0
      ? `REMEMBERING ${activeMemories} ${activeMemories === 1 ? "LINE" : "LINES"} — ALL YOURS TO SEE OR SILENCE`
      : "REMEMBERING NOTHING — THE PANEL HOLDS THE SWITCH";

  /* NOOR'S SPOKEN ANSWERS — when the platform's voice preference
     asks, her completed answer is read aloud once, by the browser's
     own voice. The spoken word is the answer itself (markdown
     stripped), never a summary; a new ask, a stop or a departure
     hushes it. (The preference is the platform's own — one truth
     between the profile's row and Noor's panel.) */
  const { soundPrefs } = useIBAL();
  const noorVoice = soundPrefs.voice;
  const lastNoor = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].who === "noor") return messages[i];
    }
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages.length, currentId, isStreaming]);
  const lastNoorId = lastNoor?.id ?? null;
  const spokenRef = useRef<string | null>(null);
  useEffect(() => {
    if (isStreaming || !lastNoor || !noorVoice) return;
    if (!lastNoorId || spokenRef.current === lastNoorId) return;
    spokenRef.current = lastNoorId;
    speak(lastNoor.text);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isStreaming, lastNoorId, noorVoice]);
  useEffect(() => () => hush(), []);

  /* milestone — every real multiple of five lessons */
  const milestone = ctx.lessonsDone > 0 && ctx.lessonsDone % 5 === 0
    ? `${ctx.lessonsDone} lessons completed — the light is being gathered. Ask me to plan the next five.`
    : null;

  return (
    <div
      className="relative flex h-[calc(100dvh-20px)] min-h-0 lg:h-[calc(100dvh-56px)]"
      onDragOver={onDragOver}
      onDragLeave={(e) => { if (e.currentTarget === e.target) setDragging(false); }}
      onDrop={onDrop}
    >
      {/* ---- the library ---- */}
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
        className={`fixed inset-y-0 left-0 z-50 w-[290px] transition-transform lg:relative lg:z-auto lg:translate-x-0 ${drawer ? "translate-x-0" : "-translate-x-full"} ${focusMode ? "lg:w-0 lg:overflow-hidden lg:opacity-0" : ""} lg:transition-all`}
        style={{ transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)", transitionDuration: "420ms" }}
        aria-label="Noor conversations"
      >
        <div className="h-full w-[290px]">
          <Library
            store={store}
            currentId={currentId}
            onOpen={(id) => { setCurrentId(id); setDrawer(false); setWelcomeBack(null); }}
            onNew={() => { setCurrentId(null); setDrawer(false); setDraft(""); taRef.current?.focus(); }}
            onPatch={patchConvo}
            onDelete={deleteConvo}
            onDuplicate={duplicateConvo}
            onRename={renameConvo}
            onAddFolder={addFolder}
            onRemoveFolder={removeFolder}
            openPanel={setPanel}
          />
        </div>
      </aside>

      {/* ---- the main room ---- */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-4 px-5 pb-3 pt-[max(14px,env(safe-area-inset-top))] lg:px-8 lg:pt-5">
          <button className="flex min-h-[40px] items-center lg:hidden" onClick={() => setDrawer(true)} aria-label="Open the conversation library">
            <ListFilter size={18} strokeWidth={1.7} color="var(--l-40)" />
          </button>
          <NoorOrb size={38} state={isStreaming ? "responding" : pending ? "thinking" : "idle"} />
          <div className="min-w-0">
            <p className="flex items-center gap-2.5 text-[0.98rem] font-medium text-[var(--l-100)]">
              {mode.label}
              <span className="mono hidden rounded-md border border-[var(--l-10)] px-2 py-0.5 text-[0.5rem] tracking-[0.16em] text-[var(--l-40)] sm:inline">
                🧪 EXPERIMENTAL · {mode.room.toUpperCase()}
              </span>
              {current?.temporary && (
                <span className="mono flex items-center gap-1 rounded-md border border-[rgba(239,230,209,0.3)] px-2 py-0.5 text-[0.5rem] tracking-[0.14em] text-[var(--noor)]">
                  <Ghost size={10} strokeWidth={1.7} /> TEMPORARY
                </span>
              )}
            </p>
            <p className="mono mt-0.5 truncate text-[0.55rem] tracking-[0.14em] text-[var(--l-20)]">
              {pending ? "GATHERING LIGHT…" : isStreaming ? "SPEAKING · SOURCES CITED" : `${providerStatus.label.toUpperCase()} · RBAC GUARDED · ${memoryLine}`}
            </p>
          </div>
          <div className="ml-auto flex items-center">
            <button
              onClick={() => setPanel("notes")}
              className="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-[rgba(255,255,255,0.06)]"
              aria-label="Open the scratchpad"
              title="Scratchpad — quick notes, saves as you type"
            >
              <NotebookPen size={16} strokeWidth={1.7} color="var(--l-40)" />
            </button>
            <button
              onClick={() => setPanel("settings")}
              className="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-[rgba(255,255,255,0.06)]"
              aria-label="Noor settings"
              title="Settings — provider, pace, data"
            >
              <Settings2 size={16} strokeWidth={1.7} color="var(--l-40)" />
            </button>
            <button
              onClick={() => setReading((v) => !v)}
              className={`hidden h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-[rgba(255,255,255,0.06)] sm:flex ${reading ? "bg-[rgba(239,230,209,0.12)]" : ""}`}
              aria-label={reading ? "Leave reading mode" : "Reading mode — a quieter measure"}
              title="Reading mode"
            >
              <BookOpen size={16} strokeWidth={1.7} color={reading ? "var(--noor)" : "var(--l-40)"} />
            </button>
            <button
              onClick={() => setFocusMode((v) => !v)}
              className={`hidden h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-[rgba(255,255,255,0.06)] lg:flex ${focusMode ? "bg-[rgba(239,230,209,0.12)]" : ""}`}
              aria-label={focusMode ? "Leave focus mode" : "Focus mode — the library steps aside"}
              title="Focus mode (⌘⇧F)"
            >
              <Scan size={16} strokeWidth={1.7} color={focusMode ? "var(--noor)" : "var(--l-40)"} />
            </button>
            <button
              onClick={toggleFull}
              className="hidden h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-[rgba(255,255,255,0.06)] lg:flex"
              aria-label={full ? "Leave fullscreen" : "Fullscreen"}
              title={full ? "Leave fullscreen" : "Fullscreen"}
            >
              {full ? <Minimize size={16} strokeWidth={1.7} color="var(--l-40)" /> : <Maximize size={16} strokeWidth={1.7} color="var(--l-40)" />}
            </button>
          </div>
        </header>

        {/* the conversation field */}
        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-5 pb-6 lg:px-8">
          {!current && !pending && !isStreaming ? (
            <EmptyRoom
              mode={mode}
              suggestions={suggestions}
              welcome={mode.welcome(ctx)}
              milestone={milestone}
              tools={tools}
              onSuggest={(label) => ask(label, [], undefined, { temporary })}
              onTool={(t) => ask(t.label, [], t.id, { temporary })}
              recents={store.convos.filter((c) => !c.archived).slice(0, 3)}
              onOpen={(id) => setCurrentId(id)}
              onPrompts={() => setPanel("prompts")}
              providerLabel={providerStatus.label}
              providerDetail={providerStatus.detail}
            />
          ) : (
            <div className={`mx-auto flex flex-col pt-4 ${reading ? "max-w-[640px] gap-9" : "max-w-[760px] gap-7"}`}>
              {messages.map((m, i) => {
                const newDay = i > 0 && new Date(m.at).toDateString() !== new Date(messages[i - 1].at).toDateString();
                return (
                  <div key={m.id} className={`flex flex-col ${store.settings.compact ? "gap-4" : "gap-7"}`}>
                    {newDay && (
                      <div className="flex items-center gap-4 pt-2">
                        <div className="hairline flex-1" />
                        <span className="mono text-[0.5rem] tracking-[0.18em] text-[var(--l-20)]">{new Date(m.at).toLocaleDateString("en", { weekday: "long", month: "short", day: "numeric" }).toUpperCase()}</span>
                        <div className="hairline flex-1" />
                      </div>
                    )}
                    <Message
                      m={m}
                      go={go}
                      showTime={store.settings.showTimestamps}
                      isLast={i === messages.length - 1 && !isStreaming}
                      onRetry={regenerate}
                      onFork={forkFrom}
                      onEdit={editUser}
                      onRate={rate}
                      onFollowUp={(q) => ask(q, [], undefined, { temporary })}
                    />
                  </div>
                );
              })}

              {/* the words arriving */}
              {stream && streamingForMe && (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-2.5">
                    <NoorDot size={7} />
                    <span className="mono text-[0.5rem] tracking-[0.16em] text-[var(--l-20)]">NOOR</span>
                    {stream.receipts.map((r, i) => (
                      <span key={i} className="mono rounded-full border border-[var(--l-06)] px-2 py-0.5 text-[0.46rem] tracking-[0.1em] text-[var(--l-40)]">{r.ok ? r.tool.toUpperCase() : "DENIED"}</span>
                    ))}
                  </div>
                  {stream.reasoning && !stream.text && (
                    <p className="shimmer-text text-[0.9rem] font-medium">{stream.reasoning.summary}…</p>
                  )}
                  {stream.text && (
                    <div className="flex flex-col gap-3">
                      <p className="whitespace-pre-wrap text-[0.94rem] leading-[1.85] text-[var(--l-80)]">
                        {stream.text}
                        <span className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] animate-pulse bg-[var(--noor)]" />
                      </p>
                    </div>
                  )}
                  {pending && <p className="shimmer-text text-[0.9rem] font-medium">Gathering light from your own ledgers…</p>}
                </div>
              )}

              {!isStreaming && messages.length === 0 && current && (
                <p className="mono py-6 text-center text-[0.56rem] tracking-[0.16em] text-[var(--l-20)]">
                  {current.temporary ? "A TEMPORARY CHAT — NOTHING HERE WILL BE REMEMBERED" : "AN EMPTY PAGE — THE FIRST WORD BEGINS IT"}
                </p>
              )}
            </div>
          )}
        </div>

        {/* welcome back + composer */}
        <div className="px-5 pb-[max(16px,env(safe-area-inset-bottom))] lg:px-8 lg:pb-6">
          <div className="mx-auto w-full max-w-[760px]">
            <AnimatePresence>
              {welcomeBack && !current && (
                <motion.div
                  key="wb"
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }}
                  transition={{ duration: DUR.glide, ease: EASE.rise }}
                  className="mb-3 flex items-center gap-3 rounded-[var(--r-md)] px-4 py-3"
                  style={{ background: "var(--glass-fill-a)", boxShadow: "inset 0 0 0 1px var(--edge-a)" }}
                >
                  <BookMarked size={14} strokeWidth={1.7} color="var(--noor)" />
                  <p className="min-w-0 flex-1 truncate text-[0.8rem] text-[var(--l-60)]">{welcomeBack.text}</p>
                  <button
                    onClick={() => { setCurrentId(welcomeBack.convoId); setWelcomeBack(null); }}
                    className="mono shrink-0 rounded-full bg-[var(--l-100)] px-3 py-1.5 text-[0.52rem] tracking-[0.14em] text-black transition-transform active:scale-[0.97]"
                  >
                    CONTINUE
                  </button>
                  <button onClick={() => setWelcomeBack(null)} aria-label="Dismiss the welcome back"><X size={13} color="var(--l-20)" /></button>
                </motion.div>
              )}
            </AnimatePresence>

            <Composer
              tools={tools}
              streaming={isStreaming}
              temporary={temporary}
              onToggleTemporary={() => {
                setTemporary((v) => {
                  toast(v ? "The next conversation will be remembered again" : "The next conversation will be temporary — remembered by no one", "noor");
                  return !v;
                });
              }}
              onAsk={(text, atts, toolId, opts) => { ask(text, atts, toolId, opts); setWelcomeBack(null); }}
              onStop={stop}
              draft={draft}
              onDraftChange={setDraft}
              registerTextarea={registerTextarea}
              registerAddFiles={registerAddFiles}
            />
          </div>
        </div>
      </div>

      <PanelHost panel={panel} onClose={() => setPanel(null)} onUsePrompt={(body) => { setDraft(body); taRef.current?.focus(); }} />

      {/* the first-run veil — three honest beats */}
      <AnimatePresence>
        {hydrated && !store.onboarded && (
          <Onboarding onDone={finishOnboarding} />
        )}
      </AnimatePresence>

      {/* the drop veil */}
      <AnimatePresence>
        {dragging && (
          <motion.div
            key="drop"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="pointer-events-none fixed inset-0 z-[80] flex items-center justify-center"
            style={{ background: "rgba(0,0,0,0.45)", backdropFilter: "blur(4px)" }}
          >
            <div className="glass glass--prism grain flex items-center gap-3 rounded-[var(--r-lg)] px-8 py-6">
              <Sparkles size={18} strokeWidth={1.7} color="var(--noor)" />
              <p className="text-[0.9rem] text-[var(--l-80)]">Let the files fall here — each will state what I can truly see.</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function first(name: string): string {
  return (name || "").trim().split(/\s+/)[0] || "friend";
}

/* ---- the empty room — the workspace's handshake ------------------- */

function EmptyRoom({
  mode, suggestions, welcome, milestone, tools, onSuggest, onTool, recents, onOpen, onPrompts, providerLabel, providerDetail,
}: {
  mode: ReturnType<typeof modeForRole>;
  suggestions: { label: string; hint: string }[];
  welcome: string;
  milestone: string | null;
  tools: ReturnType<typeof toolsFor>;
  onSuggest: (label: string) => void;
  onTool: (t: { id: string; label: string }) => void;
  recents: NoorConversation[];
  onOpen: (id: string) => void;
  onPrompts: () => void;
  providerLabel: string;
  providerDetail: string;
}) {
  return (
    <div className="mx-auto flex max-w-[680px] flex-col items-center gap-8 pb-8 pt-[6vh] lg:pt-[10vh]">
      <div className="anim-breathe"><NoorOrb size={64} state="idle" /></div>
      <div className="text-center">
        <p className="mono text-[0.54rem] tracking-[0.24em] text-[var(--l-20)]">{mode.room.toUpperCase()} · 🧪 NOOR AI (EXPERIMENTAL)</p>
        <h1 className="serif mt-3 text-[1.7rem] leading-[1.3] text-[var(--l-100)]">Enter, and ask.</h1>
        <p className="mx-auto mt-3 max-w-[52ch] text-[0.9rem] leading-[1.8] text-[var(--l-40)]">{welcome}</p>
        {milestone && (
          <p className="mx-auto mt-3 max-w-[52ch] rounded-[var(--r-md)] border border-[rgba(239,230,209,0.22)] px-4 py-2.5 text-[0.78rem] text-[var(--noor)]">{milestone}</p>
        )}
      </div>

      <div className="grid w-full gap-2.5 sm:grid-cols-2">
        {suggestions.map((s) => (
          <button
            key={s.label}
            onClick={() => onSuggest(s.label)}
            className="glass glass--veil group rounded-[var(--r-md)] px-5 py-4 text-left transition-all hover:translate-y-[-2px]"
          >
            <p className="text-[0.86rem] font-medium text-[var(--l-80)] transition-colors group-hover:text-[var(--l-100)]">{s.label}</p>
            <p className="mono mt-1.5 text-[0.5rem] tracking-[0.14em] text-[var(--l-20)]">{s.hint.toUpperCase()} · ASK NOOR →</p>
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

      {recents.length > 0 && (
        <div className="w-full">
          <p className="mono mb-2.5 text-[0.5rem] tracking-[0.18em] text-[var(--l-20)]">RECENT CONVERSATIONS</p>
          <div className="flex flex-col gap-1.5">
            {recents.map((c) => (
              <button key={c.id} onClick={() => onOpen(c.id)} className="flex min-h-[44px] items-center justify-between rounded-[var(--r-sm)] px-4 py-2.5 text-left transition-colors hover:bg-[rgba(255,255,255,0.045)]">
                <span className="truncate text-[0.82rem] text-[var(--l-60)]">{c.title}</span>
                <span className="mono shrink-0 pl-3 text-[0.5rem] tracking-[0.12em] text-[var(--l-20)]">{c.messages.length} EXCHANGES</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <button onClick={onPrompts} className="mono flex min-h-[38px] items-center gap-2 rounded-full border border-dashed border-[var(--l-10)] px-4 text-[0.54rem] tracking-[0.14em] text-[var(--l-20)] transition-colors hover:text-[var(--l-60)]">
        <Sparkles size={11} strokeWidth={1.7} /> OPEN THE PROMPT LIBRARY
      </button>

      <p className="mono text-center text-[0.5rem] leading-[2.1] tracking-[0.16em] text-[var(--l-20)]">
        {providerLabel.toUpperCase()} — {providerDetail.toUpperCase()}<br />
        I READ ONLY WHAT THE PLATFORM SHOWS YOU · SOURCES CITED · NUMBERS NEVER INVENTED<br />
        MEMORY YOURS TO SEE OR SILENCE · TOOLS OBEY THE RBAC MATRIX
      </p>
    </div>
  );
}

/* ---- the first-run onboarding — three honest beats ---------------- */

function Onboarding({ onDone }: { onDone: () => void }) {
  const [beat, setBeat] = useState(0);
  const beats = [
    {
      kicker: "THE FOURTH PILLAR",
      title: "Learn · Community · Live · Noor AI",
      body: "This is not a chatbot at the side of the platform — it is the intelligence layer the whole ecosystem leans on. A room of its own: a library of conversations, a memory you govern, tools that show their permissions, and a keyboard that answers to fewer, kinder keys.",
      note: "🧪 NOOR AI (EXPERIMENTAL)",
    },
    {
      kicker: "THE MEMORY LAW",
      title: "It remembers only what you approve",
      body: "Everything Noor keeps about you lives in the memory panel — every line shows where it came from, can be silenced without being destroyed, deleted in one tap, exported, or cleared entirely. Temporary chats leave nothing behind at all.",
      note: "MEMORY YOURS TO SEE OR SILENCE",
    },
    {
      kicker: "THE HONESTY LAW",
      title: "Numbers are never invented",
      body: "Noor reads the platform's real ledgers — your streak, your lessons, your classes, your house — and cites the surface it read from. Tools obey the same RBAC matrix every screen obeys; a denied tool names the door rather than pretend it opened.",
      note: "SOURCES CITED · RECEIPTS SHOWN",
    },
  ];
  const b = beats[beat];
  return (
    <motion.div
      key="onb"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[85] flex items-center justify-center bg-black/60 backdrop-blur-md"
    >
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: DUR.rise, ease: EASE.rise }}
        className="glass glass--prism grain mx-4 w-full max-w-[480px] rounded-[var(--r-xl)] p-8"
        role="dialog"
        aria-modal="true"
        aria-label="Noor onboarding"
      >
        <div className="flex items-center justify-between">
          <div className="anim-breathe"><NoorOrb size={44} state="idle" /></div>
          {beat > 0 && (
            <button onClick={() => setBeat(beat - 1)} className="mono text-[0.54rem] tracking-[0.14em] text-[var(--l-20)] hover:text-[var(--l-60)]">← BACK</button>
          )}
        </div>
        <p className="mono mt-5 text-[0.52rem] tracking-[0.2em] text-[var(--l-20)]">{b.kicker}</p>
        <h2 className="serif mt-2 text-[1.5rem] leading-[1.3] text-[var(--l-100)]">{b.title}</h2>
        <p className="mt-3 text-[0.88rem] leading-[1.8] text-[var(--l-40)]">{b.body}</p>
        <div className="mt-6 flex items-center justify-between">
          <div className="flex gap-1.5">
            {beats.map((_, i) => (
              <span key={i} className="h-1.5 rounded-full transition-all" style={{ width: i === beat ? 18 : 6, background: i === beat ? "var(--noor)" : "rgba(255,255,255,0.15)" }} />
            ))}
          </div>
          <button
            onClick={() => (beat < beats.length - 1 ? setBeat(beat + 1) : onDone())}
            className="mono luminous flex min-h-[44px] items-center rounded-full bg-[var(--l-100)] px-6 text-[0.56rem] tracking-[0.16em] text-black transition-transform active:scale-[0.98]"
          >
            {beat < beats.length - 1 ? "NEXT — THE LAW" : "ENTER THE WORKSPACE"}
          </button>
        </div>
        <p className="mono mt-5 text-center text-[0.5rem] tracking-[0.16em] text-[var(--l-20)]">{b.note}</p>
      </motion.div>
    </motion.div>
  );
}
