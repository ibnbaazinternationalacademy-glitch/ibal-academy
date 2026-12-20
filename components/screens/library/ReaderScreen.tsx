"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Highlighter, List, Pause, Play, StickyNote } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { LIBRARY, READER_PARAGRAPHS } from "@/lib/data";
import { BackButton, Sheet } from "@/components/app/kit";
import NoorOrb, { NoorDot } from "@/components/noor/NoorOrb";

/* ============================================================
   READER — reading as it should feel on OLED: a page of light
   in the dark, margins that listen, highlights that stay warm.
   ============================================================ */

const HUES = [
  { id: "warm", label: "Warm light", css: "rgba(239,230,209,0.16)" },
  { id: "ice", label: "Cool light", css: "rgba(170,195,216,0.18)" },
  { id: "violet", label: "Deep light", css: "rgba(183,169,216,0.18)" },
];

export default function ReaderScreen({ id }: { id: string }) {
  const { toast, setNoorOpen } = useIBAL();
  const item = LIBRARY.find((l) => l.id === id) ?? LIBRARY[1];
  const [hue, setHue] = useState(HUES[0]);
  const [playing, setPlaying] = useState(false);
  const [tocOpen, setTocOpen] = useState(false);
  const [notes, setNotes] = useState<{ p: number; text: string }[]>([]);
  const [noteDraft, setNoteDraft] = useState("");
  const [progress, setProgress] = useState(item.progress ?? 12);
  const scrollRef = useRef<HTMLDivElement>(null);

  const isAudio = item.kind === "Audio";

  /* reading scrolls; the thread of light follows */
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => {
      const max = el.scrollHeight - el.clientHeight;
      if (max > 0) setProgress(Math.max(item.progress ?? 12, Math.round((el.scrollTop / max) * 88) + 8));
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [item.progress]);

  const highlight = (h: (typeof HUES)[number]) => {
    setHue(h);
    toast(`Highlights now rest in ${h.label.toLowerCase()}`, "noor");
    const sel = window.getSelection();
    sel?.removeAllRanges();
  };

  return (
    <div className="flex flex-col gap-6 pt-1">
      <div className="flex items-center justify-between">
        <BackButton to="library" />
        <div className="flex items-center gap-2.5">
          <button onClick={() => setTocOpen(true)} className="glass glass--veil flex h-10 w-10 items-center justify-center rounded-full" aria-label="Contents">
            <List size={15} color="var(--l-60)" />
          </button>
          {!isAudio && (
            <button onClick={() => setNoorOpen(true)} className="glass glass--veil flex h-10 w-10 items-center justify-center rounded-full" aria-label="Ask Noor about this page">
              <NoorDot size={10} />
            </button>
          )}
        </div>
      </div>

      <div>
        <span className="kicker">{item.kind.toUpperCase()} · {item.author.toUpperCase()}</span>
        <h1 className="serif mt-2 text-[1.6rem] leading-tight text-[var(--l-100)]">{item.title}</h1>
        <p className="mono mt-2 text-[0.6rem] tracking-[0.16em] text-[var(--l-20)]">CHAPTER TWO — WHERE PATTERNS BEGIN · {progress}% THROUGH</p>
      </div>

      <div className="h-[2px] w-full rounded-full bg-[var(--l-06)]">
        <motion.div animate={{ width: `${progress}%` }} transition={{ duration: 0.6, ease: EASE.glide }} className="h-full rounded-full" style={{ background: "linear-gradient(90deg, rgba(239,230,209,0.4), rgba(239,230,209,0.95))", boxShadow: "0 0 12px rgba(239,230,209,0.45)" }} />
      </div>

      {/* the page */}
      <div
        ref={scrollRef}
        className="glass grain relative max-h-[62vh] overflow-y-auto rounded-[var(--r-lg)] px-7 py-9 md:px-10"
        style={{ scrollbarWidth: "thin" }}
      >
        <div className="relative mx-auto max-w-[62ch]">
          {READER_PARAGRAPHS.map((p, i) => (
            <motion.p
              key={i}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06, duration: DUR.glide, ease: EASE.rise }}
              className="serif mb-7 text-[1.12rem] leading-[1.95] text-[var(--l-80)]"
            >
              {i === 1 ? (
                <>
                  The scholar's first instrument was therefore not the dictionary but the ear.
                  <span className="rounded-[4px] px-1" style={{ background: hue.css, boxShadow: `0 0 16px -4px ${hue.css}` }}>
                    {" "}Patterns were weighed before they were written.
                  </span>{" "}
                  A scale such as <span className="ar inline text-[1.05rem]">كَتَبَ · كِتَاب · كَاتِب</span> was not invented; it was observed, the way a tide is observed, and only later given rules.
                </>
              ) : (
                p
              )}
            </motion.p>
          ))}
        </div>
      </div>

      {/* tools */}
      <div className="glass glass--prism flex flex-wrap items-center gap-3 rounded-full px-4 py-3">
        {!isAudio ? (
          <>
            <span className="mono px-2 text-[0.56rem] tracking-[0.14em] text-[var(--l-20)]">HIGHLIGHT</span>
            {HUES.map((h) => (
              <button
                key={h.id}
                onClick={() => highlight(h)}
                className={`h-7 w-7 rounded-full transition-all duration-300 ${hue.id === h.id ? "scale-110" : "opacity-60 hover:opacity-100"}`}
                style={{ background: h.css, boxShadow: `inset 0 0 0 1px rgba(255,255,255,0.2), 0 0 14px -2px ${h.css}` }}
                aria-label={h.label}
              />
            ))}
            <span className="hairline-v mx-1 h-6" />
          </>
        ) : (
          <button
            onClick={() => setPlaying(!playing)}
            className="glass glass--veil flex h-10 w-10 items-center justify-center rounded-full transition-all hover:bg-[rgba(255,255,255,0.07)]"
            aria-label={playing ? "Pause narration" : "Play narration"}
          >
            {playing ? <Pause size={14} color="var(--noor)" /> : <Play size={14} color="var(--l-80)" fill="var(--l-80)" />}
          </button>
        )}
        <span className="hairline-v mx-1 h-6" />
        <button onClick={() => setNoorOpen(true)} className="mono flex items-center gap-2.5 px-2 text-[0.6rem] tracking-[0.14em] text-[var(--l-60)] transition-colors hover:text-[var(--noor)]">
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
          <div className="flex items-center gap-3 rounded-full border border-[var(--l-06)] bg-[var(--s-2)] px-5 py-3 transition-colors focus-within:border-[rgba(239,230,209,0.3)]">
            <input
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && noteDraft.trim()) { setNotes((ns) => [...ns, { p: progress, text: noteDraft }]); setNoteDraft(""); toast("Placed in the margin", "ok"); } }}
              placeholder="Write in the margin…"
              className="min-w-0 flex-1 bg-transparent text-[0.86rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
            />
          </div>
        </div>
      </section>

      {/* TOC sheet */}
      <Sheet open={tocOpen} onClose={() => setTocOpen(false)} title="Contents">
        <div className="flex flex-col gap-1">
          {["Chapter One — The Question Before the Science", "Chapter Two — Where Patterns Begin", "Chapter Three — Listening Before Abstracting", "Chapter Four — The Ten Forms", "Chapter Five — Meaning that Moves"].map((c, i) => (
            <button
              key={c}
              onClick={() => { setTocOpen(false); toast(`Opened ${c.split("—")[0].trim()}`, "ok"); }}
              className={`flex items-center gap-4 rounded-[var(--r-sm)] px-4 py-3.5 text-left transition-colors hover:bg-[rgba(255,255,255,0.05)] ${i === 1 ? "bg-[rgba(255,255,255,0.045)]" : ""}`}
            >
              <span className="mono w-6 text-[0.62rem]" style={{ color: i === 1 ? "var(--noor)" : "var(--l-20)" }}>{String(i + 1).padStart(2, "0")}</span>
              <span className="text-[0.9rem]" style={{ color: i === 1 ? "var(--l-100)" : "var(--l-60)" }}>{c}</span>
            </button>
          ))}
        </div>
      </Sheet>
    </div>
  );
}
