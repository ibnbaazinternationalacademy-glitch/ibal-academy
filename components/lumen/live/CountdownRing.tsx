"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { EASE } from "@/lib/motion";

/* ============================================================
   COUNTDOWN RING — the waiting room's heart.
   A ring of light empties toward the moment the door opens.
   When it closes, the ring completes and glows: the door.
   Transform + stroke-dashoffset only; nothing reflows.
   ============================================================ */

export default function CountdownRing({
  remaining,
  total,
  label,
  sub,
}: {
  remaining: number;
  total: number;
  label: string;
  sub?: string;
}) {
  const R = 104;
  const C = 2 * Math.PI * R;
  const frac = Math.max(0, Math.min(1, remaining / total));
  const glow = frac <= 0.12 || remaining === 0;

  /* the ring is seeded once — its imperfection is its identity.
     coordinates are rounded: trig floats must match on server and client,
     or hydration cries about a ten-trillionth of a pixel */
  const seed = useMemo(() => Array.from({ length: 36 }, (_, i) => {
    const a = (i / 36) * Math.PI * 2;
    const on = ((i * 2654435761) >>> 8) % 10 > 2;
    return { x: Math.round((116 + Math.cos(a) * R) * 100) / 100, y: Math.round((116 + Math.sin(a) * R) * 100) / 100, on };
  }), []);

  return (
    <div className="relative mx-auto h-[232px] w-[232px]">
      {/* aura — warms as the door nears */}
      <motion.div
        aria-hidden
        className="absolute inset-[-30%] rounded-full"
        style={{ filter: "blur(46px)", background: "radial-gradient(circle, rgba(239,230,209,0.16), rgba(226,138,118,0.05) 46%, transparent 72%)" }}
        animate={{ opacity: glow ? 1 : 0.35 + (1 - frac) * 0.5, scale: glow ? 1.12 : 1 }}
        transition={{ duration: 1.2, ease: EASE.breathe }}
      />

      <svg viewBox="0 0 232 232" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden>
        {/* the track — barely there */}
        <circle cx="116" cy="116" r={R} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="2" />
        {/* the light — emptying toward the door */}
        <motion.circle
          cx="116" cy="116" r={R}
          fill="none"
          stroke={glow ? "rgba(239,230,209,0.95)" : "rgba(239,230,209,0.75)"}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray={C}
          initial={{ strokeDashoffset: C }}
          animate={{ strokeDashoffset: C * (1 - frac) }}
          transition={{ duration: 0.9, ease: EASE.glide }}
          style={{ filter: "drop-shadow(0 0 10px rgba(239,230,209,0.5))" }}
        />
        {/* a field of quiet marks — moments already passed hold less light */}
        {seed.map((m, i) => {
          const passed = i / 36 >= 1 - frac;
          return (
            <circle
              key={i}
              cx={m.x}
              cy={m.y}
              r={m.on ? 1.4 : 0.9}
              fill={m.on && passed ? "rgba(239,230,209,0.75)" : "rgba(255,255,255,0.13)"}
              opacity={m.on && passed ? 1 : 0.5}
            />
          );
        })}
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          key={remaining}
          initial={{ opacity: 0, y: 6, filter: "blur(4px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.32, ease: EASE.rise }}
          className="serif text-[3.6rem] leading-none text-[var(--l-100)]"
          style={glow ? { textShadow: "0 0 30px rgba(239,230,209,0.45)" } : undefined}
        >
          {label}
        </motion.span>
        {sub && <span className="mono mt-2.5 text-[0.56rem] tracking-[0.24em] text-[var(--l-40)]">{sub}</span>}
      </div>
    </div>
  );
}
