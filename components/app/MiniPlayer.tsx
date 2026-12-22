"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronUp, Headphones, ListMusic, Pause, Play, Sparkles, X,
} from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBALSafe, type NowPlaying } from "@/lib/store";
import { NoorDot } from "@/components/noor/NoorOrb";
import { Sheet } from "@/components/app/kit";

/* ============================================================
   THE COMPANION MINI-PLAYER — audio that walks with you.
   While a lesson or replay speaks, a small glass vessel floats
   above everything: play, pause, one tap to expand into the
   queue. It survives navigation; it survives reload (paused,
   exactly where you left it — smart resume). On a phone it
   rests above the dock; on a desk it sits at the lower right.
   ------------------------------------------------------------
   BORN IN /design (Media Laboratory) · PROMOTED TO PRODUCTION
   ============================================================ */

const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/* the laboratory may hold the vessel itself — same component, borrowed light */
export type MiniPlayerDemo = {
  np: NowPlaying;
  onToggle: () => void;
  onSeek: (pos: number) => void;
  onClose: () => void;
  onPlayIndex: (i: number) => void;
  onTick: () => void;
};

export default function MiniPlayer({ demo }: { demo?: MiniPlayerDemo }) {
  const ctx = useIBALSafe();
  const np = demo ? demo.np : ctx?.nowPlaying ?? null;
  const [expanded, setExpanded] = useState(false);

  /* the media clock — a second at a time, alive only while playing */
  const tick = demo ? demo.onTick : ctx?.tickMedia;
  const tickRef = useRef(tick);
  tickRef.current = tick;
  useEffect(() => {
    if (!np?.playing) return;
    const iv = setInterval(() => tickRef.current?.(), 1000);
    return () => clearInterval(iv);
  }, [np?.playing]);

  if (!np || (!demo && !ctx)) return null;
  const pct = Math.min(100, (np.pos / np.dur) * 100);

  return (
    <>
      {/* the floating vessel */}
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 18, scale: 0.97, transition: { duration: 0.22, ease: EASE.swift } }}
        transition={{ duration: DUR.glide, ease: EASE.rise }}
        className="fixed inset-x-3 bottom-[104px] z-[45] lg:inset-x-auto lg:bottom-5 lg:right-6 lg:w-[340px]"
      >
        <div className="glass glass--prism grain relative overflow-hidden rounded-[22px]">
          {/* the light that fills as it plays */}
          <div className="absolute inset-x-0 bottom-0 h-[2px]">
            <div className="h-full origin-left" style={{ width: `${pct}%`, background: "linear-gradient(90deg, rgba(239,230,209,0.35), rgba(239,230,209,0.95))", boxShadow: "0 0 12px rgba(239,230,209,0.5)" }} />
          </div>

          <div className="flex items-center gap-3 px-3.5 py-3">
            <button
              onClick={() => setExpanded(true)}
              className="flex min-w-0 flex-1 items-center gap-3 text-left"
              aria-label={`Expand — now playing ${np.track.title}`}
            >
              <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px]" style={{ background: "linear-gradient(160deg, rgba(239,230,209,0.14), rgba(183,169,216,0.10))", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.22)" }}>
                {np.playing && <span className="absolute inset-0 rounded-[14px] anim-breathe" style={{ boxShadow: "0 0 24px -6px rgba(239,230,209,0.5)" }} aria-hidden />}
                <span className="mono relative text-[0.72rem] tracking-[0.08em] text-[var(--noor)]">{np.initials}</span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="mono flex items-center gap-1.5 text-[0.48rem] tracking-[0.16em] text-[var(--l-20)]">
                  {np.playing ? <NoorDot size={5} /> : <span className="h-[5px] w-[5px] rounded-full" style={{ background: "var(--l-20)" }} />}
                  {np.playing ? "SPEAKING NOW" : "PAUSED"} · {fmt(np.pos)} / {fmt(np.dur)}
                </span>
                <span className="mt-0.5 block truncate text-[0.86rem] font-medium text-[var(--l-100)]">{np.track.title}</span>
              </span>
              <ChevronUp size={14} color="var(--l-40)" />
            </button>
            <button
              onClick={() => (demo ? demo.onToggle() : ctx?.toggleMedia())}
              aria-label={np.playing ? "Pause" : "Continue listening"}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-all hover:scale-105 active:scale-95"
              style={{ background: "var(--noor)", boxShadow: "0 0 24px -8px rgba(239,230,209,0.7)" }}
            >
              {np.playing ? <Pause size={15} color="var(--s-2)" /> : <Play size={15} color="var(--s-2)" className="ml-0.5" />}
            </button>
            <button
              onClick={() => { demo ? demo.onClose() : ctx?.closeMedia(); setExpanded(false); }}
              aria-label="Close the player"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--l-20)] transition-colors hover:text-[var(--l-60)]"
            >
              <X size={13} />
            </button>
          </div>
        </div>
      </motion.div>

      {/* expanded — the whole queue, the whole light */}
      <Sheet open={expanded} onClose={() => setExpanded(false)} title="Now playing">
        <ExpandedBody np={np} ctx={ctx as NonNullable<typeof ctx>} demo={demo} onDone={() => setExpanded(false)} />
      </Sheet>
    </>
  );
}

