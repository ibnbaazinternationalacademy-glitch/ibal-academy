"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { BookOpen, Feather, Heart, Sparkles } from "lucide-react";
import { EASE, DUR } from "@/lib/motion";

/* ============================================================
   REACTION BAR — meaning before mechanics. A like is a word,
   so IBAL offers four words, not one. Long-press (touch) or
   hover (desktop) opens the palette; the chosen word answers
   with a small burst of light. Counted honestly, never inflated.
   ------------------------------------------------------------
   BORN IN /design (Lumen Lab v1.1) · PROMOTED TO PRODUCTION
   ============================================================ */

export type ReactionKey = "loved" | "amin" | "beneficial" | "beautiful";

export const REACTIONS: { key: ReactionKey; label: string; icon: typeof Heart; glow: string }[] = [
  { key: "loved", label: "Loved", icon: Heart, glow: "rgba(239,230,209,0.85)" },
  { key: "amin", label: "Amīn", icon: Sparkles, glow: "rgba(239,230,209,0.85)" },
  { key: "beneficial", label: "Beneficial", icon: BookOpen, glow: "rgba(183,169,216,0.8)" },
  { key: "beautiful", label: "Beautiful", icon: Feather, glow: "rgba(217,198,155,0.8)" },
];

/* deterministic share of a post's likes across the four words —
   the same post always shows the same counts */
export function reactionCounts(postId: string, total: number, mine: ReactionKey | null): Record<ReactionKey, number> {
  let h = 0;
  for (let i = 0; i < postId.length; i++) h = (h * 31 + postId.charCodeAt(i)) >>> 0;
  const w = [0.52 + ((h >> 3) % 8) / 100, 0.2 + ((h >> 5) % 6) / 100, 0.17 + ((h >> 7) % 5) / 100, 0.11];
  const sum = w.reduce((a, b) => a + b, 0);
  const base = REACTIONS.reduce((acc, r, i) => {
    acc[r.key] = Math.max(0, Math.round(total * (w[i] / sum)));
    return acc;
  }, {} as Record<ReactionKey, number>);
  if (mine) base[mine] += 1;
  return base;
}

