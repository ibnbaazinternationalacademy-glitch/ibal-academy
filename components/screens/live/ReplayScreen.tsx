"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Headphones, Pause, Play, RotateCcw, Sparkles, Users } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { can } from "@/lib/roles";
import { findRecording } from "@/lib/liveBus";
import { revokeURL } from "@/lib/vault";
import { getMedia } from "@/lib/media";
import { ListenButton } from "@/components/app/MiniPlayer";
import { BackButton, SectionTitle } from "@/components/app/kit";
import LiveNotes from "@/components/lumen/live/LiveNotes";
import LiveNoor from "@/components/lumen/live/LiveNoor";
import AttendancePanel from "@/components/lumen/live/AttendancePanel";

/* ============================================================
   REPLAY — the gathering, kept.
   The player holds chapter markers in its veins; Noor's
   summary sits beside the chapters; the room's notes and
   yours are timestamped and every stamp seeks. Attendance
   is stated once, quietly. For the host, the session's
   honest numbers wait below — kept for them alone.
   ------------------------------------------------------------
   BORN IN /design (Live Laboratory) · PROMOTED TO PRODUCTION
   ============================================================ */

const TOTAL_SECONDS = 46 * 60;

const CHAPTERS = [
  { t: "00:00", label: "Opening & recap of Form IV" },
  { t: "06:12", label: "Form V — the reflexive turn" },
  { t: "14:02", label: "The scale everyone asks about" },
  { t: "24:47", label: "Noor's pinned example" },
  { t: "33:20", label: "Questions from the room" },
  { t: "42:05", label: "Closing duʿāʾ" },
];

const toSeconds = (t: string) => {
  const [m, s] = t.split(":").map(Number);
  return m * 60 + s;
};

const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

