"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Ban, MicOff, Pin, Radio, Shield, Trash2, Volume2 } from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import type { PublisherStats } from "@/lib/broadcast";
import type { RigState } from "@/lib/broadcast";
import type { BusReport } from "@/lib/liveBus";

/* ============================================================
   THE HOST'S DRAWER — the authority of the room, held softly.

   Three drawers: the moderation queue (live chat with remove,
   mute, block, pin — and the reports the room raised), the
   stream's health (measured numbers, never decorations), and
   the recording desk. Everything here acts on the real bus
   and the real rig — no tool is decoration.
   ============================================================ */

export type HostChatItem = { id: string; who: string; name: string; text: string; mine: boolean };

export default function HostPanel({
  open,
  onClose,
  chat,
  reports,
  slowMode,
  stats,
  rig,
  recording,
  recPaused,
  onRemove,
  onMute,
  onBlock,
  onPin,
  onSlowMode,
  onToggleRecording,
  onToggleRecPause,
  onDismissReport,
  toast,
}: {
  open: boolean;
  onClose: () => void;
  chat: HostChatItem[];
  reports: BusReport[];
  slowMode: boolean;
  stats: PublisherStats;
  rig: RigState;
  recording: boolean;
  recPaused: boolean;
  onRemove: (id: string) => void;
  onMute: (who: string, name: string) => void;
  onBlock: (who: string, name: string) => void;
  onPin: (msg: HostChatItem | null) => void;
  onSlowMode: (v: boolean) => void;
  onToggleRecording: () => void;
  onToggleRecPause: () => void;
  onDismissReport: (r: BusReport) => void;
  toast: (t: string, tone?: "ok" | "noor" | "live") => void;
}) {
  const [tab, setTab] = useState<"mod" | "health" | "rec">("mod");

  /* the drawer answers Escape like every sheet in the house */
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const tabs = [
    { k: "mod" as const, l: "MODERATION", n: reports.length },
    { k: "health" as const, l: "STREAM HEALTH" },
    { k: "rec" as const, l: "RECORDING" },
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ x: 60, opacity: 0, filter: "blur(8px)" }}
          animate={{ x: 0, opacity: 1, filter: "blur(0px)" }}
          exit={{ x: 40, opacity: 0, filter: "blur(6px)", transition: { duration: 0.2 } }}
          transition={{ duration: DUR.glide, ease: EASE.rise }}
          className="absolute inset-x-3 bottom-3 z-40 flex max-h-[62vh] flex-col overflow-hidden rounded-[var(--r-lg)] lg:inset-x-auto lg:bottom-6 lg:left-6 lg:w-[400px]"
          style={{ background: "rgba(2,2,3,0.92)", backdropFilter: "blur(20px)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.07), 0 30px 70px -30px rgba(0,0,0,0.9)" }}
          role="dialog"
          aria-label="Host tools"
        >
          <div className="flex items-center justify-between px-5 pt-4">
            <div className="flex items-center gap-2">
              <Shield size={13} color="var(--noor)" />
              <span className="kicker !text-[0.54rem]">HOST TOOLS</span>
            </div>
            <button onClick={onClose} aria-label="Close host tools" className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--l-40)] transition-colors hover:bg-[rgba(255,255,255,0.06)] hover:text-[var(--l-100)]">
              ✕
            </button>
          </div>

          <div className="mt-3 flex gap-1.5 px-5" role="tablist" aria-label="Host panels">
            {tabs.map((t) => (
              <button
                key={t.k}
                role="tab"
                aria-selected={tab === t.k}
                onClick={() => setTab(t.k)}
                className={`mono flex items-center gap-1.5 rounded-full px-3 py-2 text-[0.52rem] tracking-[0.14em] transition-all ${tab === t.k ? "text-[var(--noor)]" : "text-[var(--l-40)] hover:text-[var(--l-80)]"}`}
                style={tab === t.k ? { background: "rgba(239,230,209,0.08)", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.25)" } : undefined}
              >
                {t.l}{t.n ? ` · ${t.n}` : ""}
              </button>
            ))}
          </div>

          <div className="mt-3 min-h-0 flex-1 overflow-y-auto px-5 pb-5" style={{ scrollbarWidth: "none" }}>
            {tab === "mod" && (
              <div className="flex flex-col gap-4">
                {reports.length > 0 && (
                  <div className="flex flex-col gap-2">
                    <span className="mono text-[0.5rem] tracking-[0.16em] text-[var(--live)]">REPORT QUEUE · {reports.length}</span>
                    {reports.map((r) => (
                      <div key={`${r.from}-${r.at}`} className="rounded-[var(--r-sm)] px-3.5 py-3" style={{ boxShadow: "inset 0 0 0 1px rgba(226,138,118,0.3)" }}>
                        <p className="mono text-[0.5rem] tracking-[0.14em] text-[var(--l-40)]">{r.name.toUpperCase()} · {r.kind.toUpperCase()} · {new Date(r.at).toLocaleTimeString("en", { hour12: false })}</p>
                        <p className="mt-1.5 text-[0.82rem] leading-[1.5] text-[var(--l-80)]">{r.text}</p>
                        <div className="mt-2 flex gap-2">
                          <button onClick={() => { onMute(r.from, r.name); onDismissReport(r); }} className="mono flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[0.5rem] tracking-[0.12em] text-[var(--warn)]" style={{ boxShadow: "inset 0 0 0 1px rgba(216,184,120,0.35)" }}>
                            <MicOff size={10} /> MUTE 10 MIN
                          </button>
                          <button onClick={() => { onBlock(r.from, r.name); onDismissReport(r); }} className="mono flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[0.5rem] tracking-[0.12em] text-[var(--live)]" style={{ boxShadow: "inset 0 0 0 1px rgba(226,138,118,0.35)" }}>
                            <Ban size={10} /> BLOCK
                          </button>
                          <button onClick={() => onDismissReport(r)} className="mono rounded-full px-3 py-1.5 text-[0.5rem] tracking-[0.12em] text-[var(--l-40)] hover:text-[var(--l-80)]">
                            DISMISS
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex items-center justify-between rounded-[var(--r-sm)] px-3.5 py-3" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
                  <div>
                    <p className="text-[0.84rem] text-[var(--l-80)]">Slow mode</p>
                    <p className="mono mt-1 text-[0.5rem] tracking-[0.14em] text-[var(--l-20)]">ONE WORD AT A TIME · 10 SECONDS</p>
                  </div>
                  <button
                    onClick={() => onSlowMode(!slowMode)}
                    aria-pressed={slowMode}
                    aria-label="Toggle slow mode"
                    className="relative h-7 w-12 shrink-0 rounded-full transition-colors"
                    style={{ background: slowMode ? "var(--noor)" : "rgba(255,255,255,0.12)" }}
                  >
                    <span className="absolute top-1 h-5 w-5 rounded-full bg-black transition-all" style={{ left: slowMode ? "26px" : "4px" }} />
                  </button>
                </div>
                <div className="flex flex-col gap-1.5">
                  <span className="mono text-[0.5rem] tracking-[0.16em] text-[var(--l-40)]">LIVE CHAT · {chat.length} WORDS</span>
                  {chat.length === 0 && <p className="mono py-4 text-center text-[0.52rem] tracking-[0.16em] text-[var(--l-20)]">THE ROOM HOLDS NO WORDS YET</p>}
                  {chat.slice(-14).map((c) => (
                    <div key={c.id} className="group rounded-[var(--r-sm)] px-3.5 py-2.5" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
                      <p className="mono text-[0.5rem] tracking-[0.14em] text-[var(--l-20)]">{c.mine ? "YOU" : c.name.toUpperCase()}</p>
                      <p className="mt-1 text-[0.82rem] leading-[1.5] text-[var(--l-60)]">{c.text}</p>
                      {!c.mine && (
                        <div className="mt-1.5 flex flex-wrap gap-2 opacity-60 transition-opacity group-hover:opacity-100">
                          <button onClick={() => onRemove(c.id)} aria-label="Remove message" className="mono flex items-center gap-1 rounded-full px-2 py-1 text-[0.46rem] tracking-[0.1em] text-[var(--l-40)] hover:text-[var(--live)]"><Trash2 size={9} /> REMOVE</button>
                          <button onClick={() => onPin(c)} aria-label="Pin message" className="mono flex items-center gap-1 rounded-full px-2 py-1 text-[0.46rem] tracking-[0.1em] text-[var(--l-40)] hover:text-[var(--noor)]"><Pin size={9} /> PIN</button>
                          <button onClick={() => onMute(c.who, c.name)} aria-label="Mute author" className="mono flex items-center gap-1 rounded-full px-2 py-1 text-[0.46rem] tracking-[0.1em] text-[var(--l-40)] hover:text-[var(--warn)]"><MicOff size={9} /> MUTE</button>
                          <button onClick={() => onBlock(c.who, c.name)} aria-label="Block author" className="mono flex items-center gap-1 rounded-full px-2 py-1 text-[0.46rem] tracking-[0.1em] text-[var(--l-40)] hover:text-[var(--live)]"><Ban size={9} /> BLOCK</button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === "health" && (
              <div className="flex flex-col gap-3">
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { l: "VIEWERS · CONNECTED", v: String(stats.viewers) },
                    { l: "OUTBOUND VIDEO", v: `${stats.kbps} kbps` },
                    { l: "CAMERA", v: rig.hasVideo ? (rig.videoOn ? "LIVE" : "OFF") : "NONE" },
                    { l: "MICROPHONE", v: rig.hasAudio ? (rig.micOn ? "LIVE" : "MUTED") : "NONE" },
                    { l: "SOURCE", v: rig.sharing ? "SCREEN" : rig.facing === "user" ? "FRONT CAMERA" : "REAR CAMERA" },
                    { l: "SENDING", v: stats.sending ? "STEADY" : "WAITING" },
                  ].map((s) => (
                    <div key={s.l} className="rounded-[var(--r-sm)] px-3 py-2.5" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
                      <p className="mono text-[0.46rem] tracking-[0.14em] text-[var(--l-20)]">{s.l}</p>
                      <p className="mono mt-1 text-[0.78rem] text-[var(--l-100)]">{s.v}</p>
                    </div>
                  ))}
                </div>
                {rig.label && (
                  <p className="mono text-[0.5rem] tracking-[0.12em] text-[var(--l-20)]">DEVICE · {rig.label.toUpperCase()}</p>
                )}
                <p className="mono text-[0.5rem] leading-[1.8] tracking-[0.1em] text-[var(--l-20)]">
                  {stats.viewers === 0 ? "NO VIEWER IS CONNECTED YET — THE ROOM IS OPEN, THE STREAM WAITS FOR HANDS" : "NUMBERS ARE MEASURED FROM THE PEER CONNECTIONS — REAL BYTES, REAL TIME"}
                </p>
              </div>
            )}

            {tab === "rec" && (
              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-4 rounded-[var(--r-sm)] px-3.5 py-3.5" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
                  <span className={`flex h-11 w-11 items-center justify-center rounded-full ${recording && !recPaused ? "anim-glow-pulse" : ""}`} style={{ background: recording && !recPaused ? "rgba(226,138,118,0.15)" : "rgba(255,255,255,0.05)" }}>
                    <Radio size={15} color={recording && !recPaused ? "var(--live)" : "var(--l-40)"} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[0.86rem] text-[var(--l-80)]">{recording ? (recPaused ? "The recording rests" : "Recording — every second is kept") : "The session can be kept"}</p>
                    <p className="mono mt-1 text-[0.5rem] tracking-[0.14em] text-[var(--l-20)]">WEBM · VP9 · THE REPLAY AND REELS FIND IT IN THE VAULT</p>
                  </div>
                </div>
                <div className="flex gap-2.5">
                  <button
                    onClick={onToggleRecording}
                    className={`mono flex min-h-[46px] flex-1 items-center justify-center rounded-full text-[0.56rem] tracking-[0.14em] ${recording ? "text-[var(--live)]" : "text-black"}`}
                    style={{ background: recording ? "rgba(0,0,0,0.3)" : "var(--l-100)", boxShadow: recording ? "inset 0 0 0 1px rgba(226,138,118,0.4)" : undefined }}
                  >
                    {recording ? "STOP & KEEP" : "START RECORDING"}
                  </button>
                  {recording && (
                    <button
                      onClick={onToggleRecPause}
                      className="mono flex min-h-[46px] items-center justify-center rounded-full px-5 text-[0.56rem] tracking-[0.14em] text-[var(--l-80)]"
                      style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
                    >
                      {recPaused ? "RESUME" : "REST"}
                    </button>
                  )}
                </div>
                <p className="mono text-[0.5rem] leading-[1.8] tracking-[0.1em] text-[var(--l-20)]">
                  THE RECORDING RIDES THE SAME STREAM THE VIEWERS SEE — ONE CAMERA, ONE TAKE
                </p>
              </div>
            )}
          </div>

          {/* the drawer's own quiet footer */}
          <div className="flex items-center gap-2 border-t border-[rgba(255,255,255,0.05)] px-5 py-3">
            <Volume2 size={11} color="var(--l-20)" />
            <p className="mono text-[0.46rem] tracking-[0.14em] text-[var(--l-20)]">AUTHORITY FLOWS FROM THE ROOM'S HOST · EVERY ACT IS ANNOUNCED</p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
