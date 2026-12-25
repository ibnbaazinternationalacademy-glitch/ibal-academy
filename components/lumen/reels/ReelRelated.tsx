"use client";

import { motion } from "framer-motion";
import { EASE, DUR } from "@/lib/motion";
import type { MappedReel } from "@/lib/cloud";

/* ============================================================
   RELATED THREADS — no short ends; it hands you onward.
   Three threads of light, chosen from the wall's own truth:
   same teaching first, then the freshest of the rest. A wall
   of one speaks its honest quiet.
   ------------------------------------------------------------
   BORN IN /design (Shorts Laboratory) · PROMOTED TO PRODUCTION
   ============================================================ */

export default function ReelRelated({
  reelId,
  reels,
  onJump,
  compact = false,
}: {
  reelId: string;
  reels: MappedReel[];
  onJump: (id: string) => void;
  compact?: boolean;
}) {
  const current = reels.find((r) => r.id === reelId);
  /* topic kinship — the wall's own law: the same teaching's
     siblings first, then whatever else is playing tonight */
  const kin = current
    ? [
        ...reels.filter((r) => r.id !== reelId && r.category === current.category),
        ...reels.filter((r) => r.id !== reelId && r.category !== current.category),
      ]
    : [];
  const related = kin.slice(0, 3);
  if (!related.length) return null;

  return (
    <div className="w-full">
      <p className="kicker !text-[0.54rem]">THE THREAD CONTINUES</p>
      <div className={`mt-3 flex flex-col gap-2 ${compact ? "" : ""}`}>
        {related.map((r, i) => (
          <motion.button
            key={r.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06, duration: DUR.glide, ease: EASE.rise }}
            onClick={() => onJump(r.id)}
            className="group flex min-h-[56px] items-center gap-3 rounded-[var(--r-sm)] px-3 py-2.5 text-left transition-colors hover:bg-[rgba(255,255,255,0.05)]"
            style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
          >
            <span className="mono shrink-0 rounded-[var(--r-xs)] px-2 py-1 text-[0.5rem] tracking-[0.1em] text-[var(--noor-deep)]" style={{ background: "rgba(239,230,209,0.07)" }}>
              {r.category.toUpperCase()}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[0.8rem] text-[var(--l-80)] group-hover:text-[var(--l-100)]">{r.caption}</span>
              <span className="mono mt-0.5 block text-[0.5rem] tracking-[0.12em] text-[var(--l-40)]">{r.author.toUpperCase()} · {r.viewCount.toLocaleString()} WATCHED</span>
            </span>
          </motion.button>
        ))}
      </div>
    </div>
  );
}