function ExpandedBody({
  np, ctx, demo, onDone,
}: {
  np: NowPlaying;
  ctx: NonNullable<ReturnType<typeof useIBALSafe>>;
  demo?: MiniPlayerDemo;
  onDone: () => void;
}) {
  const pct = Math.min(100, (np.pos / np.dur) * 100);
  return (
    <div className="flex flex-col pb-3">
      {/* the artwork */}
      <div className="relative mx-auto mt-1 flex h-28 w-28 items-center justify-center rounded-[26px]" style={{ background: "linear-gradient(160deg, rgba(239,230,209,0.16), rgba(183,169,216,0.12) 60%, rgba(255,255,255,0.04))", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.25), 0 0 50px -14px rgba(239,230,209,0.5)" }}>
        {np.playing && <span className="absolute inset-0 rounded-[26px] anim-breathe" aria-hidden />}
        <span className="serif relative text-[1.9rem] italic text-[var(--noor)]">{np.initials}</span>
      </div>

      <p className="mt-5 text-center text-[1.05rem] font-medium text-[var(--l-100)]">{np.track.title}</p>
      <p className="mono mt-1.5 text-center text-[0.54rem] tracking-[0.16em] text-[var(--l-40)]">{np.track.sub.toUpperCase()}</p>

      {/* seek */}
      <div className="mt-6 px-2">
        <button
          className="group block w-full cursor-pointer"
          aria-label={`Position ${fmt(np.pos)} of ${fmt(np.dur)}`}
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            (demo ? demo.onSeek : ctx.seekMedia.bind(ctx))(Math.round(((e.clientX - rect.left) / rect.width) * np.dur));
          }}
        >
          <div className="relative h-[3px] w-full rounded-full" style={{ background: "rgba(255,255,255,0.10)" }}>
            <div className="h-full rounded-full" style={{ width: `${pct}%`, background: "linear-gradient(90deg, rgba(239,230,209,0.4), rgba(239,230,209,0.95))", boxShadow: "0 0 12px rgba(239,230,209,0.5)" }} />
          </div>
          <div className="mono mt-2.5 flex justify-between text-[0.58rem] text-[var(--l-40)]">
            <span>{fmt(np.pos)}</span>
            <span>{fmt(np.dur)}</span>
          </div>
        </button>
      </div>

      {/* controls */}
      <div className="mt-3 flex items-center justify-center gap-4">
        <button
          onClick={() => (demo ? demo.onToggle() : ctx.toggleMedia())}
          aria-label={np.playing ? "Pause" : "Play"}
          className="flex h-14 w-14 items-center justify-center rounded-full transition-all hover:scale-105 active:scale-95"
          style={{ background: "var(--noor)", boxShadow: "0 0 34px -8px rgba(239,230,209,0.7)" }}
        >
          {np.playing ? <Pause size={19} color="var(--s-2)" /> : <Play size={19} color="var(--s-2)" className="ml-0.5" />}
        </button>
      </div>
      <p className="mono mt-4 text-center text-[0.5rem] tracking-[0.16em] text-[var(--l-20)]">
        KEEPS SPEAKING AS YOU BROWSE · STOPS WITH YOU
      </p>

      {/* the queue */}
      <div className="mt-6">
        <p className="mono flex items-center gap-2.5 px-1 text-[0.54rem] tracking-[0.16em] text-[var(--l-40)]">
          <ListMusic size={11} /> UP NEXT · {np.queue.length}
        </p>
        <div className="mt-3 flex flex-col gap-1.5">
          {np.queue.length === 0 && (
            <p className="mono px-1 py-4 text-[0.56rem] leading-[1.8] tracking-[0.12em] text-[var(--l-20)]">
              THE QUEUE RESTS — PLAY ANOTHER LESSON TO LINE IT UP
            </p>
          )}
          {np.queue.map((q, i) => (
            <button
              key={q.id}
              onClick={() => { (demo ? demo.onPlayIndex : ctx.playQueueIndex.bind(ctx))(i); onDone(); }}
              className="flex min-h-[52px] items-center gap-3.5 rounded-[var(--r-md)] px-4 py-2.5 text-left transition-colors hover:bg-[rgba(255,255,255,0.045)]"
              style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
            >
              <span className="mono w-6 text-center text-[0.6rem] text-[var(--l-20)]">{i + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[0.86rem] text-[var(--l-100)]">{q.title}</span>
                <span className="mono mt-0.5 block truncate text-[0.5rem] tracking-[0.12em] text-[var(--l-20)]">{q.sub.toUpperCase()}</span>
              </span>
              <Headphones size={13} color="var(--l-20)" />
            </button>
          ))}
        </div>
      </div>

      <p className="mono mt-5 flex items-center justify-center gap-2 text-[0.48rem] tracking-[0.16em] text-[var(--l-20)]">
        <Sparkles size={10} color="var(--aura-violet)" /> NOOR REMEMBERS WHERE YOU STOPPED — ALWAYS
      </p>
    </div>
  );
}

/* the small listen affordance any screen may summon the player with */
export function ListenButton({
  onClick, label = "Listen while you browse", className = "",
}: {
  onClick: () => void;
  label?: string;
  className?: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`mono flex min-h-[44px] items-center gap-2.5 rounded-full px-4.5 text-[0.56rem] tracking-[0.14em] text-[var(--noor)] transition-all hover:bg-[rgba(239,230,209,0.08)] ${className}`}
      style={{ boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.25)" }}
    >
      <Headphones size={12} /> {label.toUpperCase()}
    </button>
  );
}
