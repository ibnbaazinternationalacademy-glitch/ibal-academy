"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Highlighter, List, Pause, Play, StickyNote } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { LIBRARY, READER_PARAGRAPHS } from "@/lib/data";
import { BackButton, EmptyState, Sheet } from "@/components/app/kit";
import NoorDot from "@/components/noor/NoorOrb";

/* ============================================================
   READER — reading as it should feel on OLED: a page of light
   in the dark, margins that listen, highlights that stay warm
   where you put them.
   ============================================================ */

const HUES = [
  { id: "warm", label: "Warm light", css: "rgba(239,230,209,0.16)" },
  { id: "ice", label: "Cool light", css: "rgba(170,195,216,0.18)" },
  { id: "violet", label: "Deep light", css: "rgba(183,169,216,0.18)" },
];

/* the sections of this chapter — the contents sheet scrolls to them */
const SECTIONS = [
  { label: "The question before the science", p: 0 },
  { label: "Where patterns begin", p: 1 },
  { label: "Listening before abstracting", p: 2 },
  { label: "The ten forms", p: 3 },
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
      <span key={i} className="rounded-[4px] px-1" style={{ background: c.css, boxShadow: `0 0 16px -4px ${c.css}` }}>
        {text.slice(c.start, c.end)}
      </span>
    );
    cursor = c.end;
  });
  if (cursor < text.length) out.push(text.slice(cursor));
  return <>{out}</>;
}

export default function ReaderScreen({ id }: { id: string }) {
  const { toast, setNoorOpen } = useIBAL();
  const item = LIBRARY.find((l) => l.id === id);
  const [hue, setHue] = useState(HUES[0]);
  const [marks, setMarks] = useState<HL[]>(SEED_HIGHLIGHTS);
  const [playing, setPlaying] = useState(false);
  const [tocOpen, setTocOpen] = useState(false);
  const [notes, setNotes] = useState<{ p: number; text: string }[]>([]);
  const [noteDraft, setNoteDraft] = useState("");
  const [progress, setProgress] = useState(item?.progress ?? 12);
  const scrollRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);

  const isAudio = item?.kind === "Audio";

  /* reading scrolls; the thread of light follows */
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !item) return;
    const onScroll = () => {
      const max = el.scrollHeight - el.clientHeight;
      if (max > 0) setProgress(Math.max(item.progress ?? 12, Math.round((el.scrollTop / max) * 88) + 8));
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [item]);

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
    if (!sel || sel.isCollapsed || !text || !item) return;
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
    setMarks((ms) =>
      ms.some((m) => m.p === p && m.text === text)
        ? ms
        : [...ms.filter((m) => !(m.p === p && m.text === text)), { p, text, hue: hue.css }]
    );
    toast(`Held in ${hue.label.toLowerCase()} — the passage will stay warm`, "noor");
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
      captureSelectionWith(h);
    } else {
      toast(`Light set to ${h.label.toLowerCase()} — select a passage to hold it`, "noor");
    }
  };

  const captureSelectionWith = (h: (typeof HUES)[number]) => {
    const sel = window.getSelection();
    const text = sel?.toString().trim() ?? "";
    if (!sel || sel.isCollapsed || !text) return;
    const node = sel.anchorNode;
    const pEl = (node instanceof Element ? node : node?.parentElement)?.closest("[data-p]");
    sel.removeAllRanges();
    if (!pEl) return;
    const p = Number(pEl.getAttribute("data-p"));
    const paragraph = READER_PARAGRAPHS[p];
    if (paragraph === undefined || !paragraph.includes(text)) {
      toast("Highlights follow the sentences exactly — try a shorter passage", "ok");
      return;
    }
    setMarks((ms) =>
      ms.some((m) => m.p === p && m.text === text)
        ? ms
        : [...ms.filter((m) => !(m.p === p && m.text === text)), { p, text, hue: h.css }]
    );
    toast(`Held in ${h.label.toLowerCase()} — the passage will stay warm`, "noor");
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

  return (
    <div className="flex flex-col gap-6 pt-1">
      <div className="flex items-center justify-between">
        <BackButton to="library" />
        <div className="flex items-center gap-2.5">
          <button onClick={() => setTocOpen(true)} className="glass glass--veil flex h-11 w-11 items-center justify-center rounded-full" aria-label="Contents">
            <List size={15} color="var(--l-60)" />
          </button>
          {!isAudio && (
            <button onClick={() => setNoorOpen(true)} className="glass glass--veil flex h-11 w-11 items-center justify-center rounded-full" aria-label="Ask Noor about this page">
              <NoorDot size={10} />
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
        <div ref={pageRef} className="relative mx-auto max-w-[62ch]">
          {READER_PARAGRAPHS.map((p, i) => (
            <motion.p
              key={i}
              data-p={i}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06, duration: DUR.glide, ease: EASE.rise }}
              className="serif mb-7 text-[1.12rem] leading-[1.95] text-[var(--l-80)]"
            >
              <HighlightedText text={p} marks={marks.filter((m) => m.p === i)} />
            </motion.p>
          ))}
        </div>
      </div>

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
        <span className="hairline-v mx-1 h-6" />
        <button onClick={() => setNoorOpen(true)} className="mono flex min-h-[44px] items-center gap-2.5 px-2 text-[0.6rem] tracking-[0.14em] text-[var(--l-60)] transition-colors hover:text-[var(--noor)]">
          <Highlighter size={13} /> ASK NOOR ABOUT THIS PAGE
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
    </div>
  );
}
