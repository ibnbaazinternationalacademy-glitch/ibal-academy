"use client";

import { useEffect, useRef, useState } from "react";
import { BookOpen, Feather, Heart, Sparkles } from "lucide-react";
import type { ReactionKey } from "@/components/lumen/ReactionBar";

/* ============================================================
   FLOATING REACTIONS — the room speaks in light.
   When someone reacts, a small glass word rises through the
   stage, drifts, and fades. GPU-only: transform and opacity.
   Capped at ten concurrent particles so mid-range phones
   never feel it.
   ============================================================ */

const WORDS: Record<ReactionKey, { label: string; Icon: typeof Heart; tint: string }> = {
  loved: { label: "Loved", Icon: Heart, tint: "rgba(239,230,209,0.9)" },
  amin: { label: "Amīn", Icon: Sparkles, tint: "rgba(239,230,209,0.9)" },
  beneficial: { label: "Beneficial", Icon: BookOpen, tint: "rgba(183,169,216,0.85)" },
  beautiful: { label: "Beautiful", Icon: Feather, tint: "rgba(217,198,155,0.85)" },
};

type Particle = { id: number; k: ReactionKey; drift: number; dur: number; scale: number };

export default function FloatingReactions({
  pulse,
}: {
  /* each new pulse {id, k} launches one particle */
  pulse: { id: number; k: ReactionKey } | null;
}) {
  const [parts, setParts] = useState<Particle[]>([]);
  const nextId = useRef(0);

  useEffect(() => {
    if (!pulse) return;
    const id = ++nextId.current;
    const drift = (Math.random() - 0.5) * 46;
    const dur = 2.6 + Math.random() * 1.4;
    const scale = 0.85 + Math.random() * 0.4;
    setParts((p) => [...p.slice(-9), { id, k: pulse.k, drift, dur, scale }]);
    const t = setTimeout(() => setParts((p) => p.filter((x) => x.id !== id)), (dur + 0.4) * 1000);
    return () => clearTimeout(t);
  }, [pulse]);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {parts.map((p) => {
        const w = WORDS[p.k];
        return (
          <span
            key={p.id}
            className="absolute bottom-4 flex items-center gap-1.5 rounded-full px-3 py-1.5"
            style={{
              left: `calc(72% + ${(p.id % 4) * 6 - 9}px)`,
              background: "rgba(10,10,14,0.55)",
              backdropFilter: "blur(8px)",
              WebkitBackdropFilter: "blur(8px)",
              boxShadow: `inset 0 0 0 1px rgba(255,255,255,0.14), 0 4px 18px -6px rgba(0,0,0,0.6)`,
              animation: `live-rise ${p.dur}s cubic-bezier(0.3,0,0.7,1) forwards`,
              ["--drift" as string]: `${p.drift}px`,
              transform: `scale(${p.scale})`,
            }}
          >
            <w.Icon size={11} color={w.tint} />
            <span className="mono text-[0.52rem] tracking-[0.14em]" style={{ color: w.tint }}>
              {w.label.toUpperCase()}
            </span>
          </span>
        );
      })}
    </div>
  );
}
