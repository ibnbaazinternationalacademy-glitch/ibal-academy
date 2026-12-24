"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Maximize2, Minimize2 } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";

/* ============================================================
   THE IMMERSIVE PRIMITIVES — born in /design for the
   Immersive Video System experiment (Lumen Lab v1.2).

   Three shared materials, used by every immersive prototype:

   useImmersiveChrome — the surface breathes with attention.
     When nobody touches it, the interface sinks into the
     dark; one touch and it returns, instantly. Content
     is always the hero.

   DeviceFrame — a phone the laboratory can hold. It scales
     to the room, and "Enter full light" lifts the prototype
     to the whole viewport, so landscape, tablet and desktop
     can all be felt, not guessed.

   StageScene — the generative stage. Every prototype's
     "video" is a Lumen scene: spectral rooms, held light,
     grain. No images, GPU-cheap, unmistakably ours.
   ============================================================ */

const IDLE_MS = 3200;

export function useImmersiveChrome(idleMs = IDLE_MS) {
  const reduce = useReducedMotion();
  const [visible, setVisible] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastMove = useRef(0);

  const arm = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setVisible(false), idleMs);
  }, [idleMs]);

  /* poke — any attention brings the light back */
  const poke = useCallback(() => {
    setVisible(true);
    arm();
  }, [arm]);

  useEffect(() => {
    if (reduce) { setVisible(true); return; }
    arm();
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [arm, reduce]);

  useEffect(() => {
    const onMove = (_e: PointerEvent) => {
      const now = Date.now();
      if (now - lastMove.current < 400) return;
      lastMove.current = now;
      setVisible(true);
      arm();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return;
      setVisible(true);
      arm();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("keydown", onKey);
    };
  }, [arm]);

  return { visible, poke, hide: () => setVisible(false) };
}

/* the one style every piece of chrome obeys */
export const chromeMotion = (visible: boolean, y = 0) => ({
  animate: visible
    ? { opacity: 1, y, filter: "blur(0px)", pointerEvents: "auto" as const }
    : { opacity: 0, filter: "blur(4px)", pointerEvents: "none" as const },
  transition: { duration: visible ? DUR.glide : DUR.swift, ease: visible ? EASE.rise : EASE.swift },
});

/* ---- the phone the laboratory holds ------------------------ */

