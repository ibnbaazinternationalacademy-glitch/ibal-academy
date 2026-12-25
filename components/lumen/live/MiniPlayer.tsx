"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { X } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";

/* ============================================================
   THE MINI-PLAYER — the stream that follows the hand.

   When a browser refuses native Picture-in-Picture (most mobile
   engines do), the room offers its own: a small floating pane
   that carries the same MediaStream, draggable anywhere on the
   screen, closable with one tap. The sound stays with the main
   stage — the pane is the watching, not the listening, and it
   says so.
   ============================================================ */

type Pos = { x: number; y: number };

const START: Pos = { x: 16, y: 116 }; // from the bottom-right corner, above the bar

export default function MiniPlayer({
  open,
  onClose,
  stream,
  label,
}: {
  open: boolean;
  onClose: () => void;
  stream: MediaStream | null;
  label: string;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const paneRef = useRef<HTMLDivElement | null>(null);
  const [pos, setPos] = useState<Pos>(START);
  const drag = useRef<{ dx: number; dy: number } | null>(null);

  /* the pane's own eye — a stream may bind to a second element;
     the pane stays muted, the stage keeps the voice */
  useEffect(() => {
    const el = videoRef.current;
    if (!el || !open) return;
    if (!stream) { el.srcObject = null; return; }
    if (el.srcObject !== stream) el.srcObject = stream;
    el.muted = true;
    const p = el.play();
    if (p) p.catch(() => { /* the pane resumes on the next gesture */ });
  }, [stream, open]);

  useEffect(() => { if (open) setPos(START); }, [open]);

  if (!open) return null;

  const onPointerDown = (e: React.PointerEvent) => {
    const pane = paneRef.current;
    if (!pane) return;
    const rect = pane.getBoundingClientRect();
    drag.current = { dx: e.clientX - rect.left, dy: e.clientY - rect.top };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    const w = paneRef.current?.offsetWidth ?? 160;
    const h = paneRef.current?.offsetHeight ?? 90;
    const maxX = window.innerWidth - w - 8;
    const maxY = window.innerHeight - h - 8;
    setPos({
      x: Math.min(maxX, Math.max(8, e.clientX - drag.current.dx)),
      y: Math.min(maxY, Math.max(8, e.clientY - drag.current.dy)),
    });
  };

  const onPointerUp = () => { drag.current = null; };

  return (
    <motion.div
      ref={paneRef}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
      transition={{ duration: DUR.swift, ease: EASE.rise }}
      className="fixed z-[70] touch-none select-none overflow-hidden rounded-[var(--r-md)]"
      style={{
        right: pos.x,
        bottom: pos.y,
        width: 160,
        height: 90,
        background: "var(--s-void)",
        boxShadow: "0 18px 44px -14px rgba(0,0,0,0.85), inset 0 0 0 1px rgba(255,255,255,0.14)",
        cursor: drag.current ? "grabbing" : "grab",
      }}
      role="region"
      aria-label="Floating mini-player — the stream follows you"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
    >
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="pointer-events-none h-full w-full object-cover"
        aria-label={label}
      />
      <button
        onClick={(e) => { e.stopPropagation(); onClose(); }}
        aria-label="Close the mini-player"
        className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full"
        style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(6px)" }}
      >
        <X size={12} color="var(--l-80)" />
      </button>
      <span className="mono pointer-events-none absolute bottom-1 left-2 text-[0.4rem] tracking-[0.14em] text-[rgba(255,255,255,0.65)]">
        MUTED HERE · SOUND ON STAGE
      </span>
    </motion.div>
  );
}
