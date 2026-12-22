"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import type { ReactionKey } from "@/components/lumen/ReactionBar";
import { REACTIONS } from "@/components/lumen/ReactionBar";
import FloatingReactions from "./FloatingReactions";

/* ============================================================
   LIVE REACTIONS — the stage speaks back.
   A compact react button; choosing a word sends a small glass
   chip rising through the stage. The palette reuses the four
   IBAL words — one language everywhere.
   ------------------------------------------------------------
   BORN IN /design (Live Laboratory) · PROMOTED TO PRODUCTION
   ============================================================ */

/* the word button — palette opens away from the edge its button
   lives on; the parent mounts the particle layer over the stage
   and receives `onReact` */
export function LiveReactButton({
  onReact,
  size = "md",
  direction = "up",
}: {
  onReact?: (k: ReactionKey) => void;
  size?: "md" | "sm";
  /* the palette opens away from the screen edge the button lives on */
  direction?: "up" | "down";
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  /* outside click / escape closes the palette */
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const fire = (k: ReactionKey) => {
    setOpen(false);
    onReact?.(k);
  };

  const btn = size === "sm" ? "h-9 min-w-[40px]" : "h-11 min-w-[46px]";

  return (
    <div ref={rootRef} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="React to the gathering"
        aria-expanded={open}
        className={`glass glass--veil flex ${btn} items-center justify-center gap-2 rounded-full px-3 transition-all duration-300 hover:bg-[rgba(255,255,255,0.08)] active:scale-95 ${open ? "glow-warm" : ""}`}
      >
        <motion.span animate={open ? { scale: 1.18 } : { scale: 1 }} transition={{ duration: DUR.swift, ease: EASE.swift }}>
          <Sparkles size={14} color={open ? "var(--noor)" : "var(--l-60)"} />
        </motion.span>
        <span className="mono text-[0.56rem] tracking-[0.16em] text-[var(--l-40)]">AMĪN</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={direction === "up" ? { opacity: 0, y: 8, scale: 0.94, filter: "blur(6px)" } : { opacity: 0, y: -8, scale: 0.94, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            exit={direction === "up" ? { opacity: 0, y: 6, scale: 0.96, filter: "blur(4px)", transition: { duration: 0.16, ease: EASE.swift } } : { opacity: 0, y: -6, scale: 0.96, filter: "blur(4px)", transition: { duration: 0.16, ease: EASE.swift } }}
            transition={{ duration: DUR.glide, ease: EASE.rise }}
            className={`glass glass--prism absolute right-0 z-30 flex items-start gap-1.5 rounded-full px-3 py-2.5 ${direction === "up" ? "bottom-[calc(100%+10px)]" : "top-[calc(100%+10px)]"}`}
            role="menu"
            aria-label="Choose a word for the gathering"
          >
            {REACTIONS.map((r, i) => {
              const Icon = r.icon;
              return (
                <motion.button
                  key={r.key}
                  initial={{ opacity: 0, y: 10, scale: 0.6 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ delay: i * 0.035, duration: DUR.glide, ease: EASE.rise }}
                  onClick={() => fire(r.key)}
                  role="menuitem"
                  aria-label={r.label}
                  className="group flex w-[54px] flex-col items-center gap-1.5 rounded-[var(--r-sm)] px-1.5 pb-1.5 pt-2.5 transition-colors hover:bg-[rgba(255,255,255,0.06)]"
                >
                  <span
                    className="flex h-9 w-9 items-center justify-center rounded-full transition-all duration-300 group-hover:scale-110"
                    style={{ background: "rgba(255,255,255,0.05)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.08)" }}
                  >
                    <Icon size={14} color="var(--noor)" />
                  </span>
                  <span className="mono text-[0.46rem] tracking-[0.08em] text-[var(--l-40)]">{r.label.toUpperCase()}</span>
                </motion.button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* the particle layer — mount once over the stage */
export function ReactionLayer({ pulse }: { pulse: { id: number; k: ReactionKey } | null }) {
  return <FloatingReactions pulse={pulse} />;
}
