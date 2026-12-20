"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Pause, Play, RotateCcw } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { BackButton } from "@/components/app/kit";

/* ============================================================
   REPLAY — the gathering, kept. Chapters as thresholds of light.
   ============================================================ */

const TOTAL_SECONDS = 46 * 60;

const CHAPTERS = [
  { t: "00:00", label: "Opening & recap of Form IV" },
  { t: "06:12", label: "Form V — the reflexive turn" },
  { t: "14:02", label: "The scale everyone asks about" },
  { t: "24:47", label: "Noor's pinned example" },
  { t: "33:20", label: "Questions from the room" },
  { t: "42:05", label: "Closing duʿāʾ" },
];

const toSeconds = (t: string) => {
  const [m, s] = t.split(":").map(Number);
  return m * 60 + s;
};

export default function ReplayScreen() {
  const { toast } = useIBAL();
  const [playing, setPlaying] = useState(false);
  const [pos, setPos] = useState(toSeconds("06:12")); // seconds

  /* the replay breathes forward while playing */
  useEffect(() => {
    if (!playing) return;
    const iv = setInterval(() => setPos((p) => Math.min(TOTAL_SECONDS, p + 1)), 1000);
    return () => clearInterval(iv);
  }, [playing]);

  const chapter = CHAPTERS.reduce((acc, c, i) => (pos >= toSeconds(c.t) ? i : acc), 0);
  const pct = (pos / TOTAL_SECONDS) * 100;
  const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  return (
    <div className="flex flex-col gap-7 pt-1">
      <div className="flex items-center justify-between">
        <BackButton to="live" />
        <span className="kicker">REPLAY · KEPT FOR THE COHORT</span>
      </div>

      {/* player */}
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: DUR.glide, ease: EASE.rise }} className="relative aspect-video w-full overflow-hidden rounded-[var(--r-lg)] bg-[var(--s-1)]" style={{ boxShadow: "0 40px 100px -40px rgba(0,0,0,0.95)" }}>
        <div className="absolute inset-0" style={{ background: "radial-gradient(52% 62% at 30% 26%, rgba(239,230,209,0.13), transparent 68%), linear-gradient(180deg, var(--s-2), var(--s-void))" }} />
        <div className="grain absolute inset-0" />
        <div className="absolute left-[14%] top-[18%] h-[46%] w-[26%] rounded-t-full border border-[rgba(255,255,255,0.07)]" />

        {!playing && (
          <button
            onClick={() => setPlaying(true)}
            className="absolute left-1/2 top-1/2 flex h-[70px] w-[70px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full transition-transform duration-300 hover:scale-105"
            style={{ background: "rgba(255,255,255,0.96)", boxShadow: "0 0 50px -6px rgba(239,230,209,0.6)" }}
            aria-label="Play replay"
          >
            <Play size={24} color="var(--s-2)" fill="var(--s-2)" className="ml-1" />
          </button>
        )}

        <div className="absolute inset-x-0 bottom-0 px-4.5 pb-4.5">
          <div className="mb-3 h-[3px] w-full rounded-full bg-[rgba(255,255,255,0.10)]">
            <div className="h-full rounded-full" style={{ width: `${pct}%`, background: "linear-gradient(90deg, rgba(239,230,209,0.4), rgba(239,230,209,0.95))", boxShadow: "0 0 12px rgba(239,230,209,0.5)", transition: "width 0.4s ease" }} />
          </div>
          <div className="glass glass--veil flex items-center gap-2 rounded-full px-2.5 py-2">
            <button onClick={() => setPlaying(!playing)} className="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-[rgba(255,255,255,0.07)]" aria-label={playing ? "Pause" : "Play"}>
              {playing ? <Pause size={15} color="var(--l-100)" /> : <Play size={15} color="var(--l-100)" fill="var(--l-100)" />}
            </button>
            <button onClick={() => { setPos(0); setPlaying(false); toast("Rewound to the opening", "ok"); }} className="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-[rgba(255,255,255,0.07)]" aria-label="Restart">
              <RotateCcw size={14} color="var(--l-60)" />
            </button>
            <span className="mono px-2 text-[0.64rem] tracking-[0.08em] text-[var(--l-60)]">{fmt(pos)} / 46:00</span>
            <span className="mono ml-auto pr-3 hidden text-[0.62rem] tracking-[0.12em] text-[var(--l-40)] sm:block">{CHAPTERS[chapter].label.toUpperCase()}</span>
          </div>
        </div>
      </motion.div>

      {/* chapters */}
      <div className="flex flex-col gap-2.5">
        <span className="kicker">CHAPTERS</span>
        {CHAPTERS.map((c, i) => (
          <button
            key={c.t}
            onClick={() => { setPos(toSeconds(c.t)); setPlaying(true); }}
            className={`flex min-h-[56px] items-center gap-4.5 rounded-[var(--r-md)] px-5 py-3.5 text-left transition-colors duration-300 hover:bg-[rgba(255,255,255,0.045)] ${i === chapter ? "bg-[rgba(255,255,255,0.04)]" : ""}`}
            style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
          >
            <span className="mono w-12 shrink-0 text-[0.62rem]" style={{ color: i === chapter ? "var(--noor)" : "var(--l-40)" }}>{c.t}</span>
            <span className="flex-1 text-[0.88rem]" style={{ color: i === chapter ? "var(--l-100)" : "var(--l-60)" }}>{c.label}</span>
            {i === chapter && <span className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--noor)", boxShadow: "0 0 10px rgba(239,230,209,0.8)" }} />}
          </button>
        ))}
      </div>
    </div>
  );
}