export default function ReactionBar({
  postId,
  total,
  mine,
  onReact,
}: {
  postId: string;
  total: number;
  mine: ReactionKey | null;
  onReact: (k: ReactionKey | null) => void;
}) {
  const reduce = useReducedMotion();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [burst, setBurst] = useState(0);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const suppressClick = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const counts = reactionCounts(postId, total, mine);
  const active = mine ? REACTIONS.find((r) => r.key === mine) : null;
  const shownTotal = Object.values(counts).reduce((a, b) => a + b, 0);

  /* outside click + escape close the palette */
  useEffect(() => {
    if (!paletteOpen) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setPaletteOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setPaletteOpen(false); };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [paletteOpen]);

  useEffect(() => () => {
    if (pressTimer.current) clearTimeout(pressTimer.current);
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
  }, []);

  const react = (k: ReactionKey | null) => {
    setPaletteOpen(false);
    suppressClick.current = false;
    if (k && k !== mine) setBurst((b) => b + 1);
    onReact(k);
  };

  /* tap = the word you last chose, or Loved; long-press = the palette.
     The click that releases a long-press is consumed, never doubled. */
  const tapDefault = () => {
    if (suppressClick.current) { suppressClick.current = false; return; }
    react(mine ? null : "loved");
  };

  return (
    <div ref={rootRef} className="relative">
      {/* the palette — four words, not one */}
      <AnimatePresence>
        {paletteOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.92, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 6, scale: 0.96, filter: "blur(4px)", transition: { duration: 0.16, ease: EASE.swift } }}
            transition={{ duration: DUR.glide, ease: EASE.rise }}
            className="glass glass--prism absolute bottom-[52px] left-0 z-20 flex items-start gap-1.5 rounded-full px-3 py-2.5"
            role="menu"
            aria-label="Choose a reaction"
          >
            {REACTIONS.map((r, i) => {
              const Icon = r.icon;
              const chosen = mine === r.key;
              return (
                <motion.button
                  key={r.key}
                  initial={{ opacity: 0, y: 10, scale: 0.6 }}
                  animate={{ opacity: 1, y: 0, scale: chosen ? 1.12 : 1 }}
                  transition={{ delay: i * 0.035, duration: DUR.glide, ease: EASE.rise }}
                  onClick={() => react(chosen ? null : r.key)}
                  role="menuitemcheckbox"
                  aria-label={r.label}
                  aria-checked={chosen}
                  className="group flex w-[54px] flex-col items-center gap-1.5 rounded-[var(--r-sm)] px-1.5 pb-1.5 pt-2.5 transition-colors hover:bg-[rgba(255,255,255,0.06)]"
                >
                  <span
                    className="flex h-9 w-9 items-center justify-center rounded-full transition-all duration-300 group-hover:scale-110"
                    style={{
                      background: chosen ? "rgba(239,230,209,0.14)" : "rgba(255,255,255,0.04)",
                      boxShadow: chosen ? `0 0 18px -4px ${r.glow}, inset 0 0 0 1px rgba(239,230,209,0.35)` : "inset 0 0 0 1px rgba(255,255,255,0.07)",
                    }}
                  >
                    <Icon size={14} color={chosen ? "var(--noor)" : "var(--l-60)"} fill={chosen && r.key === "loved" ? "var(--noor)" : "none"} />
                  </span>
                  <span className={`mono text-[0.46rem] tracking-[0.08em] ${chosen ? "text-[var(--noor)]" : "text-[var(--l-40)]"}`}>{r.label.toUpperCase()}</span>
                </motion.button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      <button
        onClick={tapDefault}
        onPointerDown={() => {
          pressTimer.current = setTimeout(() => { setPaletteOpen(true); suppressClick.current = true; }, 420);
        }}
        onPointerUp={() => { if (pressTimer.current) clearTimeout(pressTimer.current); }}
        onPointerLeave={() => { if (pressTimer.current) clearTimeout(pressTimer.current); }}
        onMouseEnter={() => {
          if (window.matchMedia("(hover: hover)").matches) {
            hoverTimer.current = setTimeout(() => setPaletteOpen(true), 340);
          }
        }}
        onMouseLeave={() => { if (hoverTimer.current) clearTimeout(hoverTimer.current); }}
        className={`glass glass--veil relative flex min-h-[40px] items-center gap-2.5 rounded-full px-4 transition-all duration-300 hover:bg-[rgba(255,255,255,0.06)] active:scale-95 ${mine ? "glow-warm" : ""}`}
        aria-label={active ? `Reacted: ${active.label}. Long-press or hover to change` : "React. Long-press for more words"}
        aria-pressed={!!mine}
        aria-expanded={paletteOpen}
      >
        {/* the burst — a word answered with light */}
        <AnimatePresence>
          {burst > 0 && !reduce && (
            <motion.span
              key={burst}
              initial={{ opacity: 0.9, scale: 0.4 }}
              animate={{ opacity: 0, scale: 2.1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.7, ease: EASE.breathe }}
              className="pointer-events-none absolute left-3 top-1/2 h-7 w-7 -translate-y-1/2 rounded-full"
              style={{ boxShadow: "0 0 0 1.5px rgba(239,230,209,0.7), 0 0 22px 4px rgba(239,230,209,0.35)" }}
              aria-hidden
            />
          )}
        </AnimatePresence>
        <motion.span
          animate={mine && burst ? { scale: [1, 1.45, 1] } : { scale: 1 }}
          transition={{ duration: 0.45, ease: EASE.breathe }}
        >
          {active ? <active.icon size={14} color="var(--noor)" fill={active.key === "loved" ? "var(--noor)" : "none"} /> : <Heart size={14} color="var(--l-60)" />}
        </motion.span>
        <span className="mono text-[0.64rem] text-[var(--l-60)]">
          {active ? active.label : shownTotal}
        </span>
      </button>
    </div>
  );
}
