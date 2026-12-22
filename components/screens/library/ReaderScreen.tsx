"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bookmark, Highlighter, List, Maximize2, Minus, Pause, Play,
  Plus, StickyNote, Type, X,
} from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { LIBRARY, READER_PARAGRAPHS } from "@/lib/data";
import { BackButton, EmptyState, Sheet } from "@/components/app/kit";
import NoorDot from "@/components/noor/NoorOrb";

/* ============================================================
   READER — reading as it should feel on OLED: a page of light
   in the dark, margins that listen, highlights that stay warm
   where you put them. Focus mode strips the world away; the
   type obeys your hand; Noor explains, but only when asked.
   ------------------------------------------------------------
   BORN IN /design (Lumen Lab) · PROMOTED TO PRODUCTION
   ============================================================ */

const HUES = [
  { id: "warm", label: "Warm light", css: "rgba(239,230,209,0.16)" },
  { id: "ice", label: "Cool light", css: "rgba(170,195,216,0.18)" },
  { id: "violet", label: "Deep light", css: "rgba(183,169,216,0.18)" },
];

const TYPE_SIZES = [
  { id: "s", label: "Small", rem: 1.04 },
  { id: "m", label: "Medium", rem: 1.14 },
  { id: "l", label: "Large", rem: 1.26 },
];

/* the sections of this chapter — the contents sheet scrolls to them */
const SECTIONS = [
  { label: "The question before the science", p: 0 },
  { label: "Where patterns begin", p: 1 },
  { label: "Listening before abstracting", p: 2 },
  { label: "The ten forms", p: 3 },
];

/* Noor's quiet summary of the chapter — three beats, never a wall */
const CHAPTER_POINTS = [
  "The chapter's one claim: patterns of the language were listened to long before they were written down.",
  "The method it teaches: hear a form used three times, then name its scale — never the reverse.",
  "Where it is going next: the ten forms, built one ladder at a time, weak roots waiting at week six.",
];

type HL = { p: number; text: string; hue: string };

/* the passage the tradition of this reader always keeps lit */
const SEED_HIGHLIGHTS: HL[] = [{ p: 1, text: "Patterns were weighed before they were written.", hue: HUES[0].css }];

function HighlightedText({ text, marks }: { text: string; marks: HL[] }) {
  if (marks.length === 0) return <>{text}</>;
  /* find first occurrence of each mark, lay segments in order */
  const cuts: { start: number; end: number; css: string }[] = [];
  for (const m of marks) {
    const at = text.indexOf(m.text);
    if (at >= 0 && !cuts.some((c) => at < c.end && c.start < at + m.text.length)) {
      cuts.push({ start: at, end: at + m.text.length, css: m.hue });
    }
  }
  cuts.sort((a, b) => a.start - b.start);
  const out: React.ReactNode[] = [];
  let cursor = 0;
  cuts.forEach((c, i) => {
    if (c.start > cursor) out.push(text.slice(cursor, c.start));
    out.push(
      <span
        key={i}
        className="rounded-[3px]"
        style={{
          background: c.css,
          WebkitBoxDecorationBreak: "clone",
          boxDecorationBreak: "clone",
        }}
      >
        {text.slice(c.start, c.end)}
      </span>
    );
    cursor = c.end;
  });
  if (cursor < text.length) out.push(text.slice(cursor));
  return <>{out}</>;
}

