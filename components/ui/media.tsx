"use client";

import { useState } from "react";
import {
  Play, Pause, RotateCcw, Captions, Settings, Maximize, Mic, MicOff,
  Video, Hand, Presentation, LogOut, Radio,
} from "lucide-react";
import { Avatar, Chip } from "./controls";

/* ============================================================
   VIDEO PLAYER — controls rest on glass; progress is light.
   ============================================================ */

export function VideoPlayer() {
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(26);

  return (
    <div className="relative">
      {/* ambient halo */}
      <div
        aria-hidden
        className="absolute -inset-6 rounded-[36px] opacity-70"
        style={{ background: "radial-gradient(60% 60% at 50% 40%, rgba(239,230,209,0.08), transparent 75%)" }}
      />
      <div className="relative aspect-video w-full overflow-hidden rounded-[var(--r-lg)] bg-[var(--s-1)]" style={{ boxShadow: "0 40px 100px -40px rgba(0,0,0,0.95)" }}>
        {/* the scene — a dim room with one warm source */}
        <div className="absolute inset-0">
          <div
            className="absolute inset-0 transition-all duration-[1400ms]"
            style={{
              background:
                "radial-gradient(52% 62% at 30% 26%, rgba(239,230,209,0.13), transparent 68%), radial-gradient(40% 50% at 78% 80%, rgba(183,169,216,0.06), transparent 70%), linear-gradient(180deg, var(--s-2), var(--s-void))",
              filter: playing ? "brightness(1.08)" : "brightness(1)",
            }}
          />
          <div className="grain absolute inset-0" />
          {/* abstract lesson geometry — light through an arch of strata */}
          <div className="absolute left-[14%] top-[18%] h-[46%] w-[26%] rounded-t-full border border-[rgba(255,255,255,0.07)]" />
          <div className="absolute left-[19%] top-[30%] h-[34%] w-[16%] rounded-t-full bg-[var(--s-3)]" style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.14)" }} />
        </div>

        {/* top layer */}
        <div className="absolute inset-x-0 top-0 flex items-start justify-between p-4.5">
          <Chip>LESSON 12 · TAFSĪR OF SŪRAH AL-MULK</Chip>
          <button className="glass glass--veil flex items-center gap-2.5 rounded-full px-4 py-2 transition-colors hover:bg-[rgba(255,255,255,0.07)]">
            <span className="anim-glow-pulse h-1.5 w-1.5 rounded-full bg-[var(--noor)]" style={{ boxShadow: "0 0 10px rgba(239,230,209,0.8)" }} />
            <span className="mono text-[0.6rem] tracking-[0.16em] text-[var(--l-80)]">NOOR NOTES · 3</span>
          </button>
        </div>

        {/* center play — the only moment of pause */}
        {!playing && (
          <button
            onClick={() => setPlaying(true)}
            className="absolute left-1/2 top-1/2 flex h-[76px] w-[76px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full transition-transform duration-300 hover:scale-105"
            style={{ background: "rgba(255,255,255,0.96)", boxShadow: "0 0 50px -6px rgba(239,230,209,0.6)" }}
            aria-label="Play lesson"
          >
            <Play size={26} color="#000" fill="#000" className="ml-1" />
          </button>
        )}

        {/* progress — a thread of light */}
        <div className="absolute inset-x-0 bottom-0 px-4.5 pb-4.5">
          <div
            className="group relative mb-3 h-[3px] w-full rounded-full bg-[rgba(255,255,255,0.10)]"
            role="progressbar"
            aria-valuenow={t}
          >
            <div
              className="absolute inset-y-0 left-0 rounded-full transition-all duration-[1200ms]"
              style={{
                width: `${t}%`,
                background: "linear-gradient(90deg, rgba(239,230,209,0.4), rgba(239,230,209,0.95))",
                boxShadow: "0 0 12px rgba(239,230,209,0.5)",
              }}
            />
            <div
              className="absolute top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full transition-all duration-[1200ms]"
              style={{
                left: `calc(${t}% - 5px)`,
                background: "#fff",
                boxShadow: "0 0 14px 2px rgba(239,230,209,0.7)",
              }}
            />
          </div>

          {/* glass control deck */}
          <div className="glass glass--veil flex items-center gap-2 rounded-full px-2.5 py-2">
            <button
              onClick={() => { setPlaying(!playing); if (!playing) setT(Math.min(t + 1, 98)); }}
              className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-[rgba(255,255,255,0.07)]"
              aria-label={playing ? "Pause" : "Play"}
            >
              {playing ? <Pause size={15} color="var(--l-100)" /> : <Play size={15} color="var(--l-100)" fill="var(--l-100)" />}
            </button>
            <button className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-[rgba(255,255,255,0.07)]" aria-label="Back 10 seconds">
              <RotateCcw size={14} color="var(--l-60)" />
            </button>
            <span className="mono px-2 text-[0.64rem] tracking-[0.08em] text-[var(--l-60)]">
              {playing ? "12:41" : "12:36"} / 48:00
            </span>
            <span className="hairline-v mx-1 h-5" />
            <span className="flex-1 truncate pl-1 text-[0.74rem] text-[var(--l-40)]">
              “And We made from water every living thing…” — recitation & reflection
            </span>
            <button className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-[rgba(255,255,255,0.07)]" aria-label="Captions">
              <Captions size={15} color="var(--noor)" />
            </button>
            <button className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-[rgba(255,255,255,0.07)]" aria-label="Settings">
              <Settings size={15} color="var(--l-60)" />
            </button>
            <button className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-[rgba(255,255,255,0.07)]" aria-label="Fullscreen">
              <Maximize size={15} color="var(--l-60)" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   LIVE CLASSROOM — a gathering, held in light.
   ============================================================ */

export function LiveRoom() {
  const [mic, setMic] = useState(true);

  return (
    <div className="glass grain rounded-[var(--r-lg)] p-6 md:p-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <span className="flex items-center gap-2 rounded-full border border-[rgba(226,138,118,0.4)] px-3.5 py-1.5">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full rounded-full opacity-60" style={{ background: "var(--live)", animation: "pulse-ring 1.6s ease-out infinite" }} />
              <span className="relative inline-flex h-2 w-2 rounded-full" style={{ background: "var(--live)", boxShadow: "0 0 10px rgba(226,138,118,0.8)" }} />
            </span>
            <span className="mono text-[0.6rem] tracking-[0.2em] text-[var(--live)]">LIVE · 14:22</span>
          </span>
          <h3 className="serif text-[1.35rem] text-[var(--l-100)]">Halaqah — Arabic Morphology</h3>
        </div>
        <span className="mono text-[0.62rem] tracking-[0.18em] text-[var(--l-20)]">34 GATHERED · RECORDING</span>
      </div>

      {/* tiles */}
      <div className="mt-6 grid grid-cols-2 gap-3.5 md:grid-cols-4">
        {/* host */}
        <div className="relative col-span-2 flex aspect-[16/10] flex-col items-center justify-center rounded-[var(--r-md)] bg-[var(--s-2)] md:col-span-2" style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.18), 0 0 0 1px rgba(239,230,209,0.22), 0 0 40px -14px rgba(239,230,209,0.28)" }}>
          <Avatar initials="KR" size={56} tone="noor" />
          <div className="absolute bottom-3 left-3.5 flex items-center gap-2.5">
            <span className="mono rounded-md bg-black/45 px-2.5 py-1 text-[0.58rem] tracking-[0.14em] text-[var(--l-80)] backdrop-blur-sm">
              USTADH KAMAL R. — TEACHING
            </span>
          </div>
          <span className="mono absolute right-3.5 top-3 rounded-md bg-black/45 px-2.5 py-1 text-[0.56rem] tracking-[0.14em] text-[var(--live)] backdrop-blur-sm">
            REC
          </span>
        </div>

        {[
          { i: "YA", n: "YUSUF A.", hand: false, mic: true },
          { i: "SO", n: "SARA O.", hand: true, mic: false },
          { i: "OD", n: "OMAR D.", hand: false, mic: false },
        ].map((p) => (
          <div key={p.i} className="relative flex aspect-[16/10] items-center justify-center rounded-[var(--r-md)] bg-[var(--s-2)]" style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.12)" }}>
            <Avatar initials={p.i} size={42} />
            <span className="mono absolute bottom-3 left-3.5 rounded-md bg-black/45 px-2.5 py-1 text-[0.56rem] tracking-[0.14em] text-[var(--l-40)] backdrop-blur-sm">
              {p.n}
            </span>
            {p.hand && (
              <span className="absolute right-3.5 top-3 flex h-7 w-7 items-center justify-center rounded-full" style={{ background: "rgba(216,184,120,0.16)", boxShadow: "0 0 0 1px rgba(216,184,120,0.4)" }}>
                <Hand size={12} color="var(--warn)" />
              </span>
            )}
            <span className="absolute bottom-3 right-3.5">
              {p.mic ? <Mic size={12} color="var(--ok)" /> : <MicOff size={12} color="var(--l-20)" />}
            </span>
          </div>
        ))}

        <div className="flex aspect-[16/10] items-center justify-center rounded-[var(--r-md)] border border-dashed border-[var(--l-10)]">
          <span className="mono text-[0.66rem] tracking-[0.18em] text-[var(--l-20)]">+29 MORE</span>
        </div>
      </div>

      {/* presence controls */}
      <div className="mt-6 flex flex-wrap items-center gap-2.5">
        <button
          onClick={() => setMic(!mic)}
          className={`glass glass--veil flex h-11 items-center gap-2.5 rounded-full px-5 transition-all duration-300 hover:bg-[rgba(255,255,255,0.07)] ${mic ? "glow-warm" : ""}`}
        >
          {mic ? <Mic size={15} color="var(--noor)" /> : <MicOff size={15} color="var(--l-40)" />}
          <span className="mono text-[0.62rem] tracking-[0.14em] text-[var(--l-60)]">{mic ? "YOU" : "MUTED"}</span>
        </button>
        {[
          { icon: Video, label: "CAMERA" },
          { icon: Hand, label: "RAISE" },
          { icon: Presentation, label: "SHARE" },
          { icon: Radio, label: "NOOR" },
        ].map((b) => (
          <button key={b.label} aria-label={b.label} className="glass glass--veil flex h-11 w-11 items-center justify-center rounded-full transition-all duration-300 hover:scale-105 hover:bg-[rgba(255,255,255,0.07)]">
            <b.icon size={15} color="var(--l-60)" strokeWidth={1.6} />
          </button>
        ))}
        <button className="ml-auto flex h-11 items-center gap-2.5 rounded-full border border-[rgba(226,138,118,0.4)] px-5 transition-all duration-300 hover:bg-[rgba(226,138,118,0.1)]">
          <LogOut size={14} color="var(--live)" />
          <span className="mono text-[0.62rem] tracking-[0.16em] text-[var(--live)]">LEAVE</span>
        </button>
      </div>
    </div>
  );
}
