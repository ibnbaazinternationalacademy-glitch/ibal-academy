"use client";

import { motion } from "framer-motion";

/* ============================================================
   CONNECTION — the network, told honestly.
   The dot breathes steady when the room's own measurements say
   the line holds; it flickers amber while they say it recovers;
   before any measurement exists it says nothing at all. Never a
   random walk, never a decorative pulse. The law itself lives in
   lib/linkLaw (pure, unit-proven).
   ============================================================ */

import type { LinkQuality } from "@/lib/linkLaw";
export { useLinkQuality, useBrowserLinkQuality, qualityFromRTT, RTT_STEADY_MS, RTT_SILENCE_MS } from "@/lib/linkLaw";
export type { LinkQuality as LinkQualityT } from "@/lib/linkLaw";

export default function ConnectionDot({ quality }: { quality: LinkQuality }) {
  const steady = quality === "steady";
  const unknown = quality === "unsampled";
  return (
    <span className="mono flex items-center gap-2 text-[0.54rem] tracking-[0.16em]" style={{ color: unknown ? "var(--l-20)" : steady ? "var(--l-40)" : "var(--warn)" }}>
      <motion.span
        className="h-1.5 w-1.5 rounded-full"
        style={{
          background: unknown ? "var(--l-20)" : steady ? "var(--ok)" : "var(--warn)",
          boxShadow: unknown ? "none" : steady ? "0 0 8px rgba(157,184,162,0.7)" : "0 0 8px rgba(216,184,120,0.7)",
        }}
        animate={unknown ? { opacity: 0.8 } : steady ? { opacity: [0.75, 1, 0.75] } : { opacity: [0.3, 1, 0.3] }}
        transition={unknown ? { duration: 0 } : { duration: steady ? 3.4 : 0.9, repeat: Infinity, ease: "easeInOut" }}
        aria-hidden
      />
      <span aria-live="polite">{unknown ? "LINK — NOT YET MEASURED" : steady ? "LINK STEADY" : "RECOVERING…"}</span>
    </span>
  );
}