export default function ReaderScreen({ id }: { id: string }) {
  const { toast, setNoorOpen, setNoorSeed, saved, toggleSave } = useIBAL();
  const item = LIBRARY.find((l) => l.id === id);
  const [hue, setHue] = useState(HUES[0]);
  const [marks, setMarks] = useState<HL[]>(SEED_HIGHLIGHTS);
  const [playing, setPlaying] = useState(false);
  const [tocOpen, setTocOpen] = useState(false);
  const [notes, setNotes] = useState<{ p: number; text: string }[]>([]);
  const [noteDraft, setNoteDraft] = useState("");
  const [progress, setProgress] = useState(item?.progress ?? 12);
  const [typeSize, setTypeSize] = useState(TYPE_SIZES[1]);
  const [focus, setFocus] = useState(false);
  const [picked, setPicked] = useState<string | null>(null); // last selected passage
  const [pointsOpen, setPointsOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);

  const isAudio = item?.kind === "Audio";

  /* reading progress is the book's own memory — it persists per work */
  useEffect(() => {
    if (!item) return;
    try {
      const raw = localStorage.getItem(`ibal.reader.${item.id}`);
      if (raw) {
        const v = JSON.parse(raw);
        if (typeof v?.progress === "number") setProgress(Math.max(v.progress, item.progress ?? 12));
        if (Array.isArray(v?.notes)) setNotes(v.notes.filter((n: unknown) => !!n));
      }
    } catch { /* first open */ }
  }, [item]);

  useEffect(() => {
    if (!item) return;
    try {
      localStorage.setItem(`ibal.reader.${item.id}`, JSON.stringify({ progress, notes }));
    } catch { /* private mode */ }
  }, [item, progress, notes]);

  /* reading scrolls; the thread of light follows */
  useEffect(() => {
    const el = focus ? null : scrollRef.current;
    if (!el || !item) return;
    const onScroll = () => {
      const max = el.scrollHeight - el.clientHeight;
      if (max > 0) setProgress(Math.max(item.progress ?? 12, Math.round((el.scrollTop / max) * 88) + 8));
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [item, focus]);

  /* escape leaves focus mode; the body holds its breath while inside */
  useEffect(() => {
    if (!focus) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setFocus(false); };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [focus]);

  /* narration breathes forward while it plays */
  useEffect(() => {
    if (!playing || !isAudio) return;
    const iv = setInterval(() => setProgress((p) => Math.min(100, p + 0.4)), 1000);
    return () => clearInterval(iv);
  }, [playing, isAudio]);

  /* selection becomes a highlight — choose a passage, then a light */
  const captureSelection = () => {
    const sel = window.getSelection();
    const text = sel?.toString().trim() ?? "";
    if (!sel || sel.isCollapsed || !text || !item) { setPicked(null); return; }
    const node = sel.anchorNode;
    const pEl = (node instanceof Element ? node : node?.parentElement)?.closest("[data-p]");
    if (!pEl) return;
    const p = Number(pEl.getAttribute("data-p"));
    const paragraph = READER_PARAGRAPHS[p];
    if (paragraph === undefined || !paragraph.includes(text)) {
      toast("Highlights follow the sentences exactly — try a shorter passage", "ok");
      sel.removeAllRanges();
      return;
    }
    setPicked(text);
    setMarks((ms) =>
      ms.some((m) => m.p === p && m.text === text)
        ? ms
        : [...ms.filter((m) => !(m.p === p && m.text === text)), { p, text, hue: hue.css }]
    );
    toast(`Held in ${hue.label.toLowerCase()} — ask Noor, or keep reading`, "noor");
    sel.removeAllRanges();
  };

  if (!item) {
    return (
      <div className="flex flex-col gap-8 pt-6">
        <BackButton to="library" label="Library" />
        <EmptyState
          title="That shelf is empty"
          hint="The link pointed at a work that has not been shelved yet. The collection is one step away."
          action="Back to the shelves"
          onAction={() => toast("The collection waits in Library", "ok")}
        />
      </div>
    );
  }

  const highlight = (h: (typeof HUES)[number]) => {
    setHue(h);
    const sel = window.getSelection();
    const text = sel?.toString().trim() ?? "";
    if (sel && !sel.isCollapsed && text) {
      captureSelection();
    } else {
      toast(`Light set to ${h.label.toLowerCase()} — select a passage to hold it`, "noor");
    }
  };

  const scrollToSection = (p: number) => {
    setTocOpen(false);
    const el = pageRef.current?.querySelector<HTMLElement>(`[data-p="${p}"]`);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
    toast(`Opened ${SECTIONS.find((s) => s.p === p)?.label ?? "the section"}`, "ok");
  };

  const addNote = () => {
    if (!noteDraft.trim()) return;
    setNotes((ns) => [...ns, { p: progress, text: noteDraft.trim() }]);
    setNoteDraft("");
    toast("Placed in the margin", "ok");
  };

  const askNoor = (about?: string) => {
    setNoorSeed(about
      ? `I am reading "${item.title}" by ${item.author}. Explain this passage slowly, with one example: "${about}"`
      : `I am at ${progress}% of "${item.title}" by ${item.author}. Walk me through the chapter so far, gently.`);
    setNoorOpen(true);
  };

  const kept = !!saved[item.id];

  /* the page — shared by the reading view and focus mode */
  const pageBody = (focusMode: boolean) => (
    <div ref={focusMode ? undefined : pageRef} className={`relative mx-auto w-full ${focusMode ? "max-w-[60ch]" : "max-w-[62ch]"}`}>
      {READER_PARAGRAPHS.map((p, i) => (
        <motion.p
          key={i}
          data-p={i}
          initial={focusMode ? { opacity: 0.9 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: focusMode ? 0 : i * 0.06, duration: DUR.glide, ease: EASE.rise }}
          className="serif mb-7 text-[var(--l-80)]"
          style={{ fontSize: `${typeSize.rem}rem`, lineHeight: 1.95 }}
        >
          <HighlightedText text={p} marks={marks.filter((m) => m.p === i)} />
        </motion.p>
      ))}

      {/* Noor, on this chapter — quiet, collapsible, honest */}
      <div className="mt-2">
        <button
          onClick={() => setPointsOpen((o) => !o)}
          aria-expanded={pointsOpen}
          className="flex min-h-[44px] w-full items-center gap-2.5 rounded-[var(--r-md)] px-4 py-3 text-left transition-colors"
          style={{ background: "rgba(183,169,216,0.06)", boxShadow: "inset 0 0 0 1px rgba(183,169,216,0.14)" }}
        >
          <NoorDot size={9} />
          <span className="mono text-[0.54rem] tracking-[0.16em] text-[var(--aura-violet)]">NOOR, ON THIS CHAPTER</span>
          <motion.span animate={{ rotate: pointsOpen ? 180 : 0 }} className="ml-auto text-[var(--l-40)]" aria-hidden>⌄</motion.span>
        </button>
        <AnimatePresence initial={false}>
          {pointsOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: DUR.glide, ease: EASE.glide }}
              className="overflow-hidden"
            >
              <div className="flex flex-col gap-3 rounded-[var(--r-md)] px-4.5 py-4 mt-2" style={{ background: "rgba(183,169,216,0.045)", boxShadow: "inset 0 0 0 1px rgba(183,169,216,0.10)" }}>
                {CHAPTER_POINTS.map((s, i) => (
                  <p key={i} className="flex items-start gap-2.5 text-[0.86rem] leading-[1.7] text-[var(--l-80)]">
                    <span className="mono mt-1 shrink-0 text-[0.5rem] text-[var(--aura-ice)]">{`0${i + 1}`}</span>
                    {s}
                  </p>
                ))}
                <button onClick={() => askNoor()} className="mono mt-1 min-h-[40px] text-left text-[0.54rem] tracking-[0.16em] text-[var(--noor)] transition-opacity hover:opacity-80">
                  ASK HER FOR MORE →
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-6 pt-1">
      <div className="flex items-center justify-between">
        <BackButton to="library" />
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => toggleSave(item.id, item.title)}
            aria-pressed={kept}
            className={`glass glass--veil flex h-11 w-11 items-center justify-center rounded-full ${kept ? "glow-warm" : ""}`}
            aria-label={kept ? "Kept in your library" : "Keep this work in your library"}
          >
            <Bookmark size={15} color={kept ? "var(--noor)" : "var(--l-60)"} fill={kept ? "var(--noor)" : "none"} />
          </button>
          <button onClick={() => setTocOpen(true)} className="glass glass--veil flex h-11 w-11 items-center justify-center rounded-full" aria-label="Contents">
            <List size={15} color="var(--l-60)" />
          </button>
          {!isAudio && (
            <button onClick={() => setFocus(true)} className="glass glass--veil flex h-11 w-11 items-center justify-center rounded-full" aria-label="Enter focus mode">
              <Maximize2 size={15} color="var(--l-60)" />
            </button>
          )}
        </div>
      </div>

      <div>
        <span className="kicker">{item.kind.toUpperCase()} · {item.author.toUpperCase()}</span>
        <h1 className="serif mt-2 text-[1.6rem] leading-tight text-[var(--l-100)]">{item.title}</h1>
        <p className="mono mt-2 text-[0.6rem] tracking-[0.16em] text-[var(--l-40)]">{item.meta.toUpperCase()} · {progress}% THROUGH</p>
      </div>

      <div className="h-[2px] w-full rounded-full bg-[var(--l-06)]">
        <motion.div animate={{ width: `${progress}%` }} transition={{ duration: 0.6, ease: EASE.glide }} className="h-full rounded-full" style={{ background: "linear-gradient(90deg, rgba(239,230,209,0.4), rgba(239,230,209,0.95))", boxShadow: "0 0 12px rgba(239,230,209,0.45)" }} />
      </div>

      {/* the page */}
      <div
        ref={scrollRef}
        className="glass grain relative max-h-[62vh] overflow-y-auto rounded-[var(--r-lg)] px-7 py-9 md:px-10"
        style={{ scrollbarWidth: "thin" }}
        onMouseUp={captureSelection}
        onTouchEnd={captureSelection}
      >
        {pageBody(false)}
      </div>

      {/* the picked passage — Noor is one tap away */}
      <AnimatePresence>
        {picked && !isAudio && (
          <motion.div
            initial={{ opacity: 0, y: 10, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 8, height: 0, transition: { duration: 0.24, ease: EASE.swift } }}
            transition={{ duration: DUR.glide, ease: EASE.rise }}
            className="glass glass--veil flex items-center gap-3 overflow-hidden rounded-[var(--r-md)] px-4.5 py-3.5"
          >
            <Highlighter size={14} color="var(--noor)" className="shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="mono text-[0.5rem] tracking-[0.16em] text-[var(--l-20)]">PASSAGE HELD</p>
              <p className="mt-1 truncate text-[0.82rem] text-[var(--l-60)]">“{picked}”</p>
            </div>
            <button onClick={() => askNoor(picked)} className="mono shrink-0 rounded-full px-4 py-2.5 text-[0.56rem] tracking-[0.14em] text-black transition-transform active:scale-95" style={{ background: "var(--noor)" }}>
              EXPLAIN
            </button>
            <button onClick={() => setPicked(null)} aria-label="Dismiss passage" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--l-40)] hover:bg-[rgba(255,255,255,0.06)]">
              <X size={13} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* tools */}
      <div className="glass glass--prism flex flex-wrap items-center gap-2 rounded-full px-4 py-3">
        {!isAudio ? (
          <>
            <span className="mono px-1 text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">HIGHLIGHT</span>
            {HUES.map((h) => (
              <button
                key={h.id}
                onClick={() => highlight(h)}
                className={`flex h-11 w-11 items-center justify-center rounded-full transition-all duration-300 ${hue.id === h.id ? "" : "opacity-60 hover:opacity-100"}`}
                aria-label={h.label}
                aria-pressed={hue.id === h.id}
              >
                <span
                  className="h-7 w-7 rounded-full transition-transform duration-300"
                  style={{ background: h.css, boxShadow: `inset 0 0 0 1px rgba(255,255,255,0.2), 0 0 14px -2px ${h.css}`, transform: hue.id === h.id ? "scale(1.15)" : undefined }}
                />
              </button>
            ))}
            <span className="hairline-v mx-1 h-6" />
            <span className="mono flex items-center gap-1 px-1 text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]"><Type size={12} /> TYPE</span>
            {TYPE_SIZES.map((t, i) => (
              <button
                key={t.id}
                onClick={() => { setTypeSize(t); toast(`The page set to ${t.label.toLowerCase()} type`, "ok"); }}
                aria-label={`${t.label} type`}
                aria-pressed={typeSize.id === t.id}
                className={`flex h-11 items-center rounded-full px-2.5 serif text-[var(--l-80)] transition-all ${typeSize.id === t.id ? "glow-warm text-[var(--noor)]" : "opacity-60 hover:opacity-100"}`}
                style={{ fontSize: `${0.72 + i * 0.16}rem` }}
              >
                {t.id === "s" ? <Minus size={11} /> : t.id === "l" ? <Plus size={13} /> : <span className="text-[0.78rem]">A</span>}
              </button>
            ))}
            <span className="hairline-v mx-1 h-6" />
          </>
        ) : (
          <button
            onClick={() => setPlaying(!playing)}
            className="glass glass--veil flex h-11 w-11 items-center justify-center rounded-full transition-all hover:bg-[rgba(255,255,255,0.07)]"
            aria-label={playing ? "Pause narration" : "Play narration"}
            aria-pressed={playing}
          >
            {playing ? <Pause size={14} color="var(--noor)" /> : <Play size={14} color="var(--l-80)" fill="var(--l-80)" />}
          </button>
        )}
        <button onClick={() => askNoor()} className="mono flex min-h-[44px] items-center gap-2.5 px-2 text-[0.6rem] tracking-[0.14em] text-[var(--l-60)] transition-colors hover:text-[var(--noor)]">
          <NoorDot size={9} /> ASK NOOR ABOUT THIS PAGE
        </button>
      </div>

      {/* margin notes */}
      <section className="glass glass--veil rounded-[var(--r-lg)] p-6">
        <span className="kicker !text-[0.6rem]">MARGIN</span>
        <div className="mt-4 flex flex-col gap-3.5">
          {notes.length === 0 && (
            <p className="text-[0.86rem] leading-[1.7] text-[var(--l-40)]">
              Nothing written here yet. Notes are yours alone — Noor sees them only when you ask.
            </p>
          )}
          {notes.map((n, i) => (
            <div key={i} className="flex items-start gap-3.5 rounded-[var(--r-sm)] px-4 py-3" style={{ background: "rgba(255,255,255,0.03)" }}>
              <StickyNote size={13} color="var(--noor-deep)" className="mt-0.5 shrink-0" />
              <p className="text-[0.86rem] leading-[1.7] text-[var(--l-60)]">{n.text}</p>
            </div>
          ))}
          <div className="flex items-center gap-2 rounded-full border border-[var(--l-06)] bg-[var(--s-2)] px-3 py-2 transition-colors focus-within:border-[rgba(239,230,209,0.3)]">
            <input
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) addNote(); }}
              placeholder="Write in the margin…"
              aria-label="Write in the margin"
              className="min-w-0 flex-1 bg-transparent px-2 py-1.5 text-[1rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
            />
            <button
              onClick={addNote}
              disabled={!noteDraft.trim()}
              className="mono h-11 shrink-0 items-center rounded-full px-4 text-[0.6rem] tracking-[0.14em] text-black transition-all disabled:opacity-30 flex"
              style={{ background: "var(--l-100)" }}
            >
              KEEP
            </button>
          </div>
        </div>
      </section>

      {/* contents — sections of the open work; choosing scrolls the page */}
      <Sheet open={tocOpen} onClose={() => setTocOpen(false)} title="In this work">
        <div className="flex flex-col gap-1">
          {SECTIONS.map((s, i) => (
            <button
              key={s.label}
              onClick={() => scrollToSection(s.p)}
              className="flex min-h-[52px] items-center gap-4 rounded-[var(--r-sm)] px-4 text-left transition-colors hover:bg-[rgba(255,255,255,0.05)]"
            >
              <span className="mono w-6 text-[0.62rem]" style={{ color: i === 1 ? "var(--noor)" : "var(--l-40)" }}>{String(i + 1).padStart(2, "0")}</span>
              <span className="text-[0.9rem]" style={{ color: i === 1 ? "var(--l-100)" : "var(--l-60)" }}>{s.label}</span>
            </button>
          ))}
        </div>
        <p className="mt-4 text-[0.84rem] leading-[1.7] text-[var(--l-20)]">
          The whole work lives on your shelf — this page opens where you last rested.
        </p>
      </Sheet>

      {/* ============ FOCUS MODE — the world steps aside ============
          Portalled to the body so it covers every layer of chrome,
          including the rail and the whisper that live above main. */}
      {typeof document !== "undefined" && createPortal(
        <AnimatePresence>
          {focus && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.3, ease: EASE.swift } }}
              transition={{ duration: DUR.glide }}
              className="fixed inset-0 z-[70] overflow-y-auto bg-[var(--s-abyss)]"
              role="dialog"
              aria-modal="true"
              aria-label="Focus reading"
            >
              <div className="pointer-events-none absolute inset-x-0 top-0 h-32" style={{ background: "linear-gradient(180deg, rgba(239,230,209,0.045), transparent)" }} aria-hidden />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32" style={{ background: "linear-gradient(0deg, rgba(239,230,209,0.045), transparent)" }} aria-hidden />

              <div className="relative mx-auto flex min-h-full max-w-[760px] flex-col px-6 py-6 md:px-10">
                {/* the quiet top — exit, progress, nothing else */}
                <div className="flex items-center justify-between pb-8">
                  <button
                    onClick={() => setFocus(false)}
                    className="mono flex min-h-[44px] items-center gap-2.5 rounded-full px-4 text-[0.58rem] tracking-[0.18em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]"
                    style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
                    data-autofocus
                  >
                    <X size={13} /> LEAVE FOCUS · ESC
                  </button>
                  <span className="mono text-[0.58rem] tracking-[0.2em] text-[var(--noor-deep)]">{progress}%</span>
                </div>

                <h1 className="serif pb-8 text-center text-[1.4rem] leading-[1.3] text-[var(--l-100)]">{item.title}</h1>

                <div onMouseUp={captureSelection} onTouchEnd={captureSelection}>
                  {pageBody(true)}
                </div>

                {/* the thread — one line of light at the bottom of the world */}
                <div className="sticky bottom-6 mt-10 h-[2px] w-full rounded-full bg-[var(--l-06)]">
                  <motion.div animate={{ width: `${progress}%` }} transition={{ duration: 0.6, ease: EASE.glide }} className="h-full rounded-full" style={{ background: "linear-gradient(90deg, rgba(239,230,209,0.4), rgba(239,230,209,0.95))", boxShadow: "0 0 12px rgba(239,230,209,0.45)" }} />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
}
