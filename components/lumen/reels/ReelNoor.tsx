"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBALSafe } from "@/lib/store";
import { NoorDot } from "@/components/noor/NoorOrb";

/* ============================================================
   NOOR, FOR A SHORT — fifteen seconds of her light.
   A collapsible card that distils the reel into three beats.
   "Ask Noor" carries the reel's context into her room.
   ------------------------------------------------------------
   BORN IN /design (Shorts Laboratory) · PROMOTED TO PRODUCTION
   ============================================================ */

export default function ReelNoor({
  reelTag,
  summary,
  compact: _compact = false,
}: {
  reelTag: string;
  summary: string[];
  compact?: boolean;
}) {
  const ctx = useIBALSafe();
  const [open, setOpen] = useState(false);

  const ask = () => {
    if (!ctx) return;
    ctx.setNoorSeed(`I just watched a short on ${reelTag} — expand on this slowly, with one example I can keep: ${summary.join(" ")}`);
    ctx.setNoorOpen(true);
  };

  return (
    <div className="w-full">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex min-h-[44px] w-full items-center gap-2.5 rounded-[var(--r-md)] px-3.5 py-2.5 text-left transition-colors"
        style={{ background: "rgba(183,169,216,0.07)", boxShadow: "inset 0 0 0 1px rgba(183,169,216,0.16)" }}
      >
        <NoorDot size={9} />
        <span className="mono text-[0.54rem] tracking-[0.16em] text-[var(--aura-violet)]">NOOR&apos;S 15-SECOND SUMMARY</span>
        <motion.span animate={{ rotate: open ? 180 : 0 }} className="ml-auto text-[var(--l-40)]" aria-hidden>⌄</motion.span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: DUR.glide, ease: EASE.glide }}
            className="overflow-hidden"
          >
            <div className="mt-2 flex flex-col gap-2.5 rounded-[var(--r-md)] px-4 py-4" style={{ background: "rgba(183,169,216,0.045)", boxShadow: "inset 0 0 0 1px rgba(183,169,216,0.10)" }}>
              {summary.map((s, i) => (
                <motion.p
                  key={i}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.08 + i * 0.09, duration: DUR.glide, ease: EASE.rise }}
                  className="flex items-start gap-2.5 text-[0.82rem] leading-[1.65] text-[var(--l-80)]"
                >
                  <span className="mono mt-1 shrink-0 text-[0.5rem] text-[var(--aura-ice)]">{`0${i + 1}`}</span>
                  {s}
                </motion.p>
              ))}
              <button
                onClick={ask}
                className="mono mt-1.5 flex min-h-[40px] items-center gap-2 text-[0.54rem] tracking-[0.16em] text-[var(--noor)] transition-opacity hover:opacity-80"
              >
                GO DEEPER WITH NOOR <ArrowUpRight size={11} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
