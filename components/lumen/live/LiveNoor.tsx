"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { NoorDot } from "@/components/noor/NoorOrb";

/* ============================================================
   NOOR, IN THE ROOM — the AI companion during the gathering.
   Not a chat window; a quiet presence that keeps key points
   as they land, each stamped to its moment. Tap a stamp to
   travel; ask her about the class and she carries the room's
   context with her.
   ------------------------------------------------------------
   BORN IN /design (Live Laboratory) · PROMOTED TO PRODUCTION
   ============================================================ */

export type NoorKeyPoint = { id: string; t: number; text: string };

export const KEYPOINTS_SEED: NoorKeyPoint[] = [
  { id: "k1", t: 372, text: "Form V turns the action back on its doer — the reflexive heart of تَفَعَّلَ." },
  { id: "k2", t: 842, text: "Form VI makes it mutual: two doers facing each other — تَفَاعَلَ." },
  { id: "k3", t: 1160, text: "Weak roots wait until week six; strong forms come first, on purpose." },
  { id: "k4", t: 1490, text: "One drill that works: recite the ten scales aloud in under forty seconds." },
];

export function fmtStamp(s: number) {
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export default function LiveNoor({
  elapsed,
  points: seed,
  onSeek,
  onAsk,
  height,
}: {
  elapsed: number;                // position in the session
  points?: NoorKeyPoint[];
  onSeek?: (t: number) => void;
  onAsk?: () => void;             // open Noor with the room's context
  height?: string;
}) {
  const reduce = useReducedMotion();
  const seedPts = seed ?? KEYPOINTS_SEED;

  /* points surface as the room reaches them */
  const visible = seedPts.filter((p) => p.t <= elapsed);
  const incoming = visible.length > 0 && elapsed - visible[visible.length - 1].t < 6;
  const latest = visible[visible.length - 1];
  const latestId = latest?.id ?? null;
  const seenRef = useRef<string | null>(null);

  useEffect(() => {
    if (latestId) seenRef.current = latestId;
  }, [latestId]);

  return (
    <div className="flex min-h-0 flex-col">
      {/* her presence line */}
      <div className="flex items-center gap-3 rounded-[var(--r-md)] px-4 py-3.5" style={{ boxShadow: "inset 0 0 0 1px rgba(183,169,216,0.14)", background: "rgba(183,169,216,0.045)" }}>
        <NoorDot size={10} />
        <div className="min-w-0 flex-1">
          {incoming && latest ? (
            <p className="shimmer-text text-[0.8rem]">Noor is keeping the last point…</p>
          ) : (
            <p className="text-[0.8rem] text-[var(--l-60)]">
              <span className="mono text-[0.54rem] tracking-[0.18em] text-[var(--aura-violet)]">NOOR · </span>
              listening quietly — {visible.length} point{visible.length === 1 ? "" : "s"} kept so far
            </p>
          )}
        </div>
      </div>

      {/* kept points */}
      <div className={`mt-4 flex min-h-0 flex-col gap-2.5 overflow-y-auto ${height ?? "max-h-[360px]"}`} style={{ scrollbarWidth: "none" }}>
        <AnimatePresence initial={false}>
          {visible.map((p, i) => {
            const isNew = i === visible.length - 1 && !reduce;
            return (
              <motion.div
                key={p.id}
                layout
                initial={{ opacity: 0, y: 14, filter: "blur(8px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: DUR.rise, ease: EASE.rise }}
                className="flex items-start gap-3 rounded-[var(--r-md)] px-4 py-3.5"
                style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
              >
                <button
                  onClick={() => onSeek?.(p.t)}
                  className="mono shrink-0 rounded-[var(--r-xs)] px-2 py-1 text-[0.56rem] tracking-[0.1em] transition-colors"
                  style={{ color: "var(--aura-violet)", background: "rgba(183,169,216,0.08)", cursor: onSeek ? "pointer" : "default" }}
                  aria-label={onSeek ? `Travel to ${fmtStamp(p.t)}` : `Point kept at ${fmtStamp(p.t)}`}
                >
                  {fmtStamp(p.t)}
                </button>
                <p className="text-[0.84rem] leading-[1.7] text-[var(--l-80)]">
                  {isNew && <span className="mr-2 inline-block h-1.5 w-1.5 rounded-full align-middle" style={{ background: "var(--aura-ice)", boxShadow: "0 0 8px rgba(170,195,216,0.8)" }} aria-hidden />}
                  {p.text}
                </p>
              </motion.div>
            );
          })}
        </AnimatePresence>
        {visible.length === 0 && (
          <p className="py-6 text-center text-[0.82rem] leading-[1.7] text-[var(--l-40)]">
            She is listening with you.<br />Points appear here as they land.
          </p>
        )}
      </div>

      {/* carry the room with you */}
      <button
        onClick={onAsk}
        className="mono mt-4 flex min-h-[42px] w-full items-center justify-center gap-2 rounded-[var(--r-md)] text-[0.56rem] tracking-[0.18em] text-[var(--noor)] transition-colors hover:bg-[rgba(255,255,255,0.04)]"
        style={{ boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.18)" }}
      >
        ASK NOOR ABOUT THIS CLASS <ArrowUpRight size={12} />
      </button>
    </div>
  );
}
