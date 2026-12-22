"use client";

import { motion } from "framer-motion";
import {
  BarChart3, Hand, LogOut, Mic, MicOff, Presentation, Shield, Video, VideoOff,
} from "lucide-react";
import { EASE, DUR } from "@/lib/motion";

/* ============================================================
   LIVE DOCK — one hand, every control.
   The dock is a single glass pill: mic, camera, hand, share,
   poll and leave. Forty-four points of touch or more, active
   states glow, and the leave button is always at arm's end —
   calm, never accidental.
   ============================================================ */

export type DockProps = {
  mic: boolean;
  cam: boolean;
  hand: boolean;
  share?: boolean;
  pollOpen?: boolean;
  hostOpen?: boolean;
  onHost?: () => void;
  onMic: () => void;
  onCam: () => void;
  onHand: () => void;
  onShare?: () => void;
  onPoll?: () => void;
  onLeave: () => void;
  fixed?: boolean;
};

function DockBtn({
  label, on, onClick, children, warn = false,
}: {
  label: string; on?: boolean; onClick: () => void; children: React.ReactNode; warn?: boolean;
}) {
  const active = !!on;
  return (
    <button
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      title={label}
      className={`glass glass--veil relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-all duration-300 hover:bg-[rgba(255,255,255,0.07)] active:scale-[0.92] ${active && !warn ? "glow-warm" : ""}`}
      style={active && warn ? { boxShadow: "0 0 0 1px rgba(216,184,120,0.4), 0 0 22px -6px rgba(216,184,120,0.3)" } : undefined}
    >
      {active && warn && (
        <motion.span
          aria-hidden
          className="absolute inset-0 rounded-full"
          style={{ boxShadow: "0 0 0 1px rgba(216,184,120,0.45)" }}
          animate={{ opacity: [0.55, 1, 0.55] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
        />
      )}
      {children}
    </button>
  );
}

export default function LiveDock({
  mic, cam, hand, share, pollOpen, hostOpen, onHost, onMic, onCam, onHand, onShare, onPoll, onLeave, fixed = false,
}: DockProps) {
  return (
    <div
      className={[
        "z-40 flex items-center gap-1.5 px-2.5 py-2 pb-safe",
        fixed
          ? "glass glass--prism fixed inset-x-2.5 bottom-2.5 rounded-[26px] shadow-[0_18px_60px_-18px_rgba(0,0,0,0.9)] lg:!static lg:!inset-auto lg:!gap-2 lg:!px-3 lg:!py-2.5 lg:!rounded-full lg:bg-transparent lg:backdrop-blur-none"
          : "glass glass--prism w-fit rounded-full",
      ].join(" ")}
      role="toolbar"
      aria-label="Room controls"
    >
      <DockBtn label={mic ? "Mute microphone" : "Unmute microphone"} on={mic} onClick={onMic}>
        {mic ? <Mic size={16} color="var(--noor)" /> : <MicOff size={16} color="var(--l-40)" />}
      </DockBtn>
      <DockBtn label={cam ? "Turn camera off" : "Turn camera on"} on={cam} onClick={onCam}>
        {cam ? <Video size={16} color="var(--noor)" /> : <VideoOff size={16} color="var(--l-40)" />}
      </DockBtn>
      <DockBtn label={hand ? "Lower your hand" : "Raise your hand"} on={hand} warn onClick={onHand}>
        <Hand size={16} color={hand ? "var(--warn)" : "var(--l-60)"} />
      </DockBtn>
      {onShare && (
        <DockBtn label={share ? "Stop sharing" : "Share your screen"} on={share} onClick={onShare}>
          <Presentation size={16} color={share ? "var(--noor)" : "var(--l-60)"} />
        </DockBtn>
      )}
      {onPoll && (
        <DockBtn label={pollOpen ? "Close the poll" : "Open the poll"} on={pollOpen} onClick={onPoll}>
          <BarChart3 size={16} color={pollOpen ? "var(--noor)" : "var(--l-60)"} />
        </DockBtn>
      )}
      {onHost && (
        <DockBtn label="Open the host's drawer" on={hostOpen} onClick={onHost}>
          <Shield size={16} color={hostOpen ? "var(--noor)" : "var(--l-60)"} />
        </DockBtn>
      )}
      <button
        onClick={onLeave}
        className="ml-0.5 flex h-11 shrink-0 items-center gap-1.5 rounded-full border border-[rgba(226,138,118,0.4)] px-3 transition-all duration-300 hover:bg-[rgba(226,138,118,0.1)] active:scale-[0.97]"
        aria-label="Leave the room"
      >
        <LogOut size={14} color="var(--live)" />
        <span className="mono text-[0.56rem] tracking-[0.16em] text-[var(--live)]">LEAVE</span>
      </button>
    </div>
  );
}
