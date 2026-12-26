"use client";

import { useEffect, useRef, useState } from "react";
import { Fingerprint, Headphones, Sparkles, UserPlus, Video } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { motion } from "framer-motion";
import { useIBAL } from "@/lib/store";
import { fmtDate } from "@/lib/numerals";
import { findRecording, type RecMeta } from "@/lib/liveBus";
import { signedUrl } from "@/lib/storage";
import { isServerId } from "@/lib/cloud";
import { streamIdForSession } from "@/lib/streamId";
import { revokeURL } from "@/lib/vault";
import { getMedia } from "@/lib/media";
import { BackButton } from "@/components/app/kit";

/* ============================================================
   REPLAY — the gathering, kept. And kept only if it happened.

   THE HONESTY LAW: a replay exists when a host recorded a real
   session. Nothing here simulates one. Where no recording is
   kept, the screen says so plainly — a replay is never invented,
   never cast with stand-ins, never given chapters no one wrote.
   ============================================================ */

const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export default function ReplayScreen() {
  const { toast, saved, toggleSave, playMedia, route, liveSessions, user, go, arabicNumerals } = useIBAL();
  /* the route may carry a server session id — the ledger's replay,
     signed for this hand; otherwise the device's own recording */
  const sid = route.startsWith("live/replay/") ? route.slice("live/replay/".length) : "";
  const serverSession = isServerId(sid) ? liveSessions.find((s) => s.id === sid) : null;
  const [, setPlaying] = useState(false);
  const [pos, setPos] = useState(0);
  /* the kept metadata — the stream's own id rides here, so the replay
     can name the evening it was kept from */
  const [recMeta, setRecMeta] = useState<RecMeta | null>(null);

  /* ---- a real recording, or the honest absence of one ----------
     The session's own video carries the replay. Without one,
     this room does not pretend. */
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [recURL, setRecURL] = useState<string | null>(null);
  const [recTitle, setRecTitle] = useState<string>("The session's recording");
  const [recDur, setRecDur] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let alive = true;
    let leased: string | null = null;
    void (async () => {
    if (serverSession?.replayPath) {
      const url = await signedUrl("replays", serverSession.replayPath, 7200);
      if (!alive) return;
      setChecked(true);
      if (url) {
        setRecTitle(serverSession.title);
        leased = url;
        setRecURL(url);
      }
      return;
    }
    const rec = findRecording("main-hall");
    if (!rec) {
      setChecked(true);
      return;
    }
    setRecMeta(rec);
    setRecTitle(rec.title || recTitle);
    getMedia(rec.key).then((v) => {
      if (!alive) return;
      setChecked(true);
      if (!v) return;
      const u = URL.createObjectURL(v.blob);
      leased = u;
      setRecURL(u);
    });
    })();
    return () => { alive = false; if (leased) revokeURL(leased); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* THE STREAM'S OWN NAME — a replay names the gathering it was kept
     from, whichever shelf it rests on */
  const streamId = serverSession ? streamIdForSession(serverSession.id) : recMeta?.streamId ?? null;
  /* THE SHELF — the gatherings whose replays the platform keeps,
     browsable by a signed-in hand; a guest is told what an account
     opens, honestly, without a locked door pretending to be open */
  const shelf = liveSessions.filter((s) => s.status === "ended" && s.replayPath && s.id !== sid);

  
  return (
    <div className="flex flex-col gap-7 pt-1">
      <div className="flex items-center justify-between">
        <BackButton to="live" />
        <span className="kicker">REPLAY · KEPT FOR THE COHORT</span>
        <h1 className="sr-only">Replay — the recorded session</h1>
      </div>

      {streamId && (
        <div className="flex justify-center">
          <span className="mono flex items-center gap-2 rounded-full px-4 py-2.5 text-[0.54rem] tracking-[0.14em] text-[var(--noor)]" style={{ background: "rgba(239,230,209,0.06)", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.25)" }}>
            <Fingerprint size={11} /> STREAM {streamId}
          </span>
        </div>
      )}

      {checked && !recURL && (
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: DUR.glide, ease: EASE.rise }}
          className="glass grain flex flex-col items-center justify-center rounded-[var(--r-lg)] px-8 py-16 text-center"
        >
          <span className="flex h-14 w-14 items-center justify-center rounded-full" style={{ background: "rgba(239,230,209,0.08)" }}>
            <Video size={20} color="var(--noor)" />
          </span>
          <h2 className="serif mt-5 text-[1.5rem] text-[var(--l-100)]">No gathering has been kept here yet.</h2>
          <p className="mt-3 max-w-[52ch] text-[0.9rem] leading-[1.75] text-[var(--l-40)]">
            When a host records a live session from the desk, the replay lives in this room —
            playable, seekable, and kept only for the people it belongs to. Nothing is rehearsed
            into this space; a replay exists because the room did.
          </p>
        </motion.div>
      )}

      {recURL && (
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: DUR.glide, ease: EASE.rise }}
          className="relative aspect-video w-full overflow-hidden rounded-[var(--r-lg)] bg-[var(--s-1)]"
          style={{ boxShadow: "0 40px 100px -40px rgba(0,0,0,0.95)" }}
        >
          <video
            ref={videoRef}
            src={recURL}
            playsInline
            preload="metadata"
            controls
            className="absolute inset-0 h-full w-full bg-black object-contain"
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onTimeUpdate={(e) => setPos(e.currentTarget.currentTime)}
            onLoadedMetadata={(e) => {
              const d = e.currentTarget.duration;
              if (Number.isFinite(d) && d > 0) setRecDur(Math.round(d));
            }}
            aria-label="Session recording"
          />
        </motion.div>
      )}

      {recURL && (
        <>
          <p className="text-[0.9rem] leading-[1.7] text-[var(--l-40)]">
            {recTitle} — {recDur ? fmt(recDur) : "recording"} kept from the live room. Seek it, listen while you browse, or keep it in your library.
          </p>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => {
                if (!recDur) return;
                playMedia({
                  id: `replay-${recDur}`,
                  title: recTitle,
                  sub: `Replay audio · ${fmt(recDur)} min`,
                  initials: "IB",
                  kind: "replay",
                  pos,
                  dur: recDur,
                });
                toast("The replay walks with you now", "noor");
              }}
              aria-label="Listen to this replay while you browse"
              className="glass glass--veil mono flex min-h-[44px] items-center gap-2.5 rounded-full px-5 text-[0.58rem] tracking-[0.16em] text-[var(--noor)] transition-colors hover:bg-[rgba(239,230,209,0.08)]"
              style={{ boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.25)" }}
            >
              <Headphones size={13} /> LISTEN WHILE YOU BROWSE
            </button>
            <button
              onClick={() => toggleSave(`replay-${recDur ?? 0}`, recTitle)}
              aria-pressed={!!saved[recDur ? `replay-${recDur}` : ""]}
              className={`glass glass--veil mono flex min-h-[44px] items-center gap-2.5 rounded-full px-5 text-[0.58rem] tracking-[0.16em] text-[var(--l-60)] transition-colors hover:bg-[rgba(239,230,209,0.08)] ${saved[recDur ? `replay-${recDur}` : ""] ? "glow-warm" : ""}`}
              style={{ boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.25)" }}
            >
              <Sparkles size={13} color={saved[recDur ? `replay-${recDur}` : ""] ? "var(--noor)" : "var(--l-40)"} /> KEEP IN LIBRARY
            </button>
          </div>

          <div className="glass glass--veil grain rounded-[var(--r-md)] px-5 py-4">
            <p className="mono text-[0.54rem] tracking-[0.16em] text-[var(--l-40)]">THE ROOM&apos;S RECORD</p>
            <p className="mono mt-2 text-[0.62rem] leading-[1.9] tracking-[0.06em] text-[var(--l-40)]">
              ATTENDANCE, QUESTIONS AND REACTIONS ARE MEASURED WHILE THE ROOM MEETS.
              THE LONG-FORM RECORD OF A GATHERING ARRIVES WITH THE SERVER — THIS ROOM
              DOES NOT INVENT IT.
            </p>
          </div>
        </>
      )}

      {checked && !recURL && (
        <div className="glass glass--veil grain rounded-[var(--r-md)] px-5 py-4">
          <p className="mono text-[0.54rem] tracking-[0.16em] text-[var(--l-40)]">HOW A REPLAY IS BORN</p>
          <p className="mono mt-2 text-[0.62rem] leading-[1.9] tracking-[0.06em] text-[var(--l-40)]">
            OPEN THE LIVE DESK · BEGIN THE ROOM · PRESS RECORD · WHEN THE GATHERING ENDS,
            THE RECORDING IS KEPT — THIS ROOM THEN HOLDS IT.
          </p>
        </div>
      )}

      {/* ============ the shelf — the replays the platform keeps ======= */}
      <section>
        <p className="kicker !text-[0.56rem]">THE SHELF · {user && !user.guest ? `${shelf.length} GATHERING${shelf.length === 1 ? "" : "S"} KEPT` : "KEPT FOR ACCOUNTS"}</p>
        {!user || user.guest ? (
          <div className="glass grain mt-3 flex flex-col items-start gap-3 rounded-[var(--r-md)] p-5">
            <p className="text-[0.92rem] leading-[1.65] text-[var(--l-60)]">
              The replays of the live gatherings rest here for the cohort — an account opens the shelf. Watching a live hall never needed one; keeping what it left does.
            </p>
            <button
              onClick={() => go("profile")}
              className="mono flex min-h-[44px] items-center gap-2 rounded-full px-5 text-[0.56rem] tracking-[0.14em] text-black transition-transform active:scale-[0.98]"
              style={{ background: "var(--noor)" }}
            >
              <UserPlus size={12} /> SIGN UP — OPEN THE SHELF
            </button>
          </div>
        ) : shelf.length === 0 ? (
          <p className="mono mt-3 rounded-[var(--r-md)] px-5 py-6 text-center text-[0.56rem] leading-[1.9] tracking-[0.14em] text-[var(--l-20)]" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
            NO GATHERING HAS BEEN KEPT ON THE SERVER YET — THE HOST&apos;S RECORDING SHELVES ITSELF HERE
          </p>
        ) : (
          <div className="mt-3 flex flex-col gap-2">
            {shelf.map((s) => (
              <button
                key={s.id}
                onClick={() => go(`live/replay/${s.id}`)}
                className="flex min-h-[56px] items-center gap-3.5 rounded-[var(--r-md)] px-4 py-3 text-left transition-colors hover:bg-[rgba(255,255,255,0.04)]"
                style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
                aria-label={`Open the replay of ${s.title}`}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full" style={{ background: "rgba(239,230,209,0.08)" }}>
                  <Video size={13} color="var(--noor)" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.9rem] text-[var(--l-100)]">{s.title}</span>
                  <span className="mono mt-0.5 block truncate text-[0.5rem] tracking-[0.12em] text-[var(--l-20)]">
                    {s.hostName.toUpperCase()} · {fmtDate(s.startsAt, arabicNumerals).toUpperCase()}{s.mine ? " · YOURS" : ""}
                  </span>
                </span>
                {streamIdForSession(s.id) && (
                  <span className="mono hidden shrink-0 text-[0.46rem] tracking-[0.12em] text-[var(--l-20)] sm:block">
                    {streamIdForSession(s.id)}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
