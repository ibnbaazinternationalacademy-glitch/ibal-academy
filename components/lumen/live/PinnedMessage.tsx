"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Pin, X } from "lucide-react";
import { EASE, DUR } from "@/lib/motion";

/* ============================================================
   PINNED MESSAGE — one sentence above the noise.
   The teacher (or Noor) pins; the room keeps its anchor.
   Dismissible for you, anchored for everyone.
   ============================================================ */

export default function PinnedMessage({
  by,
  text,
  tone = "noor",
}: {
  by: string;
  text: string;
  tone?: "noor" | "live";
}) {
  const [dismissed, setDismissed] = useState(false);
  const accent = tone === "live" ? "var(--live)" : "var(--noor)";

  return (
    <AnimatePresence>
      {!dismissed && (
        <motion.div
          initial={{ opacity: 0, y: -12, filter: "blur(8px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: -10, height: 0, transition: { duration: 0.24, ease: EASE.swift } }}
          transition={{ duration: DUR.glide, ease: EASE.rise }}
          className="glass glass--veil grain flex items-center gap-3.5 overflow-hidden rounded-[var(--r-md)] px-4.5 py-3.5"
          role="status"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full" style={{ background: "rgba(239,230,209,0.09)", boxShadow: `inset 0 0 0 1px ${tone === "live" ? "rgba(226,138,118,0.35)" : "rgba(239,230,209,0.28)"}` }}>
            <Pin size={12} color={accent} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="mono text-[0.5rem] tracking-[0.18em]" style={{ color: accent }}>PINNED · {by.toUpperCase()}</p>
            <p className="mt-1 truncate text-[0.82rem] text-[var(--l-80)]">{text}</p>
          </div>
          <button
            onClick={() => setDismissed(true)}
            aria-label="Dismiss pinned message"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--l-40)] transition-colors hover:bg-[rgba(255,255,255,0.06)] hover:text-[var(--l-100)]"
          >
            <X size={13} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
