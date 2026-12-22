"use client";

import { useMemo } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useModal } from "@/components/app/kit";
import NoorOrb from "@/components/noor/NoorOrb";

/* ============================================================
   CELEBRATION — completion is not a checkbox; it is a moment
   of light. Rising sparks, one breathing orb, one honest
   sentence, and clear next steps. Never confetti, never noise.
   ------------------------------------------------------------
   BORN IN /design (Lumen Lab v1.1) · PROMOTED TO PRODUCTION
   ============================================================ */

export type CelebrationAction = { label: string; onClick: () => void; primary?: boolean };

export default function Celebration({
  open,
  onClose,
  eyebrow,
  title,
  lines,
  actions,
}: {
  open: boolean;
  onClose: () => void;
  eyebrow: string;
  title: string;
  lines?: string[];
  actions: CelebrationAction[];
}) {
  const ref = useModal(open, onClose);
  const reduce = useReducedMotion();
  const sparks = useMemo(() => seededSparks(), []); // stable for the overlay's life

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.3, ease: EASE.swift } }}
          transition={{ duration: 0.4 }}
          className="fixed inset-0 z-[75] overflow-hidden"
          role="alertdialog"
          aria-modal="true"
          aria-label={title}
        >
          <button className="absolute inset-0 bg-black/78 backdrop-blur-2xl" onClick={onClose} aria-label="Close celebration" tabIndex={-1} />

          {/* rising light — the only confetti IBAL allows */}
          <div className="pointer-events-none absolute inset-0" aria-hidden>
            {sparks.map((s, i) => (
              <motion.span
                key={i}
                initial={{ x: s.x0, y: s.y0, opacity: 0, scale: s.scale }}
                animate={
                  reduce
                    ? { x: s.x0, y: s.y1, opacity: 0.5, scale: s.scale }
                    : { x: [s.x0, s.x1], y: [s.y0, s.y1, s.y2], opacity: [0, 0.85, 0], scale: [s.scale, s.scale * 1.25, s.scale] }
                }
                transition={reduce ? { duration: 0 } : { duration: s.dur, delay: s.delay, repeat: Infinity, ease: "easeInOut" }}
                className="absolute rounded-full"
                style={{
                  left: `${s.left}%`,
                  bottom: "-6px",
                  width: s.size,
                  height: s.size,
                  background: "radial-gradient(circle at 35% 30%, #ffffff, var(--noor) 60%, transparent 100%)",
                  boxShadow: "0 0 14px rgba(239,230,209,0.75)",
                  filter: "blur(0.4px)",
                }}
              />
            ))}
          </div>

          <motion.div
            ref={ref}
            tabIndex={-1}
            initial={{ y: 44, scale: 0.97, opacity: 0, filter: "blur(14px)" }}
            animate={{ y: 0, scale: 1, opacity: 1, filter: "blur(0px)" }}
            exit={{ y: 28, scale: 0.98, opacity: 0, filter: "blur(8px)", transition: { duration: 0.28, ease: EASE.swift } }}
            transition={{ duration: DUR.cinematic, ease: EASE.rise }}
            className="absolute inset-x-0 top-1/2 mx-auto w-[min(92vw,520px)] -translate-y-1/2 outline-none"
          >
            <div className="glass glass--prism grain relative overflow-hidden rounded-[var(--r-xl)] px-8 py-10 text-center">
              <div aria-hidden className="absolute inset-x-0 top-0 h-44" style={{ background: "radial-gradient(62% 100% at 50% 0%, rgba(239,230,209,0.13), transparent 75%)" }} />
              <button
                onClick={onClose}
                className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full text-[var(--l-40)] transition-colors hover:bg-[rgba(255,255,255,0.05)] hover:text-[var(--l-100)]"
                aria-label="Close celebration"
              >
                <X size={15} />
              </button>

              <div className="relative">
                <motion.div
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.9, ease: EASE.rise, delay: 0.1 }}
                  className="mx-auto w-fit"
                >
                  <NoorOrb size={104} state="responding" />
                </motion.div>

                <p className="mono mt-6 text-[0.58rem] tracking-[0.24em] text-[var(--noor-deep)]">{eyebrow}</p>
                <h1 className="serif mt-3.5 text-[1.8rem] leading-[1.2] text-[var(--l-100)]">{title}</h1>
                {lines?.map((l) => (
                  <p key={l} className="mx-auto mt-3 max-w-[42ch] text-[0.9rem] leading-[1.75] text-[var(--l-40)]">{l}</p>
                ))}

                <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
                  {actions.map((a) =>
                    a.primary ? (
                      <button
                        key={a.label}
                        onClick={a.onClick}
                        className="min-h-[48px] rounded-full px-7 text-[0.86rem] font-medium text-black transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
                        style={{ background: "var(--l-100)", boxShadow: "0 0 34px -8px rgba(239,230,209,0.6)" }}
                        data-autofocus
                      >
                        {a.label}
                      </button>
                    ) : (
                      <button
                        key={a.label}
                        onClick={a.onClick}
                        className="glass glass--veil min-h-[48px] rounded-full px-6 text-[0.86rem] text-[var(--l-100)] transition-all duration-300 hover:bg-[rgba(255,255,255,0.07)] active:scale-[0.98]"
                      >
                        {a.label}
                      </button>
                    )
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* a deterministic field of sparks — the same quiet firework each time,
   so reduce-motion users see the same composition, simply still */
function seededSparks() {
  let h = 20260;
  const rnd = () => {
    h = (h * 1664525 + 1013904223) >>> 0;
    return h / 4294967296;
  };
  return Array.from({ length: 14 }, (_, i) => {
    const left = 6 + rnd() * 88;
    const size = 3 + Math.round(rnd() * 5);
    const x0 = 0;
    const drift = (rnd() - 0.5) * 90;
    const height = 38 + rnd() * 52;
    return {
      left,
      size,
      x0,
      x1: drift,
      y0: 0,
      y1: -height * 0.6,
      y2: -height,
      scale: 0.8 + rnd() * 0.7,
      dur: 5.5 + rnd() * 4.5,
      delay: i * 0.42 + rnd() * 0.8,
    };
  });
}
