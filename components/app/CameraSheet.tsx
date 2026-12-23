"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CameraOff, Circle, RefreshCcw, X } from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { compressImage } from "@/lib/media";

/* ============================================================
   THE CAMERA — a real room for a real photograph.

   getUserMedia opens the lens; the preview is the device's own
   video, the shutter draws one frame to a canvas and hands the
   compressed blob to the caller. Facing the user or the world,
   the flip re-opens the stream. What the browser refuses, the
   sheet says plainly — no borrowed light, no fake preview.
   ============================================================ */

export type CameraResult = {
  blob: Blob;
  w?: number;
  h?: number;
};

type LensState = "idle" | "opening" | "open" | "denied" | "absent";

export default function CameraSheet({
  open,
  onClose,
  onCapture,
  label = "A photograph, taken now",
}: {
  open: boolean;
  onClose: () => void;
  onCapture: (r: CameraResult) => void;
  label?: string;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [lens, setLens] = useState<LensState>("idle");
  const [facing, setFacing] = useState<"user" | "environment">("user");
  const [flipping, setFlipping] = useState(false);
  const [shooting, setShooting] = useState(false);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  /* the lens opens and closes with the sheet */
  useEffect(() => {
    if (!open) {
      stopStream();
      setLens("idle");
      return;
    }
    let cancelled = false;
    setLens("opening");
    const openLens = async () => {
      const secure = typeof window !== "undefined" && (window.isSecureContext ?? true);
      if (!secure || !navigator.mediaDevices?.getUserMedia) {
        if (!cancelled) setLens("absent");
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: facing, width: { ideal: 1440 }, height: { ideal: 1440 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => { /* autoplay intent — muted video */ });
        }
        setLens("open");
      } catch {
        if (!cancelled) setLens("denied");
      }
    };
    void openLens();
    return () => { cancelled = true; };
  }, [open, facing, stopStream]);

  /* the sheet leaving also closes the lens */
  useEffect(() => () => stopStream(), [stopStream]);

  const flip = () => {
    if (flipping) return;
    setFlipping(true);
    stopStream();
    setFacing((f) => (f === "user" ? "environment" : "user"));
    /* the effect reopens the stream with the new facing */
    setTimeout(() => setFlipping(false), 600);
  };

  const shoot = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || shooting) return;
    setShooting(true);
    try {
      const canvas = document.createElement("canvas");
      const side = Math.min(video.videoWidth, video.videoHeight);
      canvas.width = Math.min(1024, side);
      canvas.height = Math.min(1024, side);
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        setShooting(false);
        return;
      }
      /* a square frame, centered — the avatar's own shape */
      const sx = (video.videoWidth - side) / 2;
      const sy = (video.videoHeight - side) / 2;
      /* mirror the front lens — the way the hand expects the frame */
      if (facing === "user") {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(video, sx, sy, side, side, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
      if (!blob) {
        setShooting(false);
        return;
      }
      const compressed = await compressImage(new File([blob], "capture.jpg", { type: "image/jpeg" }), 1024, 0.86);
      onCapture({ blob: compressed.blob, w: compressed.w, h: compressed.h });
    } finally {
      setShooting(false);
    }
  };

  const STATE_LINES: Record<Exclude<LensState, "idle" | "open">, { kicker: string; body: string }> = {
    opening: { kicker: "OPENING THE LENS", body: "The browser is asking for the camera — grant it, and the room appears." },
    denied: { kicker: "THE LENS STAYED CLOSED", body: "The camera was declined or is in use elsewhere. Your photo may come from the gallery instead; the browser keeps the choice yours." },
    absent: { kicker: "NO CAMERA HERE", body: "This device or context offers no lens — an insecure page or a camera-less machine. The gallery path still stands." },
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: EASE.rise }}
          className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label={label}
        >
          <motion.button
            aria-label="Close the camera"
            onClick={() => { stopStream(); onClose(); }}
            className="absolute inset-0"
            style={{ background: "rgba(2,2,3,0.72)", backdropFilter: "blur(14px)" }}
          />
          <motion.div
            initial={{ y: 60, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ duration: DUR.glide, ease: EASE.rise }}
            className="glass glass--prism relative z-10 flex w-full max-w-[560px] flex-col gap-4 rounded-t-[var(--r-xl)] p-5 sm:rounded-[var(--r-xl)]"
          >
            <div className="flex items-center justify-between">
              <p className="text-[0.92rem] font-medium text-[var(--l-100)]">{label}</p>
              <button
                onClick={() => { stopStream(); onClose(); }}
                className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-[rgba(255,255,255,0.07)]"
                aria-label="Close"
              >
                <X size={15} color="var(--l-60)" />
              </button>
            </div>

            {/* the lens itself */}
            <div className="relative aspect-square w-full overflow-hidden rounded-[var(--r-lg)] bg-[var(--s-void)]" style={{ boxShadow: "inset 0 0 0 1px var(--l-10)" }}>
              <video
                ref={videoRef}
                playsInline
                muted
                className={`h-full w-full object-cover ${lens === "open" ? "" : "hidden"} ${facing === "user" ? "scale-x-[-1]" : ""}`}
                aria-label="Camera preview"
              />
              {lens !== "open" && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-8 text-center">
                  <span className="flex h-14 w-14 items-center justify-center rounded-full" style={{ background: "rgba(239,230,209,0.08)", boxShadow: "0 0 0 1px var(--l-10)" }}>
                    <CameraOff size={20} color="var(--l-40)" strokeWidth={1.5} />
                  </span>
                  <p className="mono text-[0.56rem] tracking-[0.18em] text-[var(--l-40)]">{STATE_LINES[lens === "idle" ? "opening" : lens].kicker}</p>
                  <p className="max-w-[38ch] text-[0.85rem] leading-[1.7] text-[var(--l-60)]">{STATE_LINES[lens === "idle" ? "opening" : lens].body}</p>
                </div>
              )}
            </div>

            {/* the controls — one shutter, one flip */}
            <div className="flex items-center justify-center gap-8 pb-1">
              <button
                onClick={flip}
                disabled={lens !== "open" || flipping}
                className="mono flex min-h-[44px] items-center gap-2.5 rounded-full px-5 text-[0.56rem] tracking-[0.16em] text-[var(--l-60)] transition-all duration-300 hover:text-[var(--l-100)] disabled:opacity-40"
                style={{ boxShadow: "inset 0 0 0 1px var(--l-10)" }}
                aria-label="Switch camera — front or back"
              >
                <RefreshCcw size={13} className={flipping ? "animate-spin" : ""} /> FLIP LENS
              </button>
              <button
                onClick={() => void shoot()}
                disabled={lens !== "open" || shooting}
                className="relative flex h-[68px] w-[68px] items-center justify-center rounded-full transition-transform duration-300 hover:scale-105 active:scale-[0.97] disabled:opacity-40"
                style={{ background: "var(--l-100)", boxShadow: "0 0 40px -8px rgba(239,230,209,0.5)" }}
                aria-label="Take the photograph"
              >
                <span className="flex h-[52px] w-[52px] items-center justify-center rounded-full" style={{ background: shooting ? "var(--live)" : "var(--s-void)" }}>
                  {shooting
                    ? <motion.span className="h-3 w-3 rounded-full" style={{ background: "var(--live)" }} animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 0.6, repeat: Infinity }} />
                    : <Circle size={20} color="#fff" fill="#fff" />}
                </span>
              </button>
              <span className="w-[104px]" aria-hidden />
            </div>
            <p className="mono pb-1 text-center text-[0.52rem] tracking-[0.16em] text-[var(--l-20)]">
              THE FRAME IS SQUARE · KEPT ON THIS DEVICE UNTIL YOU SEND IT
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
