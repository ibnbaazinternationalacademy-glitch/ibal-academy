"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Heart, MessageCircle } from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBALSafe } from "@/lib/store";
import { REACTIONS } from "@/components/lumen/ReactionBar";

/* ============================================================
   REEL WORDS — the vertical action rail, speaking in words.
   Tap = your word again (or Loved); long-press/hover opens
   the four-word palette. Comments sit beneath. One rail,
   IBAL's language, never inflated counts.
   ------------------------------------------------------------
   BORN IN /design (Shorts Laboratory) · PROMOTED TO PRODUCTION
   ============================================================ */

export default function ReelWords({
  reelId,
  baseLikes,
  comments,
  onComments,
}: {
  reelId: string;
  baseLikes: number;
  comments: number;
  onComments: () => void;
}) {
  const ctx = useIBALSafe();
  /* Lab mode — local echoes when the store is absent */
  const [demo, setDemo] = useState<string | null>(null);
  const mine = (ctx ? ctx.reactions[reelId] : demo) ?? null;
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  useEffect(() => () => {
    if (pressTimer.current) clearTimeout(pressTimer.current);
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
  }, []);

  const choose = (k: (typeof REACTIONS)[number]["key"] | null) => {
    setOpen(false);
    if (ctx) { ctx.setReaction(reelId, k); if (k) ctx.toast(`${REACTIONS.find((r) => r.key === k)?.label} — said with light`, "noor"); }
    else setDemo(k);
  };

  const active = mine ? REACTIONS.find((r) => r.key === mine) : null;
  const shownTotal = baseLikes - (mine ? 1 : 0);

  return (
    <div ref={rootRef} className="relative flex flex-col items-center">
      {/* the palette — four words, opened upward */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.94, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 6, scale: 0.96, filter: "blur(4px)", transition: { duration: 0.16, ease: EASE.swift } }}
            transition={{ duration: DUR.glide, ease: EASE.rise }}
            className="glass glass--prism absolute bottom-[64px] right-0 z-30 flex flex-col items-center gap-1 rounded-[var(--r-md)] px-2 py-2"
            role="menu"
            aria-label="Choose your word"
          >
            {REACTIONS.map((r, i) => {
              const Icon = r.icon;
              const chosen = mine === r.key;
              return (
                <motion.button
                  key={r.key}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.03, duration: DUR.glide, ease: EASE.rise }}
                  onClick={() => choose(chosen ? null : r.key)}
                  role="menuitem"
                  aria-label={r.label}
                  className="group flex w-[76px] items-center gap-2 rounded-[var(--r-sm)] px-2 py-1.5 transition-colors hover:bg-[rgba(255,255,255,0.06)]"
                >
                  <Icon size={13} color={chosen ? "var(--noor)" : "var(--l-60)"} />
                  <span className={`mono text-[0.5rem] tracking-[0.08em] ${chosen ? "text-[var(--noor)]" : "text-[var(--l-40)]"}`}>{r.label.toUpperCase()}</span>
                </motion.button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* the word button */}
      <button
        onClick={() => choose(mine ? null : "loved")}
        onPointerDown={() => {
          pressTimer.current = setTimeout(() => setOpen(true), 420);
        }}
        onPointerUp={() => { if (pressTimer.current) clearTimeout(pressTimer.current); }}
        onPointerLeave={() => { if (pressTimer.current) clearTimeout(pressTimer.current); }}
        onMouseEnter={() => {
          if (window.matchMedia("(hover: hover)").matches) hoverTimer.current = setTimeout(() => setOpen(true), 340);
        }}
        onMouseLeave={() => { if (hoverTimer.current) clearTimeout(hoverTimer.current); }}
        className="flex min-h-[54px] flex-col items-center gap-1.5 transition-transform active:scale-95"
        aria-label={active ? `You said ${active.label}. Long-press for more words` : "Say a word. Long-press for the palette"}
        aria-pressed={!!mine}
        aria-expanded={open}
      >
        <motion.span
          animate={mine ? { scale: [1, 1.22, 1] } : {}}
          transition={{ duration: 0.45, ease: EASE.breathe }}
          className={`glass glass--veil flex h-11 w-11 items-center justify-center rounded-full ${mine ? "glow-warm" : ""}`}
        >
          {active ? (
            <active.icon size={16} color="var(--noor)" fill={active.key === "loved" ? "var(--noor)" : "none"} />
          ) : (
            <Heart size={16} color="var(--l-80)" />
          )}
        </motion.span>
        <span className="mono text-[0.52rem] tracking-[0.1em] text-[var(--l-40)]">
          {active ? active.label.toUpperCase() : shownTotal.toLocaleString()}
        </span>
      </button>

      {/* comments */}
      <button onClick={onComments} className="mt-3 flex min-h-[54px] flex-col items-center gap-1.5 transition-transform active:scale-95" aria-label="Replies to this short">
        <span className="glass glass--veil flex h-11 w-11 items-center justify-center rounded-full">
          <MessageCircle size={16} color="var(--l-80)" />
        </span>
        <span className="mono text-[0.52rem] tracking-[0.1em] text-[var(--l-40)]">{comments}</span>
      </button>
    </div>
  );
}
