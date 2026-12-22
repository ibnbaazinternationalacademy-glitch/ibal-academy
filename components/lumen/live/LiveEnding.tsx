"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, BookOpen, Feather, Heart, Sparkles } from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useModal } from "@/components/app/kit";
import NoorOrb from "@/components/noor/NoorOrb";
import type { ReactionKey } from "@/components/lumen/ReactionBar";
import { REACTIONS } from "@/components/lumen/ReactionBar";

/* ============================================================
   THE ENDING — a gathering does not "end"; it closes.
   Light gathers, the room's numbers appear without bragging,
   one honest question is asked (the four words, never stars),
   and every path out is a path onward: replay, notes, next
   session.
   ------------------------------------------------------------
   BORN IN /design (Live Laboratory) · PROMOTED TO PRODUCTION
   ============================================================ */

const ICONS: Record<ReactionKey, typeof Heart> = { loved: Heart, amin: Sparkles, beneficial: BookOpen, beautiful: Feather };

export default function LiveEnding({
  open,
  onClose,
  title,
  minutes,
  points,
  notes,
  onReplay,
  onToast,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  minutes: number;
  points: number;
  notes: number;
  onReplay: () => void;
  onToast?: (text: string, tone?: "ok" | "noor" | "live") => void;
}) {
  const say = (t: string, tone: "ok" | "noor" | "live" = "ok") => onToast?.(t, tone);
  const ref = useModal(open, onClose);
  const reduce = useReducedMotion();
  const sparks = useMemo(seededSparks, []);
  const [word, setWord] = useState<ReactionKey | null>(null);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.3, ease: EASE.swift } }}
          transition={{ duration: 0.4 }}
          className="fixed inset-0 z-[75] overflow-y-auto"
          role="alertdialog"
          aria-modal="true"
          aria-label="The gathering has closed"
        >
          <div className="absolute inset-0 bg-black/82 backdrop-blur-2xl" />

          {/* rising light — the circle closes gently */}
          <div className="pointer-events-none absolute inset-0" aria-hidden>
            {sparks.map((s, i) => (
              <motion.span
                key={i}
                initial={{ x: 0, y: 0, opacity: 0, scale: s.scale }}
                animate={
                  reduce
                    ? { x: 0, y: -s.height * 0.5, opacity: 0.4, scale: s.scale }
                    : { x: [0, s.drift], y: [0, -s.height * 0.6, -s.height], opacity: [0, 0.8, 0], scale: [s.scale, s.scale * 1.2, s.scale] }
                }
                transition={reduce ? { duration: 0 } : { duration: s.dur, delay: s.delay, repeat: Infinity, ease: "easeInOut" }}
                className="absolute rounded-full"
                style={{
                  left: `${s.left}%`,
                  bottom: "-4px",
                  width: s.size,
                  height: s.size,
                  background: "radial-gradient(circle at 35% 30%, #ffffff, var(--noor) 60%, transparent 100%)",
                  boxShadow: "0 0 12px rgba(239,230,209,0.7)",
                }}
              />
            ))}
          </div>

          <motion.div
            ref={ref}
            tabIndex={-1}
            initial={{ y: 44, scale: 0.97, opacity: 0, filter: "blur(14px)" }}
            animate={{ y: 0, scale: 1, opacity: 1, filter: "blur(0px)" }}
            exit={{ y: 26, scale: 0.98, opacity: 0, filter: "blur(8px)", transition: { duration: 0.28, ease: EASE.swift } }}
            transition={{ duration: DUR.cinematic, ease: EASE.rise }}
            className="relative mx-auto my-auto flex min-h-full w-[min(94vw,560px)] items-center py-8 outline-none"
          >
            <div className="glass glass--prism grain relative w-full overflow-hidden rounded-[var(--r-xl)] px-7 py-10 md:px-10">
              <div aria-hidden className="absolute inset-x-0 top-0 h-48" style={{ background: "radial-gradient(62% 100% at 50% 0%, rgba(239,230,209,0.12), transparent 75%)" }} />

              <div className="relative text-center">
                <motion.div initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.9, ease: EASE.rise, delay: 0.08 }} className="mx-auto w-fit">
                  <NoorOrb size={92} state="responding" />
                </motion.div>

                <p className="mono mt-6 text-[0.56rem] tracking-[0.26em] text-[var(--noor-deep)]">THE CIRCLE CLOSES</p>
                <h1 className="serif mt-3 text-[1.7rem] leading-[1.25] text-[var(--l-100)]">{title}</h1>

                {/* the room, honestly counted */}
                <div className="mx-auto mt-8 grid max-w-[380px] grid-cols-3 gap-3">
                  {[
                    { n: String(minutes), l: "MINUTES TOGETHER" },
                    { n: String(points), l: "KEY POINTS KEPT" },
                    { n: String(notes), l: "NOTES OF YOURS" },
                  ].map((s, i) => (
                    <motion.div
                      key={s.l}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.25 + i * 0.1, duration: DUR.glide, ease: EASE.rise }}
                      className="rounded-[var(--r-md)] px-2 py-4"
                      style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
                    >
                      <p className="serif text-[1.7rem] leading-none text-[var(--l-100)]">{s.n}</p>
                      <p className="mono mt-2 text-[0.46rem] tracking-[0.16em] text-[var(--l-40)]">{s.l}</p>
                    </motion.div>
                  ))}
                </div>

                {/* the four words — never stars */}
                <p className="mono mt-9 text-[0.54rem] tracking-[0.2em] text-[var(--l-40)]">HOW DID THIS GATHERING SIT WITH YOU?</p>
                <div className="mt-4 flex items-center justify-center gap-2.5">
                  {REACTIONS.map((r) => {
                    const Icon = ICONS[r.key];
                    const chosen = word === r.key;
                    return (
                      <motion.button
                        key={r.key}
                        onClick={() => { setWord(r.key); say(`Thank you — "${r.label}" reached the teacher`, "noor"); }}
                        aria-label={r.label}
                        aria-pressed={chosen}
                        whileTap={{ scale: 0.9 }}
                        className="flex h-[52px] w-[52px] items-center justify-center rounded-full transition-all duration-300"
                        style={{
                          background: chosen ? "rgba(239,230,209,0.13)" : "rgba(255,255,255,0.04)",
                          boxShadow: chosen ? "inset 0 0 0 1px rgba(239,230,209,0.4), 0 0 24px -6px rgba(239,230,209,0.3)" : "inset 0 0 0 1px rgba(255,255,255,0.07)",
                        }}
                      >
                        <Icon size={17} color={chosen ? "var(--noor)" : "var(--l-40)"} fill={chosen && r.key === "loved" ? "var(--noor)" : "none"} />
                      </motion.button>
                    );
                  })}
                </div>
                {word && (
                  <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mono mt-3 text-[0.54rem] tracking-[0.16em] text-[var(--noor)]">
                    {word === "amin" ? "AMĪN — AND TO YOU" : REACTIONS.find((r) => r.key === word)?.label.toUpperCase()}
                  </motion.p>
                )}

                {/* every exit is a path onward */}
                <div className="mt-9 flex flex-col gap-2.5">
                  <button
                    onClick={onReplay}
                    className="flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-full text-[0.88rem] font-medium text-black transition-all duration-300 hover:scale-[1.01] active:scale-[0.98]"
                    style={{ background: "var(--l-100)", boxShadow: "0 0 36px -8px rgba(239,230,209,0.55)" }}
                    data-autofocus
                  >
                    RETURN TO THE REPLAY TONIGHT <ArrowRight size={14} />
                  </button>
                  <div className="flex gap-2.5">
                    <button
                      onClick={() => { say("Your notes are already saved to the library", "noor"); onClose(); }}
                      className="glass glass--veil flex min-h-[48px] flex-1 items-center justify-center rounded-full text-[0.82rem] text-[var(--l-100)] transition-all hover:bg-[rgba(255,255,255,0.07)]"
                    >
                      My notes are kept
                    </button>
                    <button
                      onClick={onClose}
                      className="glass glass--veil flex min-h-[48px] flex-1 items-center justify-center rounded-full text-[0.82rem] text-[var(--l-60)] transition-all hover:bg-[rgba(255,255,255,0.07)]"
                    >
                      Leave quietly
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* the same seeded field as Celebration — one quiet firework language */
function seededSparks() {
  let h = 20263;
  const rnd = () => {
    h = (h * 1664525 + 1013904223) >>> 0;
    return h / 4294967296;
  };
  return Array.from({ length: 14 }, (_, i) => {
    const left = 6 + rnd() * 88;
    const size = 3 + Math.round(rnd() * 5);
    const drift = (rnd() - 0.5) * 90;
    const height = 38 + rnd() * 52;
    return {
      left, size, drift, height,
      scale: 0.8 + rnd() * 0.7,
      dur: 5.5 + rnd() * 4.5,
      delay: i * 0.42 + rnd() * 0.8,
    };
  });
}
