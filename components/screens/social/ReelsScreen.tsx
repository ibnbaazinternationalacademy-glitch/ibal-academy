"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bookmark, ChevronLeft, Heart, MessageCircle, Pause, Play, Search, Share2, Volume2, VolumeX, Video, BarChart3 } from "lucide-react";
import { useIBAL } from "@/lib/store";
import { BackButton, Sheet } from "@/components/app/kit";
import { Avatar } from "@/components/ui/controls";
import { uploadFile, type UploadProgress } from "@/lib/storage";
import {
  pullReelComments, addReelComment, recordReelView, pullMyReelStats, pushPeerNotification,
  type MappedReel, type ReelComment, type ReelSource, type ReelStat,
} from "@/lib/cloud";

import { EASE } from "@/lib/motion";
import ReelIdentity from "@/components/lumen/reels/ReelIdentity";
import ReelNoor from "@/components/lumen/reels/ReelNoor";
import ReelRelated from "@/components/lumen/reels/ReelRelated";

/* ============================================================
   SHORTS — knowledge in thirty seconds.
   Mobile: full-bleed vertical currents, one thumb, every
   gesture. Desktop: the current keeps its vertical shape in
   a true stage, while a context column carries the creator,
   Noor's distillation and the thread's continuation.

   THE LAW OF THIS WALL: a short is real recorded bytes —
   the <video> element plays what the vault holds (a signed
   link to a private film), the progress thread is the film's
   own clock, a view is a real hand's real seconds, and a
   reply stands on the server where everyone can read it.
   Nothing here is simulated, nothing is decorative.
   ------------------------------------------------------------
   BORN IN /design (Shorts Laboratory) · PROMOTED TO PRODUCTION
   ============================================================ */

const CATEGORIES: { key: string; label: string }[] = [
  { key: "quran", label: "Qurʾān" },
  { key: "hadith", label: "Ḥadīth" },
  { key: "fiqh", label: "Fiqh" },
  { key: "seerah", label: "Sīrah" },
  { key: "arabic", label: "Arabic" },
  { key: "history", label: "History" },
  { key: "lecture", label: "Lecture" },
  { key: "reminder", label: "Reminder" },
];

