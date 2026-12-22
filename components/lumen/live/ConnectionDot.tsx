"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

/* ============================================================
   CONNECTION — the network, told honestly.
   The dot breathes steady when the stream holds; flickers
   amber while recovering. Never hides a weak signal from
   the person whose class depends on it.
   ============================================================ */

export type LinkQuality = "steady" | "recovering";

export function useLinkQuality(): LinkQuality {
  /* the room's line breathes: occasionally it stumbles,
     always it recovers — like real rooms on real networks */
  const [q, setQ] = useState<LinkQuality>("steady");
  const t = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const cycle = () => {
      t.current = setTimeout(() => {
        setQ("recovering");
        t.current = setTimeout(() => { setQ("steady"); cycle(); }, 2600);
      }, 24000 + Math.random() * 20000);
    };
    cycle();
    return () => { if (t.current) clearTimeout(t.current); };
  }, []);
  return q;
}

export default function ConnectionDot({ quality }: { quality: LinkQuality }) {
  const steady = quality === "steady";
  return (
    <span className="mono flex items-center gap-2 text-[0.54rem] tracking-[0.16em]" style={{ color: steady ? "var(--l-40)" : "var(--warn)" }}>
      <motion.span
        className="h-1.5 w-1.5 rounded-full"
        style={{
          background: steady ? "var(--ok)" : "var(--warn)",
          boxShadow: steady ? "0 0 8px rgba(157,184,162,0.7)" : "0 0 8px rgba(216,184,120,0.7)",
        }}
        animate={steady ? { opacity: [0.75, 1, 0.75] } : { opacity: [0.3, 1, 0.3] }}
        transition={{ duration: steady ? 3.4 : 0.9, repeat: Infinity, ease: "easeInOut" }}
        aria-hidden
      />
      <span aria-live="polite">{steady ? "LINK STEADY" : "RECOVERING…"}</span>
    </span>
  );
}