export default function ReplayScreen() {
  const { toast, saved, toggleSave, user, playMedia } = useIBAL();
  const isHost = can(user?.role, "host.live");
  const [playing, setPlaying] = useState(false);
  const [pos, setPos] = useState(toSeconds("06:12"));
  const [tab, setTab] = useState<"noor" | "notes">("noor");
  const [hostOpen, setHostOpen] = useState(false);

  /* ---- a real recording, if the host kept one ----------------
     The session's own video carries the replay; the chapters seek
     the real media. Without one, the kept-history experience stands. */
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [recURL, setRecURL] = useState<string | null>(null);
  const [recDur, setRecDur] = useState<number | null>(null);
  const total = recDur ?? TOTAL_SECONDS;

  useEffect(() => {
    let alive = true;
    let leased: string | null = null;
    const rec = findRecording("main-hall");
    if (!rec) return;
    getMedia(rec.key).then((v) => {
      if (!alive || !v) return;
      const u = URL.createObjectURL(v.blob);
      leased = u;
      setRecURL(u);
    });
    return () => { alive = false; if (leased) revokeURL(leased); };
  }, []);

  /* the replay breathes forward while playing */
  useEffect(() => {
    if (!playing) return;
    const iv = setInterval(() => setPos((p) => Math.min(TOTAL_SECONDS, p + 1)), 1000);
    return () => clearInterval(iv);
  }, [playing]);

  const seek = (t: number) => {
    setPos(t);
    setPlaying(true);
  };

  const chapter = CHAPTERS.reduce((acc, c, i) => (pos >= toSeconds(c.t) ? i : acc), 0);
  const pct = (pos / TOTAL_SECONDS) * 100;

  return (
    <div className="flex flex-col gap-7 pt-1">
      <div className="flex items-center justify-between">
        <BackButton to="live" />
        <span className="kicker">REPLAY · KEPT FOR THE COHORT</span>
        <h1 className="sr-only">Replay — Tafsīr Circle, al-Burūj</h1>
      </div>

      {/* on a desk the player and its chapter map sit side by side —
          a replay is navigable, not a tape you fast-forward blindly */}
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-8">
      <div className="min-w-0">

      {/* player */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: DUR.glide, ease: EASE.rise }}
        className="relative aspect-video w-full overflow-hidden rounded-[var(--r-lg)] bg-[var(--s-1)]"
        style={{ boxShadow: "0 40px 100px -40px rgba(0,0,0,0.95)" }}
      >
        <div className="absolute inset-0" style={{ background: "radial-gradient(52% 62% at 30% 26%, rgba(239,230,209,0.13), transparent 68%), linear-gradient(180deg, var(--s-2), var(--s-void))" }} />
        <div className="grain absolute inset-0" />
        <div className="absolute left-[14%] top-[18%] h-[46%] w-[26%] rounded-t-full border border-[rgba(255,255,255,0.07)]" />

        {/* the real recording — the session itself, kept */}
        {recURL && (
          <video
            ref={videoRef}
            src={recURL}
            playsInline
            preload="metadata"
            className="absolute inset-0 h-full w-full bg-black object-contain"
            onClick={() => {
              const v = videoRef.current;
              if (!v) return;
              if (v.paused) v.play().catch(() => setPlaying(false)); else v.pause();
            }}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onTimeUpdate={(e) => setPos(e.currentTarget.currentTime)}
            onLoadedMetadata={(e) => {
              const d = e.currentTarget.duration;
              if (Number.isFinite(d) && d > 0) setRecDur(Math.round(d));
            }}
            aria-label="Session recording"
          />
        )}

        {!recURL && !playing && pos === 0 && (
          <button
            onClick={() => setPlaying(true)}
            className="absolute left-1/2 top-1/2 flex h-[70px] w-[70px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full transition-transform duration-300 hover:scale-105"
            style={{ background: "rgba(255,255,255,0.96)", boxShadow: "0 0 50px -6px rgba(239,230,209,0.6)" }}
            aria-label="Play replay"
          >
            <Play size={24} color="var(--s-2)" fill="var(--s-2)" className="ml-1" />
          </button>
        )}

        <div className="absolute inset-x-0 bottom-0 px-4.5 pb-4.5">
          {/* the veins — chapter markers live in the bar itself */}
          <button
            className="group mb-3 block w-full cursor-pointer"
            aria-label={`Position ${fmt(pos)} of 46:00 — chapters marked`}
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              seek(Math.round(((e.clientX - rect.left) / rect.width) * TOTAL_SECONDS));
            }}
          >
            <div className="relative h-[3px] w-full rounded-full bg-[rgba(255,255,255,0.10)]">
              <div className="h-full rounded-full" style={{ width: `${pct}%`, background: "linear-gradient(90deg, rgba(239,230,209,0.4), rgba(239,230,209,0.95))", boxShadow: "0 0 12px rgba(239,230,209,0.5)", transition: "width 0.4s ease" }} />
              {CHAPTERS.map((c) => (
                <span
                  key={c.t}
                  className="absolute top-1/2 h-[7px] w-[7px] -translate-y-1/2 rounded-full border border-[rgba(0,0,0,0.5)]"
                  style={{ left: `calc(${(toSeconds(c.t) / TOTAL_SECONDS) * 100}% - 3px)`, background: pos >= toSeconds(c.t) ? "var(--noor)" : "rgba(255,255,255,0.4)" }}
                />
              ))}
            </div>
          </button>

          <div className="glass glass--veil flex items-center gap-2 rounded-full px-2.5 py-2">
            <button onClick={() => setPlaying(!playing)} className="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-[rgba(255,255,255,0.07)]" aria-label={playing ? "Pause" : "Play"}>
              {playing ? <Pause size={15} color="var(--l-100)" /> : <Play size={15} color="var(--l-100)" fill="var(--l-100)" />}
            </button>
            <button onClick={() => { setPos(0); setPlaying(false); toast("Rewound to the opening", "ok"); }} className="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-[rgba(255,255,255,0.07)]" aria-label="Restart">
              <RotateCcw size={14} color="var(--l-60)" />
            </button>
            <span className="mono px-2 text-[0.64rem] tracking-[0.08em] text-[var(--l-60)]">{fmt(pos)} / 46:00</span>
            <span className="mono ml-auto hidden pr-3 text-[0.62rem] tracking-[0.12em] text-[var(--l-40)] sm:block">{CHAPTERS[chapter].label.toUpperCase()}</span>
            <button
              onClick={() => {
                playMedia({
                  id: "replay-mulk",
                  title: "Tafsīr Circle — al-Burūj",
                  sub: "Replay audio · 46 min",
                  initials: "AH",
                  kind: "replay",
                  pos,
                  dur: TOTAL_SECONDS,
                  queue: [{ id: "replay-fiqh", title: "Fiqh of Zakāh — Q&A", sub: "Replay audio · 46 min" }],
                });
                toast("The replay walks with you now — chapters and all", "noor");
              }}
              aria-label="Listen to this replay while you browse"
              className="glass flex h-10 w-10 items-center justify-center rounded-full transition-all hover:glow-warm"
            >
              <Headphones size={13} color={saved["replay-mulk"] ? "var(--noor)" : "var(--l-40)"} />
            </button>
            <button
              onClick={() => toggleSave("replay-mulk", "Halaqah replay")}
              aria-pressed={!!saved["replay-mulk"]}
              className={`glass flex h-10 w-10 items-center justify-center rounded-full transition-all ${saved["replay-mulk"] ? "glow-warm" : ""}`}
              aria-label="Keep this replay in your library"
            >
              <Sparkles size={13} color={saved["replay-mulk"] ? "var(--noor)" : "var(--l-40)"} />
            </button>
          </div>
        </div>
      </motion.div>

      </div>

      {/* ---- the chapter map — every beat of the hour, seekable ---- */}
      <aside className="sticky top-24 hidden max-h-[calc(100dvh-140px)] flex-col overflow-y-auto rounded-[var(--r-lg)] p-5 lg:flex" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)", background: "rgba(255,255,255,0.015)" }} aria-label="Chapters">
        <p className="mono text-[0.6rem] tracking-[0.16em] text-[var(--l-40)]">CHAPTERS · {CHAPTERS.length}</p>
        <div className="mt-3 flex flex-col">
          {CHAPTERS.map((c, i) => {
            const at = toSeconds(c.t);
            const isActive = chapter === i;
            const past = pos >= at;
            return (
              <button
                key={c.t}
                onClick={() => seek(at)}
                className={`group flex items-start gap-3.5 rounded-[var(--r-md)] px-3 py-3 text-left transition-colors duration-300 ${isActive ? "bg-[rgba(239,230,209,0.07)]" : "hover:bg-[rgba(255,255,255,0.04)]"}`}
              >
                <span className={`mono mt-0.5 shrink-0 text-[0.62rem] tracking-[0.06em] ${past || isActive ? "text-[var(--noor)]" : "text-[var(--l-20)]"}`}>{c.t}</span>
                <span className="min-w-0 flex-1">
                  <span className={`block text-[0.84rem] leading-snug ${isActive ? "font-medium text-[var(--l-100)]" : "text-[var(--l-60)]"} transition-colors group-hover:text-[var(--l-100)]`}>{c.label}</span>
                  {isActive && <span className="mono mt-1.5 block text-[0.52rem] tracking-[0.14em] text-[var(--noor)]">PLAYING NOW</span>}
                </span>
                {isActive && <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: "var(--noor)", boxShadow: "0 0 10px 2px rgba(239,230,209,0.7)" }} />}
              </button>
            );
          })}
        </div>
      </aside>
      </div>

      {/* attendance — stated once, quietly, in the reader's own tongue */}
      <p className="text-[0.9rem] leading-[1.7] text-[var(--l-40)]">
        You attended for 46 minutes. Your notes sit below — stamped, seekable, yours.
      </p>

      {/* the host's afterglow — the session's honest numbers */}
      {isHost && (
        <section className="relative">
          <SectionTitle kicker="ONLY YOU SEE THIS" title="What the gathering left" />
          <div className="glass grain rounded-[var(--r-lg)] p-6 md:p-7">
            <button
              onClick={() => setHostOpen(!hostOpen)}
              aria-expanded={hostOpen}
              className="mono flex min-h-[44px] items-center gap-2.5 rounded-full px-4 text-[0.56rem] tracking-[0.16em] text-[var(--noor)] transition-colors hover:bg-[rgba(239,230,209,0.08)]"
              style={{ boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.25)" }}
            >
              <Users size={12} /> {hostOpen ? "HIDE ATTENDANCE" : "ATTENDANCE & NOTES"}
            </button>
            <AnimatePresence initial={false}>
              {hostOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0, transition: { duration: 0.2 } }}
                  transition={{ duration: DUR.glide, ease: EASE.glide }}
                  className="overflow-hidden"
                >
                  <div className="pt-6">
                    <AttendancePanel />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>
      )}

      {/* tabs: Noor's summary / the room's notes */}
      <div>
        <div className="flex items-center gap-1.5" role="tablist" aria-label="Replay panels">
          {([
            { k: "noor", l: "NOOR'S SUMMARY" },
            { k: "notes", l: "NOTES FROM THE ROOM" },
          ] as const).map((t) => (
            <button
              key={t.k}
              onClick={() => setTab(t.k)}
              role="tab"
              aria-selected={tab === t.k}
              className={`mono relative min-h-[40px] rounded-full px-4.5 text-[0.58rem] tracking-[0.16em] transition-colors ${tab === t.k ? "text-[var(--noor)]" : "text-[var(--l-40)] hover:text-[var(--l-80)]"}`}
              style={tab === t.k ? { boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.25)", background: "rgba(239,230,209,0.07)" } : { boxShadow: "inset 0 0 0 1px var(--l-06)" }}
            >
              {t.l}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {tab === "noor" ? (
            <motion.div key="noor" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} transition={{ duration: DUR.glide, ease: EASE.rise }} className="mt-4">
              <div className="glass grain rounded-[var(--r-md)] px-5 py-5">
                <p className="flex items-center gap-2.5 text-[0.86rem] leading-[1.75] text-[var(--l-60)]">
                  <Sparkles size={13} color="var(--aura-violet)" className="shrink-0" />
                  <span><span className="mono text-[0.54rem] tracking-[0.16em] text-[var(--aura-violet)]">NOOR · </span>Forty-six minutes on Form V and VI. The room's questions centred on the mutual form; the closing drill runs the ten scales under forty seconds.</span>
                </p>
              </div>
              <div className="mt-4">
                <LiveNoor elapsed={TOTAL_SECONDS} onSeek={seek} height="max-h-[420px]" onAsk={() => toast("Noor carries the whole class with her — ask from the orb", "noor")} />
              </div>
            </motion.div>
          ) : (
            <motion.div key="notes" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} transition={{ duration: DUR.glide, ease: EASE.rise }} className="mt-4">
              <div className="glass grain rounded-[var(--r-md)] px-5 py-5">
                <LiveNotes elapsed={pos} onSeek={seek} height="max-h-[430px]" onToast={(t, tone) => toast(t, tone)} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* chapters */}
      <div className="flex flex-col gap-2.5">
        <span className="kicker">CHAPTERS</span>
        {CHAPTERS.map((c, i) => (
          <button
            key={c.t}
            onClick={() => seek(toSeconds(c.t))}
            className={`flex min-h-[56px] items-center gap-4.5 rounded-[var(--r-md)] px-5 py-3.5 text-left transition-colors duration-300 hover:bg-[rgba(255,255,255,0.045)] ${i === chapter ? "bg-[rgba(255,255,255,0.04)]" : ""}`}
            style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
          >
            <span className="mono w-12 shrink-0 text-[0.62rem]" style={{ color: i === chapter ? "var(--noor)" : "var(--l-40)" }}>{c.t}</span>
            <span className="flex-1 text-[0.88rem]" style={{ color: i === chapter ? "var(--l-100)" : "var(--l-60)" }}>{c.label}</span>
            {i === chapter && <span className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--noor)", boxShadow: "0 0 10px rgba(239,230,209,0.8)" }} />}
          </button>
        ))}
      </div>
    </div>
  );
}