export default function ReelsScreen({ startId }: { startId?: string }) {
  const { user, saved, cloudSaved, toggleSave, toast, back, go, reels, likeReelServer, refreshReels } = useIBAL();
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [commentsFor, setCommentsFor] = useState<number | null>(null);
  const [composing, setComposing] = useState(false);
  const [browsing, setBrowsing] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  /* the wall's own lens — a category, a phrase, or the whole wall */
  const [filterCat, setFilterCat] = useState<string>("all");
  const [filterQuery, setFilterQuery] = useState("");
  const [burst, setBurst] = useState(0);
  /* the wall's voice — muted by law (autoplay), one tap for the voice */
  const [voiceOn, setVoiceOn] = useState(false);
  const lastTap = useRef(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  /* the honest watch — when the current moved on, the seconds it held
     are written (a guest's glance is honestly not counted) */
  const watchedFrom = useRef<{ id: string; at: number } | null>(null);

  /* the wall is the server's own truth — the local alias keeps the
     screen's own naming; a reel that holds real bytes plays them.
     The lens is honest: a category or a phrase narrows the current
     to the shorts that truly match; nothing is invented by search */
  const ALL_REELS: MappedReel[] = reels;
  const REEL_LIST: MappedReel[] = (filterCat === "all" && !filterQuery.trim())
    ? ALL_REELS
    : ALL_REELS.filter((r) => {
        const catOk = filterCat === "all" || r.category === filterCat;
        const q = filterQuery.trim().toLowerCase();
        const textOk = !q || r.caption.toLowerCase().includes(q) || (r.tag ?? "").toLowerCase().includes(q) || r.author.toLowerCase().includes(q);
        return catOk && textOk;
      });

  /* the wall pulls its own truth on mount — the server's rows, the
     server's people; a fresh wall never shows yesterday's cache */
  useEffect(() => {
    if (ALL_REELS.length === 0) void refreshReels();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one mount pull; the wall re-pulls after captures
  }, []);

  /* a reel arriving on the link owns the light immediately */
  const [pendingStart, setPendingStart] = useState(startId);
  useEffect(() => {
    const i = ALL_REELS.findIndex((r) => r.id === pendingStart);
    if (i >= 0) {
      const el = scrollRef.current;
      if (el) el.scrollTo({ top: i * el.clientHeight });
      else setActive(i);
      setPendingStart(undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- jumps once, when the reel is on the wall
  }, [ALL_REELS.length, pendingStart]);

  /* the seconds a hand actually held a short */
  useEffect(() => {
    const now = Date.now();
    const prev = watchedFrom.current;
    watchedFrom.current = { id: REEL_LIST[active]?.id ?? "", at: now };
    if (prev && prev.id && prev.id !== watchedFrom.current.id) {
      const held = Math.round((now - prev.at) / 1000);
      if (held >= 1) void recordReelView(prev.id, held);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, REEL_LIST.length]);

  /* leaving the wall writes the last held seconds too */
  useEffect(() => () => {
    const prev = watchedFrom.current;
    if (prev && prev.id) {
      const held = Math.round((Date.now() - prev.at) / 1000);
      if (held >= 1) void recordReelView(prev.id, held);
    }
  }, []);

  /* double-tap anywhere on the current — the heart answers (a real
     reel_like row; the old double-write to post_reactions is retired) */
  const tapScene = () => {
    const now = Date.now();
    if (now - lastTap.current < 340) {
      setBurst((b) => b + 1);
      const r = REEL_LIST[active];
      if (r && !r.liked) void likeReelServer(r.id, true, r.authorId);
      lastTap.current = 0;
    } else lastTap.current = now;
  };

  /* snap-scroll drives which reel owns the light */
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => {
      const i = Math.round(el.scrollTop / el.clientHeight);
      setActive(Math.min(REEL_LIST.length - 1, Math.max(0, i)));
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [REEL_LIST.length]);

  const jumpTo = (id: string) => {
    const i = REEL_LIST.findIndex((r) => r.id === id);
    if (i < 0) return;
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: i * el.clientHeight, behavior: "smooth" });
  };

  useEffect(() => { setProgress(0); }, [active]);

  const share = async (id?: string) => {
    try {
      const link = id
        ? `${window.location.origin}/#/social/reel/${id}`
        : `${window.location.origin}/#/social/reels`;
      await navigator.clipboard.writeText(link);
      toast(id ? "This short's own link copied — pass the light on" : "Link copied — pass the light on", "ok");
    } catch {
      toast("Sharing is held back by the browser", "live");
    }
  };

  /* the saved state is the platform's own — the local echo plus the
     server's row, so a saved short stays saved on any device */
  const isSaved = (id: string) => !!saved[id] || !!cloudSaved[`reel:${id}`];

  /* hard clamp — a resize or momentum scroll must never push
     the index past the last short (render-time crash guard) */
  const clamped = Math.min(REEL_LIST.length - 1, Math.max(0, active));
  const current = REEL_LIST[clamped];

  return (
    <div className="max-lg:h-[100dvh] lg:py-5">
      <h1 className="sr-only">Shorts</h1>

      <div className="grid h-full gap-6 max-lg:h-[100dvh] lg:grid-cols-[1fr_340px] xl:grid-cols-[1fr_360px]">
        {/* ============ the vertical current — edge to edge ============ */}
        <div className="relative min-h-0">
          {/* the only chrome on the stage: the way back and the capture door (desktop) */}
          <div className="absolute inset-x-0 top-0 z-30 hidden items-center justify-between px-2 pt-2 lg:flex">
            <BackButton label="Circle" />
            <span className="kicker !text-[0.54rem]">KNOWLEDGE IN 30S</span>
          </div>

          {/* the capture door — a moment captured is a moment kept.
              Its companions: the wall's lens (browse) and the creator's
              own count (stats). */}
          <div className="absolute right-4 z-30 flex flex-col items-end gap-2 max-lg:[top:max(10px,env(safe-area-inset-top))] lg:top-16 lg:right-4">
          <button
            onClick={() => {
              if (!user || user.guest) {
                toast("Capturing belongs to accounts — the wall keeps its words honest", "ok");
                go("invite");
                return;
              }
              setComposing(true);
            }}
            className="glass glass--veil flex min-h-[44px] items-center gap-2 rounded-full px-4 text-[0.72rem] text-[var(--l-60)] transition-all active:scale-[0.98]"
            aria-label="Capture a teaching moment"
          >
            <Video size={14} />
            <span className="mono text-[0.6rem] tracking-[0.14em]">CAPTURE</span>
          </button>
          <button
            onClick={() => setBrowsing(true)}
            className="glass glass--veil flex min-h-[40px] items-center gap-2 rounded-full px-4 text-[0.72rem] text-[var(--l-60)] transition-all active:scale-[0.98]"
            aria-label="Browse the wall by teaching or phrase"
          >
            <Search size={13} />
            <span className="mono text-[0.6rem] tracking-[0.14em]">BROWSE</span>
          </button>
          {user && !user.guest && (
            <button
              onClick={() => setStatsOpen(true)}
              className="glass glass--veil flex min-h-[40px] items-center gap-2 rounded-full px-4 text-[0.72rem] text-[var(--l-60)] transition-all active:scale-[0.98]"
              aria-label="Your own shorts, counted by the platform"
            >
              <BarChart3 size={13} />
              <span className="mono text-[0.6rem] tracking-[0.14em]">MY SHORTS</span>
            </button>
          )}
          {(filterCat !== "all" || filterQuery.trim()) && (
            <button
              onClick={() => { setFilterCat("all"); setFilterQuery(""); }}
              className="glass glass--veil mono flex min-h-[40px] items-center gap-2 rounded-full px-4 text-[0.6rem] tracking-[0.14em] text-[var(--noor)]"
              aria-label="Clear the wall's lens"
            >
              {(CATEGORIES.find((c) => c.key === filterCat)?.label ?? "SEARCH")} · {REEL_LIST.length} — CLEAR
            </button>
          )}
          </div>

          <div
            ref={scrollRef}
            className="h-full snap-y snap-mandatory overflow-y-auto max-lg:h-[100dvh] lg:rounded-[var(--r-lg)]"
            style={{ scrollbarWidth: "none" }}
          >
          {ALL_REELS.length === 0 && (
            <div className="flex h-full flex-col items-center justify-center gap-4 px-8 text-center">
              <span className="kicker">THE STAGE IS STILL DARK</span>
              <h2 className="serif text-[1.35rem] text-[var(--l-100)]">No teaching moments captured yet</h2>
              <p className="max-w-[40ch] text-[0.88rem] leading-[1.8] text-[var(--l-60)]">
                A short is born when a real teaching moment is captured on the platform. Nothing plays here until a real hand records one.
              </p>
              <button onClick={() => void refreshReels()} className="mono min-h-[44px] rounded-full px-5 text-[0.6rem] tracking-[0.16em] text-[var(--l-60)]">ASK THE WALL AGAIN</button>
              <button onClick={() => back()} className="mono min-h-[44px] rounded-full px-5 text-[0.6rem] tracking-[0.16em] text-[var(--l-60)]">BACK</button>
            </div>
          )}
          {ALL_REELS.length > 0 && REEL_LIST.length === 0 && (
            <div className="flex h-full flex-col items-center justify-center gap-4 px-8 text-center">
              <span className="kicker">THE LENS HOLDS ITS SILENCE</span>
              <h2 className="serif text-[1.2rem] text-[var(--l-100)]">No short on the wall answers to that</h2>
              <p className="max-w-[40ch] text-[0.88rem] leading-[1.8] text-[var(--l-60)]">
                The lens shows only what is really there — clear it, and the whole wall returns.
              </p>
              <button onClick={() => { setFilterCat("all"); setFilterQuery(""); }} className="mono min-h-[44px] rounded-full px-5 text-[0.6rem] tracking-[0.16em] text-[var(--l-60)]">SEE THE WHOLE WALL</button>
            </div>
          )}
          {REEL_LIST.map((r, i) => {
            const live = i === clamped;
            return (
              <div key={r.id} className="relative h-full w-full snap-start overflow-hidden" onPointerDown={tapScene}>
                {/* the reel's own ambient — each short holds its light.
                    Strong enough to read as a scene, never a void:
                    a stage with a lamp on it, not an empty room. */}
                <div
                  className="absolute inset-0"
                  style={{
                    background: `radial-gradient(58% 66% at ${30 + i * 14}% 30%, rgba(239,230,209,${live ? 0.30 : 0.16}), transparent 66%), radial-gradient(46% 56% at 78% 84%, rgba(183,169,216,${live ? 0.20 : 0.12}), transparent 70%), linear-gradient(180deg, var(--s-3), var(--s-void))`,
                    transition: "opacity 0.6s ease",
                  }}
                />
                <div className="grain absolute inset-0" />

                {/* THE FILM ITSELF — real recorded bytes from the vault,
                    played by the platform's own player. A short without
                    bytes keeps its light and says so; a short with them
                    plays them: the film's own clock is the thread. */}
                {r.videoUrl ? (
                  <ReelFilm
                    src={r.videoUrl}
                    active={live}
                    playing={playing}
                    voiceOn={voiceOn}
                    onProgress={(p) => { if (live) setProgress(p); }}
                    onEnded={() => {
                      if (!live) return;
                      const el = scrollRef.current;
                      if (el && i < REEL_LIST.length - 1) el.scrollTo({ top: (i + 1) * el.clientHeight, behavior: "smooth" });
                    }}
                    onTapTogglePlay={() => setPlaying((p) => !p)}
                    onTapVoice={() => setVoiceOn((v) => !v)}
                  />
                ) : (
                  <>
                    {/* generative scene — the quiet stage of a word-only short */}
                    <div aria-hidden="true" className="absolute left-[16%] top-[20%] h-[44%] w-[22%] rounded-t-full border border-[rgba(255,255,255,0.14)]" style={{ boxShadow: "inset 0 0 40px rgba(239,230,209,0.06)" }} />
                    <div aria-hidden="true" className="absolute left-[23%] top-[34%] h-[30%] w-[10%] rounded-t-full" style={{ background: "linear-gradient(180deg, rgba(239,230,209,0.14), rgba(239,230,209,0.03))", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.22)" }} />
                    <div aria-hidden="true" className="absolute right-[18%] top-[16%] h-[26%] w-[26%] rounded-full border border-[rgba(255,255,255,0.12)]" style={{ boxShadow: "0 0 34px -6px rgba(239,230,209,0.16)" }} />
                    <div aria-hidden="true" className="absolute right-[22%] top-[21%] h-[16%] w-[16%] rounded-full" style={{ background: "radial-gradient(circle at 38% 32%, rgba(239,230,209,0.30), rgba(239,230,209,0.05) 70%)", filter: "blur(1px)" }} />
                    {live && (
                      <button
                        onClick={() => setPlaying(!playing)}
                        className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full transition-all duration-300"
                        style={{ background: "rgba(255,255,255,0.94)", boxShadow: "0 0 44px -8px rgba(239,230,209,0.6)", opacity: playing ? 0 : 1 }}
                        aria-label={playing ? "Pause" : "Play"}
                      >
                        {playing ? <Pause size={20} color="var(--s-2)" fill="var(--s-2)" /> : <Play size={20} color="var(--s-2)" fill="var(--s-2)" className="ml-0.5" />}
                      </button>
                    )}
                  </>
                )}

                {/* the double-tap answer */}
                <AnimatePresence>
                  {burst > 0 && live && (
                    <motion.span
                      key={burst}
                      initial={{ opacity: 0, scale: 0.4 }}
                      animate={{ opacity: [0, 1, 0], scale: [0.4, 1.3, 1.05], y: [10, -10, -26] }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 1.1, ease: EASE.breathe }}
                      className="pointer-events-none absolute left-1/2 top-1/2 -ml-8 -mt-8 flex h-16 w-16 items-center justify-center rounded-full"
                      style={{ background: "rgba(2,2,3,0.35)", boxShadow: "0 0 40px 8px rgba(239,230,209,0.45), inset 0 0 0 1px rgba(239,230,209,0.5)" }}
                      aria-hidden
                    >
                      <Heart size={26} color="var(--noor)" fill="var(--noor)" style={{ filter: "drop-shadow(0 0 10px rgba(239,230,209,0.8))" }} />
                    </motion.span>
                  )}
                </AnimatePresence>

                {/* the word rail — the heart is a real reel_like row, the
                    door to replies, one hand's reach; words, never counts.
                    On a phone it lives at the thumb, on a desk at mid-height */}
                <div className="absolute right-3.5 z-10 flex flex-col items-center gap-4 max-lg:bottom-24 lg:top-[38%] lg:-translate-y-1/2">
                  <button
                    onClick={() => { if (r.liked !== undefined) void likeReelServer(r.id, !r.liked, r.authorId); }}
                    aria-pressed={!!r.liked}
                    aria-label={r.liked ? "Your heart is set — tap to release it" : "Leave a heart"}
                    className={`flex min-h-[54px] flex-col items-center gap-1.5 transition-transform active:scale-95 ${r.liked ? "glow-warm" : ""}`}
                  >
                    <span className="glass glass--veil flex h-11 w-11 items-center justify-center rounded-full">
                      <Heart size={16} color={r.liked ? "var(--noor)" : "var(--l-80)"} fill={r.liked ? "var(--noor)" : "none"} />
                    </span>
                    {r.liked && (
                      <span className="mono text-[0.52rem] tracking-[0.1em] text-[var(--l-40)]">KEPT</span>
                    )}
                  </button>
                  <button
                    onClick={() => setCommentsFor(i)}
                    aria-label="Replies to this short"
                    className="flex min-h-[54px] flex-col items-center gap-1.5 transition-transform active:scale-95"
                  >
                    <span className="glass glass--veil flex h-11 w-11 items-center justify-center rounded-full">
                      <MessageCircle size={16} color="var(--l-80)" />
                    </span>
                    <span className="mono text-[0.52rem] tracking-[0.1em] text-[var(--l-40)]">{r.commentCount > 0 ? String(r.commentCount) : "REPLIES"}</span>
                  </button>
                  <button
                    onClick={() => toggleSave(r.id, "your collection", "reel")}
                    aria-pressed={isSaved(r.id)}
                    className={`flex min-h-[54px] flex-col items-center gap-1.5 transition-transform active:scale-95 ${isSaved(r.id) ? "glow-warm" : ""}`}
                    aria-label="Save this short"
                  >
                    <span className="glass glass--veil flex h-11 w-11 items-center justify-center rounded-full">
                      <Bookmark size={16} color={isSaved(r.id) ? "var(--noor)" : "var(--l-80)"} fill={isSaved(r.id) ? "var(--noor)" : "none"} />
                    </span>
                    <span className="mono text-[0.52rem] tracking-[0.1em] text-[var(--l-40)]">{isSaved(r.id) ? "KEPT" : "KEEP"}</span>
                  </button>
                  <button onClick={() => void share(r.id)} className="flex min-h-[54px] flex-col items-center gap-1.5 transition-transform active:scale-95" aria-label="Share this short">
                    <span className="glass glass--veil flex h-11 w-11 items-center justify-center rounded-full">
                      <Share2 size={16} color="var(--l-80)" />
                    </span>
                    <span className="mono text-[0.52rem] tracking-[0.1em] text-[var(--l-40)]">PASS</span>
                  </button>
                </div>

                {/* caption block — identity lives on the stage itself,
                    kept clear of the rail by one measured gutter */}
                <div className="absolute left-4 z-10 max-lg:right-[76px] lg:bottom-6 lg:left-6 lg:right-6 lg:max-w-[420px] lg:pr-16" style={{ bottom: "max(20px, env(safe-area-inset-bottom))" }}>
                  <div className="mb-3.5 max-w-[360px] lg:hidden">
                    <ReelIdentity authorId={r.authorId} compact />
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="mono rounded-full px-3 py-1.5 text-[0.52rem] tracking-[0.16em] text-[var(--noor-deep)]" style={{ background: "rgba(217,198,155,0.10)", boxShadow: "inset 0 0 0 1px rgba(217,198,155,0.22)" }}>{r.tag || (CATEGORIES.find((c) => c.key === r.category)?.label ?? "Reminder").toUpperCase()}</span>
                    <span className="mono hidden rounded-full px-3 py-1.5 text-[0.52rem] tracking-[0.16em] text-[var(--l-40)] lg:inline" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}>{r.author.toUpperCase()}</span>
                    {r.viewCount > 0 && (
                      <span className="mono rounded-full px-3 py-1.5 text-[0.52rem] tracking-[0.16em] text-[var(--l-40)]" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}>{r.viewCount.toLocaleString()} WATCHED</span>
                    )}
                  </div>
                  <p className="mt-2.5 text-[0.86rem] leading-[1.6] text-[var(--l-60)]" style={{ textShadow: "0 1px 12px rgba(0,0,0,0.5)" }}>{r.caption}</p>
                  {r.summary.length > 0 && (
                    <div className="mt-3 max-w-[360px] hidden lg:block">
                      <ReelNoor reelTag={r.tag.split(" · ")[0]} summary={r.summary} compact />
                    </div>
                  )}
                </div>

                {/* progress thread — the film's own clock; a word-only
                    short keeps no false thread (nothing to measure) */}
                {r.videoUrl && (
                  <div className="absolute inset-x-5 top-0 z-10 h-[2px] rounded-full bg-[rgba(255,255,255,0.12)]" style={{ top: 0 }}>
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${live ? progress : 0}%`,
                        background: "linear-gradient(90deg, rgba(239,230,209,0.4), rgba(239,230,209,0.95))",
                        boxShadow: "0 0 10px rgba(239,230,209,0.5)",
                        transition: "width 0.12s linear",
                      }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* mobile way back — a bare chevron on the light, nothing more */}
        <button
          onClick={() => back()}
          className="absolute z-30 flex h-11 w-11 items-center justify-center rounded-full lg:hidden"
          style={{ left: 14, top: "max(10px, env(safe-area-inset-top))" }}
          aria-label="Back to Circle"
        >
          <ChevronLeft size={22} color="var(--l-80)" style={{ filter: "drop-shadow(0 1px 6px rgba(0,0,0,0.7))" }} />
        </button>
        </div>

        {/* ============ the context column — desktop only ============ */}
        <aside className="hidden flex-col gap-5 lg:flex">
          <div className="glass grain rounded-[var(--r-md)] px-5 py-5">
            <p className="kicker !text-[0.54rem]">NOW PLAYING · {REEL_LIST.length ? clamped + 1 : 0} OF {REEL_LIST.length}</p>
            <div className="mt-4">
              {current && <ReelIdentity authorId={current.authorId} />}
            </div>
            <div className="mt-4">
              {current && current.summary.length > 0 && <ReelNoor reelTag={current.tag.split(" · ")[0]} summary={current.summary} />}
            </div>
            {/* save + share — the honest pair; saved is the platform's own row */}
            <div className="mt-4 flex gap-2.5">
              <button
                onClick={() => { if (current) toggleSave(current.id, "your collection", "reel"); }}
                aria-pressed={!!current && isSaved(current.id)}
                className={`glass glass--veil flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full text-[0.72rem] transition-all active:scale-[0.98] ${current && isSaved(current.id) ? "glow-warm text-[var(--noor)]" : "text-[var(--l-60)]"}`}
              >
                <Bookmark size={13} fill={current && isSaved(current.id) ? "var(--noor)" : "none"} color={current && isSaved(current.id) ? "var(--noor)" : "currentColor"} />
                {current && isSaved(current.id) ? "SAVED" : "SAVE"}
              </button>
              <button
                onClick={() => void share(current?.id)}
                className="glass glass--veil flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full text-[0.72rem] text-[var(--l-60)] transition-all active:scale-[0.98]"
              >
                <Share2 size={13} /> SHARE
              </button>
            </div>
          </div>

          {current && (
            <div className="glass grain rounded-[var(--r-md)] px-5 py-5">
              <ReelRelated reelId={current.id} reels={REEL_LIST} onJump={jumpTo} />
            </div>
          )}
        </aside>
      </div>

      {/* replies to a short — small, honest, the server's own */}
      <ReelComments
        open={commentsFor !== null}
        reel={commentsFor !== null ? REEL_LIST[commentsFor] : null}
        onClose={() => setCommentsFor(null)}
      />

      {/* the wall's lens — a teaching, a phrase, or the whole wall */}
      <Sheet open={browsing} onClose={() => setBrowsing(false)} title="Browse the wall">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <span className="mono text-[0.56rem] tracking-[0.16em] text-[var(--l-40)]">THE TEACHING</span>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setFilterCat("all")}
                aria-pressed={filterCat === "all"}
                className={`mono min-h-[40px] rounded-full px-3.5 text-[0.58rem] tracking-[0.12em] transition-all ${filterCat === "all" ? "text-black" : "text-[var(--l-60)]"}`}
                style={filterCat === "all" ? { background: "var(--l-100)" } : { boxShadow: "inset 0 0 0 1px var(--l-06)" }}
              >
                ALL
              </button>
              {CATEGORIES.map((c) => (
                <button
                  key={c.key}
                  onClick={() => setFilterCat(c.key)}
                  aria-pressed={filterCat === c.key}
                  className={`mono min-h-[40px] rounded-full px-3.5 text-[0.58rem] tracking-[0.12em] transition-all ${filterCat === c.key ? "text-black" : "text-[var(--l-60)]"}`}
                  style={filterCat === c.key ? { background: "var(--l-100)" } : { boxShadow: "inset 0 0 0 1px var(--l-06)" }}
                >
                  {c.label.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <span className="mono text-[0.56rem] tracking-[0.16em] text-[var(--l-40)]">A PHRASE OR A CREATOR</span>
            <input
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="Search the wall's own words…"
              aria-label="Search the wall"
              className="min-h-[48px] rounded-[var(--r-sm)] border border-[var(--l-06)] bg-[var(--s-2)] px-4 py-3 text-[0.92rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)] focus:border-[rgba(239,230,209,0.3)]"
            />
          </div>
          <p className="mono text-[0.54rem] tracking-[0.14em] text-[var(--l-20)]">
            {REEL_LIST.length} {REEL_LIST.length === 1 ? "SHORT" : "SHORTS"} ON THE WALL — THE LENS SHOWS ONLY WHAT IS REALLY THERE
          </p>
          <button
            onClick={() => { setFilterCat("all"); setFilterQuery(""); setBrowsing(false); }}
            className="mono min-h-[48px] w-full rounded-full text-[0.72rem] tracking-[0.14em] text-black"
            style={{ background: "var(--l-100)" }}
          >
            SEE THE WHOLE WALL
          </button>
        </div>
      </Sheet>

      {/* the creator's own count — the platform's numbers, nothing invented */}
      <ReelStats open={statsOpen} onClose={() => setStatsOpen(false)} />

      {/* the capture door's composer */}
      <ReelComposer open={composing} onClose={() => setComposing(false)} />
    </div>
  );
}

/* ============================================================
   THE FILM — the platform's own player for a real short.
   Muted by law (autoplay earns no voice); one tap lends it
   sound. The play state and the clock come from the film
   itself — this component never invents a second.
   ============================================================ */

function ReelFilm({
  src, active, playing, voiceOn, onProgress, onEnded, onTapTogglePlay, onTapVoice,
}: {
  src: string;
  active: boolean;
  playing: boolean;
  voiceOn: boolean;
  onProgress: (pct: number) => void;
  onEnded: () => void;
  onTapTogglePlay: () => void;
  onTapVoice: () => void;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  /* the active reel owns the light; the others rest where they were */
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!active) { el.pause(); return; }
    if (playing) el.play().catch(() => { /* the browser asks for a tap first */ });
    else el.pause();
  }, [active, playing, src]);

  return (
    <>
      <video
        ref={ref}
        src={src}
        playsInline
        muted={!voiceOn}
        preload="metadata"
        className="absolute inset-0 h-full w-full bg-black object-cover"
        aria-label="The short's film"
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          if (el.duration > 0) onProgress(Math.min(100, (el.currentTime / el.duration) * 100));
        }}
        onEnded={onEnded}
        onClick={onTapTogglePlay}
      />
      {/* the voice's door — a chip that tells the truth: the film is
          playing silent, and one tap lends it sound */}
      {active && !voiceOn && (
        <button
          onClick={(e) => { e.stopPropagation(); onTapVoice(); }}
          className="glass glass--veil absolute left-1/2 top-6 z-20 flex min-h-[40px] -translate-x-1/2 items-center gap-2 rounded-full px-4"
          aria-label="Lend this short its voice"
        >
          <VolumeX size={13} color="var(--l-80)" />
          <span className="mono text-[0.56rem] tracking-[0.14em] text-[var(--l-80)]">TAP FOR VOICE</span>
        </button>
      )}
      {active && voiceOn && (
        <button
          onClick={(e) => { e.stopPropagation(); onTapVoice(); }}
          className="absolute right-4 top-6 z-20 flex h-11 w-11 items-center justify-center rounded-full transition-all active:scale-95"
          style={{ background: "rgba(255,255,255,0.12)", backdropFilter: "blur(8px)" }}
          aria-label="Rest the voice"
        >
          <Volume2 size={16} color="var(--l-80)" />
        </button>
      )}
    </>
  );
}

/* ============================================================
   MY SHORTS — the creator's own count. Every number is the
   platform's own (my_reel_stats, 0011): views, hearts, replies,
   and the views that held past ten seconds. Nothing is projected.
   ============================================================ */

function ReelStats({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [stats, setStats] = useState<ReelStat[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    setStats(null);
    setError(null);
    void (async () => {
      const r = await pullMyReelStats();
      if (!alive) return;
      if (!r.ok) { setError(r.error ?? "the count could not be reached"); return; }
      setStats(r.stats);
    })();
    return () => { alive = false; };
  }, [open]);

  const totalViews = stats?.reduce((a, s) => a + s.viewCount, 0) ?? 0;
  const totalFull = stats?.reduce((a, s) => a + s.fullViews, 0) ?? 0;

  return (
    <Sheet open={open} onClose={onClose} title="Your shorts, counted">
      <div className="flex flex-col gap-6">
        {stats === null && !error && <p className="text-center text-[0.86rem] text-[var(--l-40)]">The platform is counting…</p>}
        {error && <p className="text-center text-[0.86rem] text-[var(--l-40)]">The count could not be reached — the platform did not answer.</p>}
        {stats && stats.length === 0 && (
          <p className="text-center text-[0.86rem] leading-[1.8] text-[var(--l-40)]">
            No short of yours stands on the wall yet — capture one, and the platform will count its own truth here.
          </p>
        )}
        {stats && stats.length > 0 && (
          <>
            <div className="glass glass--veil flex items-center justify-around rounded-[var(--r-md)] px-5 py-4">
              <div className="text-center">
                <p className="serif text-[1.5rem] text-[var(--noor-deep)]">{stats.length}</p>
                <p className="mono mt-1 text-[0.52rem] tracking-[0.14em] text-[var(--l-20)]">SHORTS</p>
              </div>
              <div className="text-center">
                <p className="serif text-[1.5rem] text-[var(--noor-deep)]">{totalViews.toLocaleString()}</p>
                <p className="mono mt-1 text-[0.52rem] tracking-[0.14em] text-[var(--l-20)]">WATCHED</p>
              </div>
              <div className="text-center">
                <p className="serif text-[1.5rem] text-[var(--noor-deep)]">{totalFull.toLocaleString()}</p>
                <p className="mono mt-1 text-[0.52rem] tracking-[0.14em] text-[var(--l-20)]">HELD PAST 10S</p>
              </div>
            </div>
            <div className="flex flex-col gap-2.5">
              {stats.map((s) => (
                <div key={s.id} className="glass glass--veil rounded-[var(--r-md)] px-5 py-4">
                  <p className="truncate text-[0.88rem] text-[var(--l-80)]">{s.caption}</p>
                  <p className="mono mt-2 text-[0.54rem] tracking-[0.12em] text-[var(--l-20)]">
                    {(s.category ?? "—").toUpperCase()} · {s.viewCount} WATCHED · {s.likeCount} HEARTS · {s.commentCount} REPLIES · {s.fullViews} HELD PAST 10S
                  </p>
                </div>
              ))}
            </div>
            <p className="mono text-center text-[0.54rem] tracking-[0.14em] text-[var(--l-20)]">THE PLATFORM&apos;S OWN COUNT — NOTHING HERE IS PROJECTED</p>
          </>
        )}
      </div>
    </Sheet>
  );
}

/* ============================================================
   REPLIES — a reply stands on the server, where every hand
   reads the same thread. Speaking belongs to accounts; a
   guest is told so, honestly, and shown the door in.
   ============================================================ */

function ReelComments({ open, reel, onClose }: { open: boolean; reel: MappedReel | null; onClose: () => void }) {
  const { user, toast } = useIBAL();
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [replies, setReplies] = useState<ReelComment[]>([]);
  const guest = !user || user.guest;

  /* the thread's real replies — the server's own words */
  useEffect(() => {
    const reelId = reel?.id;
    if (!open || !reelId) return;
    let alive = true;
    setLoading(true);
    void (async () => {
      const r = await pullReelComments(reelId);
      if (alive) {
        setReplies(r.comments);
        setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [open, reel?.id]);

  const submit = async () => {
    if (!text.trim() || !reel) return;
    if (guest) {
      toast("Replies belong to accounts — the wall keeps its words honest", "ok");
      return;
    }
    const body = text.trim();
    setText("");
    const r = await addReelComment(reel.id, body);
    if (r.ok) {
      setReplies((rs) => [
        ...rs,
        { id: `mine-${Date.now()}`, authorName: user?.name ?? "You", authorInitials: user?.initials ?? "IB", body, at: Date.now() },
      ]);
      /* the creator hears the bell — written by the platform, never by us */
      if (reel.authorId && user && user.id && reel.authorId !== user.id) {
        void pushPeerNotification({ userId: reel.authorId, kind: "reel-comment", actorName: user.name, ref: "social/reels" });
      }
      toast("Your reply joined the current", "noor");
    } else {
      toast(`The reply could not stand — ${r.error ?? "the wall held it back"}`, "live");
      setText(body);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title={reel ? `Replies · ${reel.tag || reel.category}` : "Replies"}>
      <div className="flex flex-col gap-6">
        {reel && (
          <div className="glass glass--veil rounded-[var(--r-md)] px-5 py-4">
            <p className="text-[0.86rem] leading-[1.7] text-[var(--l-80)]">{reel.caption}</p>
            <p className="mono mt-2 text-[0.56rem] tracking-[0.16em] text-[var(--l-40)]">THE SHORT YOU ARE REPLYING TO</p>
          </div>
        )}
        {loading && <p className="text-center text-[0.86rem] text-[var(--l-40)]">The thread is being brought…</p>}
        {!loading && replies.length === 0 && (
          <p className="text-center text-[0.86rem] leading-[1.7] text-[var(--l-40)]">
            No replies yet — the first word lands brightest.
          </p>
        )}
        {replies.map((c) => (
          <motion.div key={c.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.42, ease: EASE.rise }} className="flex items-start gap-3.5">
            <Avatar initials={c.authorInitials} size={34} />
            <div className="min-w-0 flex-1">
              <p className="text-[0.84rem] font-medium text-[var(--l-100)]">{c.authorName} <span className="mono ml-2 text-[0.54rem] tracking-[0.14em] text-[var(--l-20)]">{new Date(c.at).toLocaleDateString("en", { day: "numeric", month: "short" }).toUpperCase()}</span></p>
              <p className="mt-1 text-[0.86rem] leading-[1.7] text-[var(--l-60)]">{c.body}</p>
            </div>
          </motion.div>
        ))}
        <div className="hairline" />
        {guest ? (
          <div className="flex flex-col items-center gap-3 text-center">
            <p className="max-w-[40ch] text-[0.86rem] leading-[1.8] text-[var(--l-60)]">
              Replies belong to accounts — a name carries its words. Create one, and the thread will hold yours.
            </p>
            <button
              onClick={() => { onClose(); window.location.hash = "#/invite"; }}
              className="mono min-h-[44px] rounded-full px-6 text-[0.62rem] tracking-[0.14em] text-black"
              style={{ background: "var(--l-100)" }}
            >
              BEGIN — YOUR NAME CARRIES YOUR WORDS
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <Avatar initials={user?.initials ?? "—"} size={36} />
            <div className="flex flex-1 items-center gap-2 rounded-full border border-[var(--l-06)] bg-[var(--s-2)] px-3.5 py-2 focus-within:border-[rgba(239,230,209,0.3)]">
              <input
                data-autofocus
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) void submit(); }}
                placeholder="Reply to this short…"
                aria-label="Reply to this short"
                className="min-w-0 flex-1 bg-transparent px-1.5 py-1.5 text-[1rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
              />
              <button
                onClick={() => void submit()}
                disabled={!text.trim()}
                className="mono flex h-11 shrink-0 items-center rounded-full px-4 text-[0.62rem] tracking-[0.14em] text-black transition-all disabled:opacity-30"
                style={{ background: "var(--l-100)" }}
              >
                SEND
              </button>
            </div>
          </div>
        )}
      </div>
    </Sheet>
  );
}

/* ============================================================
   THE COMPOSER — capture a real teaching moment.
   A film is chosen (or recorded by the device's own camera),
   named, given its teaching and its source, and uploaded to
   the vault with its progress shown honestly. Nothing is
   published until the bytes have landed.
   ============================================================ */

function ReelComposer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, toast, uploadReelCloud } = useIBAL();
  const [file, setFile] = useState<File | null>(null);
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [durationS, setDurationS] = useState<number | null>(null);
  const [caption, setCaption] = useState("");
  const [category, setCategory] = useState("reminder");
  const [sourceType, setSourceType] = useState<ReelSource["type"]>("none");
  const [srcRef, setSrcRef] = useState("");
  const [busy, setBusy] = useState(false);
  const [pct, setPct] = useState(0);
  const fileInput = useRef<HTMLInputElement>(null);

  const pick = (f: File | null) => {
    setFile(f);
    setDurationS(null);
    if (fileUrl) URL.revokeObjectURL(fileUrl);
    if (!f) { setFileUrl(null); return; }
    const url = URL.createObjectURL(f);
    setFileUrl(url);
    /* the film's own length, probed once — never guessed */
    const v = document.createElement("video");
    v.preload = "metadata";
    v.onloadedmetadata = () => { setDurationS(Number.isFinite(v.duration) ? Math.round(v.duration) : null); };
    v.src = url;
  };

  useEffect(() => () => { if (fileUrl) URL.revokeObjectURL(fileUrl); }, [fileUrl]);

  const publish = async () => {
    if (!file || !caption.trim()) return;
    setBusy(true);
    setPct(0);
    /* the vault first — the bytes must land before the wall may speak */
    const up = await uploadFile("reels", `reel-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${(file.name.split(".").pop() ?? "mp4").toLowerCase()}`, file, (p: UploadProgress) => setPct(p.pct));
    if (!up.ok) {
      setBusy(false);
      toast(`The film could not reach the vault — ${up.error}`, "live");
      return;
    }
    const srcRefObj: Record<string, unknown> = srcRef.trim() ? { text: srcRef.trim() } : {};
    const ok = await uploadReelCloud({
      caption: caption.trim(),
      tag: (CATEGORIES.find((c) => c.key === category)?.label ?? "Reminder").toUpperCase(),
      videoPath: up.path,
      durationS: durationS ?? undefined,
      category,
      sourceType,
      sourceRef: srcRefObj,
    });
    setBusy(false);
    if (ok) {
      toast("The short stands on the wall", "noor");
      setFile(null); setCaption(""); setSourceType("none"); setSrcRef(""); setCategory("reminder");
      onClose();
    }
  };

  const canPublish = !!file && !!caption.trim() && !busy;

  return (
    <Sheet open={open} onClose={onClose} title="Capture a teaching moment">
      <div className="flex flex-col gap-5">
        <input
          ref={fileInput}
          type="file"
          accept="video/*"
          capture="environment"
          className="hidden"
          onChange={(e) => pick(e.target.files?.[0] ?? null)}
          aria-label="Choose the film"
        />
        <button
          onClick={() => fileInput.current?.click()}
          disabled={busy}
          className="glass glass--veil flex min-h-[72px] items-center gap-4 rounded-[var(--r-md)] px-5 py-4 text-left transition-all active:scale-[0.99] disabled:opacity-50"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full" style={{ background: "rgba(239,230,209,0.08)" }}>
            <Video size={17} color="var(--noor)" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[0.88rem] text-[var(--l-100)]">{file ? file.name : "Choose or record the film"}</span>
            <span className="mono mt-1 block text-[0.52rem] tracking-[0.12em] text-[var(--l-40)]">
              {file
                ? `${(file.size / 1048576).toFixed(1)} MB${durationS ? ` · ${durationS}S` : ""} — TAP TO CHANGE`
                : "UP TO 200 MB · MP4 / WEBM"}
            </span>
          </span>
        </button>

        <label className="flex flex-col gap-2">
          <span className="mono text-[0.56rem] tracking-[0.16em] text-[var(--l-40)]">WHAT IS TAUGHT — THE CAPTION</span>
          <input
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            maxLength={300}
            placeholder="One honest sentence about this moment…"
            className="min-h-[48px] rounded-[var(--r-sm)] border border-[var(--l-06)] bg-[var(--s-2)] px-4 py-3 text-[0.92rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)] focus:border-[rgba(239,230,209,0.3)]"
          />
        </label>

        <div className="flex flex-col gap-2">
          <span className="mono text-[0.56rem] tracking-[0.16em] text-[var(--l-40)]">THE TEACHING</span>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c.key}
                onClick={() => setCategory(c.key)}
                aria-pressed={category === c.key}
                className={`mono min-h-[40px] rounded-full px-3.5 text-[0.58rem] tracking-[0.12em] transition-all ${category === c.key ? "text-black" : "text-[var(--l-60)]"}`}
                style={category === c.key
                  ? { background: "var(--l-100)" }
                  : { boxShadow: "inset 0 0 0 1px var(--l-06)" }}
              >
                {c.label.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="mono text-[0.56rem] tracking-[0.16em] text-[var(--l-40)]">THE SOURCE — WHERE IT COMES FROM</span>
          <div className="flex flex-wrap gap-2">
            {([["none", "NOT GIVEN"], ["quran", "QURʾĀN"], ["hadith", "ḤADĪTH"], ["scholar", "A SCHOLAR"], ["book", "A BOOK"]] as [ReelSource["type"], string][]).map(([k, label]) => (
              <button
                key={k}
                onClick={() => setSourceType(k)}
                aria-pressed={sourceType === k}
                className={`mono min-h-[40px] rounded-full px-3.5 text-[0.58rem] tracking-[0.12em] transition-all ${sourceType === k ? "text-black" : "text-[var(--l-60)]"}`}
                style={sourceType === k
                  ? { background: "var(--l-100)" }
                  : { boxShadow: "inset 0 0 0 1px var(--l-06)" }}
              >
                {label}
              </button>
            ))}
          </div>
          {sourceType !== "none" && (
            <input
              value={srcRef}
              onChange={(e) => setSrcRef(e.target.value)}
              maxLength={200}
              placeholder={sourceType === "quran"
                ? "e.g. Sūrah al-Mulk, 67:1-5"
                : sourceType === "hadith"
                  ? "e.g. Bukhārī 6018"
                  : sourceType === "scholar"
                    ? "e.g. Ibn al-Qayyim, Madārij al-Sālikīn"
                    : "the book and its place"}
              aria-label="The source reference"
              className="min-h-[48px] rounded-[var(--r-sm)] border border-[var(--l-06)] bg-[var(--s-2)] px-4 py-3 text-[0.92rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)] focus:border-[rgba(239,230,209,0.3)]"
            />
          )}
        </div>

        {busy && (
          <div className="flex flex-col gap-2">
            <div className="h-[3px] w-full overflow-hidden rounded-full bg-[rgba(255,255,255,0.08)]">
              <div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${pct}%`, background: "linear-gradient(90deg, rgba(239,230,209,0.4), rgba(239,230,209,0.95))" }} />
            </div>
            <p className="mono text-[0.54rem] tracking-[0.14em] text-[var(--l-40)]">{pct >= 100 ? "THE WALL IS RECEIVING IT…" : `THE FILM TRAVELS — ${pct}%`}</p>
          </div>
        )}

        <button
          onClick={() => void publish()}
          disabled={!canPublish}
          className="mono min-h-[52px] w-full rounded-full text-[0.72rem] tracking-[0.14em] text-black transition-all active:scale-[0.99] disabled:opacity-30"
          style={{ background: "var(--l-100)" }}
        >
          {busy ? "PUBLISHING…" : "PUBLISH TO THE WALL"}
        </button>
        <p className="text-center text-[0.74rem] leading-[1.7] text-[var(--l-40)]">
          {user?.name ? `PUBLISHED UNDER ${user.name.toUpperCase()}'S OWN NAME` : "THE PUBLISHER'S NAME RIDES THE FILM"}
        </p>
      </div>
    </Sheet>
  );
}
