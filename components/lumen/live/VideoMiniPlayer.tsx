"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { PictureInPicture2, PictureInPicture, X } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { enterPiP, exitPiP, pipMode, pipLabel, isPiPActive, type PiPMode } from "@/lib/pip";

/* ============================================================
   THE STAGE'S POP-OUT — PiP where the engine allows it, the
   app's own floating vessel where it does not.

   One control, two doors: a native/webkit engine pops the real
   stage video out of the page; Android and older engines get
   the mini-player — the same MediaStream bound to a small
   fixed vessel that rides above everything (both may be closed
   with one tap; the stream never leaves the room).
   ============================================================ */

export function useStagePiP(videoRef: React.RefObject<HTMLVideoElement | null>) {
  const [mode] = useState<PiPMode>(() => pipMode());
  const [pipOn, setPipOn] = useState(false);
  const [miniOpen, setMiniOpen] = useState(false);

  /* PiP state follows the engine's truth — enter/leave events on
     the modern door, and a quiet poll for Safari's older one
     (its presentation mode fires no reliable event). The poll
     also catches the stage video mounting late, after a closed
     room's early-return made the first bind miss it. */
  useEffect(() => {
    const on = () => setPipOn(isPiPActive(videoRef.current));
    const el = videoRef.current;
    el?.addEventListener("enterpictureinpicture", on);
    el?.addEventListener("leavepictureinpicture", on);
    el?.addEventListener("webkitpresentationmodechanged", on);
    const iv = setInterval(on, 2000);
    return () => {
      el?.removeEventListener("enterpictureinpicture", on);
      el?.removeEventListener("leavepictureinpicture", on);
      el?.removeEventListener("webkitpresentationmodechanged", on);
      clearInterval(iv);
    };
  }, [videoRef]);

  const toggle = useCallback(async () => {
    const el = videoRef.current;
    if (isPiPActive(el)) {
      await exitPiP(el);
      setPipOn(false);
      return;
    }
    const ok = await enterPiP(el);
    if (ok) { setPipOn(true); return; }
    /* the engine refused or never had the door — the mini-player carries it */
    setMiniOpen(true);
  }, [videoRef]);

  const openMini = useCallback(() => setMiniOpen(true), []);
  const closeMini = useCallback(() => setMiniOpen(false), []);

  return { mode, pipOn, miniOpen, toggle, openMini, closeMini };
}

/* the floating vessel — the stream's second mount, small and
   honest, riding above the chrome until the hand closes it */
export function FloatingMiniVideo({
  stream, muted = false, onClose, label,
}: {
  stream: MediaStream | null;
  muted?: boolean;
  onClose: () => void;
  label: string;
}) {
  const ref = useRef<HTMLVideoElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!stream) { el.srcObject = null; return; }
    if (el.srcObject !== stream) el.srcObject = stream;
    el.muted = muted;
    el.play().catch(() => { /* the tap on the vessel wakes it */ });
  }, [stream, muted]);
  if (!stream) return null;
  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 12, scale: 0.97, transition: { duration: 0.2, ease: EASE.swift } }}
      transition={{ duration: DUR.glide, ease: EASE.rise }}
      className="fixed bottom-[104px] right-3 z-[70] w-[248px] lg:bottom-6 lg:right-6 lg:w-[300px]"
      role="complementary"
      aria-label="Mini player — the stream floats here"
    >
      <div className="relative overflow-hidden rounded-[var(--r-md)] bg-black" style={{ boxShadow: "0 30px 70px -24px rgba(0,0,0,0.95), inset 0 0 0 1px rgba(255,255,255,0.12)" }}>
        <video ref={ref} autoPlay playsInline className="aspect-video w-full object-cover" aria-label={label} />
        <span className="mono absolute bottom-2 left-2 rounded-full px-2.5 py-1 text-[0.44rem] tracking-[0.14em] text-[var(--l-80)]" style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(8px)" }}>
          MINI PLAYER
        </span>
        <button
          onClick={onClose}
          aria-label="Close the mini player"
          className="mono absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full text-[var(--l-60)] transition-colors hover:text-[var(--l-100)]"
          style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(8px)" }}
        >
          <X size={12} />
        </button>
      </div>
    </motion.div>
  );
}

/* the control itself — the same 44px round the stages already hold.
   `asIcon` swaps the glyph per mode: native PiP vs the fallback. */
export function PiPControl({
  videoRef, label = "Pop out the stream", onClick, pipOn,
}: {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  label?: string;
  onClick: () => void;
  pipOn?: boolean;
}) {
  const mode = pipMode();
  const Icon = pipOn || mode !== "none" ? PictureInPicture : PictureInPicture2;
  return (
    <button
      onClick={onClick}
      aria-label={pipLabel(mode) || label}
      aria-pressed={!!pipOn}
      className="flex h-11 w-11 items-center justify-center rounded-full transition-all duration-300 hover:bg-[rgba(255,255,255,0.08)] active:scale-[0.94]"
      style={pipOn ? { background: "rgba(239,230,209,0.1)", color: "var(--noor)", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.3)" } : { color: "var(--l-60)" }}
    >
      <Icon size={16} strokeWidth={1.7} aria-hidden />
    </button>
  );
}