export function DeviceFrame({
  label,
  children,
  hint,
}: {
  label: string;
  children: (expanded: boolean) => React.ReactNode;
  hint?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const [mounted, setMounted] = useState(false);
  const reduce = useReducedMotion();

  /* portals live in the browser only */
  useEffect(() => setMounted(true), []);

  /* escape returns from full light */
  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setExpanded(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expanded]);

  const body = (expanded: boolean) => (
    <div className={`relative overflow-hidden ${expanded ? "h-full w-full" : "h-full w-full rounded-[34px]"}`}>
      {children(expanded)}
    </div>
  );

  return (
    <>
      {/* the frame, at rest inside the lab */}
      <div className="relative mx-auto w-full max-w-[390px]">
        <div
          className="relative mx-auto overflow-hidden rounded-[38px]"
          style={{
            aspectRatio: "9 / 18.6",
            maxHeight: "min(720px, calc(100vh - 320px))",
            boxShadow:
              "0 0 0 1px rgba(255,255,255,0.09), 0 0 0 8px rgba(255,255,255,0.035), 0 44px 90px -40px rgba(0,0,0,0.9), 0 0 90px -30px rgba(239,230,209,0.14)",
            background: "var(--s-void)",
          }}
        >
          {body(false)}
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 px-1">
          <p className="mono text-[0.54rem] tracking-[0.18em] text-[var(--l-20)]">{label}</p>
          <button
            onClick={() => setExpanded(true)}
            className="mono flex min-h-[40px] items-center gap-2 rounded-full px-4 text-[0.56rem] tracking-[0.16em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]"
            style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
            aria-label={`Enter full light — ${label} fullscreen`}
          >
            <Maximize2 size={12} /> FULL LIGHT
          </button>
        </div>
        {hint && <p className="mt-1 px-1 text-[0.78rem] leading-[1.7] text-[var(--l-20)]">{hint}</p>}
      </div>

      {/* full light — the whole viewport, the same prototype.
          A portal, because the lab's Reveal wrappers hold inline
          filter/transform — any transformed ancestor quietly steals
          `fixed` for itself. The light must own the viewport. */}
      {mounted && expanded && createPortal(
        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, filter: "blur(10px)" }}
              animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
              exit={{ opacity: 0, scale: 0.98, filter: "blur(8px)", transition: { duration: 0.22, ease: EASE.swift } }}
              transition={{ duration: DUR.cinematic, ease: EASE.rise }}
              className="fixed inset-0 z-[96] bg-[var(--s-void)]"
              role="dialog"
              aria-modal="true"
              aria-label={`${label} — full light`}
            >
              {body(true)}
              <button
                onClick={() => setExpanded(false)}
                className="mono absolute right-4 top-4 z-[30] flex min-h-[44px] items-center gap-2 rounded-full px-4 text-[0.56rem] tracking-[0.16em] text-[var(--l-40)] glass glass--prism transition-colors hover:text-[var(--l-100)]"
                aria-label="Leave full light"
              >
                <Minimize2 size={12} /> LEAVE
              </button>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}

/* ---- the generative stage ----------------------------------- */

export function StageScene({
  seed = 0,
  live = false,
  playing = true,
}: {
  seed?: number;
  live?: boolean;
  playing?: boolean;
}) {
  const reduce = useReducedMotion();
  /* deterministic per-seed variation — every short holds its own light */
  const v = useMemo(() => {
    const h = (seed * 2654435761) % 97;
    return {
      ax: 24 + (h % 22),
      ay: 16 + (h % 14),
      bx: 66 + (h % 18),
      glow: 0.12 + ((h >> 2) % 5) / 90,
    };
  }, [seed]);

  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden>
      <div
        className={`absolute inset-0 ${reduce ? "" : playing ? "anim-breathe" : ""}`}
        style={{
          background: `radial-gradient(58% 66% at ${v.ax}% ${v.ay}%, rgba(239,230,209,${v.glow}), transparent 66%), radial-gradient(46% 56% at ${v.bx}% 84%, rgba(183,169,216,0.10), transparent 70%), linear-gradient(180deg, var(--s-3), var(--s-void))`,
        }}
      />
      <div aria-hidden className="grain pointer-events-none absolute inset-0" />
      {/* the rooms of light — arches, held flame, orbit */}
      <div
        className={`absolute left-[16%] top-[20%] h-[44%] w-[22%] rounded-t-full border border-[rgba(255,255,255,0.08)] ${reduce ? "" : playing ? "anim-drift" : ""}`}
      />
      <div className="absolute left-[23%] top-[34%] h-[30%] w-[10%] rounded-t-full bg-[var(--s-3)]" style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.14)" }} />
      <div className="absolute right-[18%] top-[16%] h-[26%] w-[26%] rounded-full border border-[rgba(255,255,255,0.06)]" />
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.42) 0%, transparent 26%, transparent 62%, rgba(0,0,0,0.62) 100%)" }} />
      {live && (
        <div
          className="absolute left-1/2 top-[38%] h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ background: "radial-gradient(circle, rgba(239,230,209,0.16) 0%, transparent 65%)", filter: "blur(20px)" }}
        />
      )}
    </div>
  );
}

/* ---- the immersive sheet — panels that arrive softly -------- */

export function ImmersiveSheet({
  open,
  onClose,
  label,
  children,
  side = "bottom",
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  children: React.ReactNode;
  side?: "bottom" | "right";
}) {
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const isBottom = side === "bottom";
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.18 } }}
            transition={{ duration: DUR.swift }}
            aria-label="Close"
            onClick={onClose}
            className="absolute inset-0 z-20 cursor-default bg-black/45"
            style={{ backdropFilter: "blur(2px)" }}
          />
          <motion.div
            role="dialog"
            aria-label={label}
            initial={reduce ? { opacity: 0 } : isBottom ? { opacity: 0, y: "46%" } : { opacity: 0, x: "38%" }}
            animate={{ opacity: 1, y: 0, x: 0 }}
            exit={reduce ? { opacity: 0 } : isBottom ? { opacity: 0, y: "36%" } : { opacity: 0, x: "26%" }}
            transition={{ duration: DUR.glide, ease: EASE.rise }}
            className={`glass glass--prism grain absolute z-[25] ${isBottom ? "inset-x-2 bottom-2 max-h-[62%] rounded-[var(--r-lg)]" : "inset-y-2 right-2 w-[82%] max-w-[340px] rounded-[var(--r-lg)]"} overflow-hidden`}
            style={{ boxShadow: "0 30px 70px -30px rgba(0,0,0,0.9), inset 0 0 0 1px rgba(255,255,255,0.08)" }}
          >
            {children}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

/* ---- the playhead — a thin breath of light ------------------- */

export function Playhead({ progress, className = "" }: { progress: number; className?: string }) {
  return (
    <div className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[rgba(255,255,255,0.08)] ${className}`} aria-hidden>
      <div
        className="h-full"
        style={{
          width: `${Math.min(100, Math.max(0, progress))}%`,
          background: "linear-gradient(90deg, rgba(239,230,209,0.35), rgba(239,230,209,0.95))",
          boxShadow: "0 0 10px rgba(239,230,209,0.5)",
        }}
      />
    </div>
  );
}
