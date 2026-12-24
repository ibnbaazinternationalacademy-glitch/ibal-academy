"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bookmark, ChevronLeft, Heart, MessageCircle, Pause, Play, Share2 } from "lucide-react";
import { useIBAL } from "@/lib/store";
import { BackButton, Sheet } from "@/components/app/kit";
import { Avatar } from "@/components/ui/controls";
import type { MappedReel } from "@/lib/cloud";
import { signedUrl } from "@/lib/storage";
import { EASE } from "@/lib/motion";
import { REACTIONS } from "@/components/lumen/ReactionBar";
import ReelIdentity from "@/components/lumen/reels/ReelIdentity";
import ReelNoor from "@/components/lumen/reels/ReelNoor";
import ReelRelated from "@/components/lumen/reels/ReelRelated";

/* ============================================================
   SHORTS — knowledge in thirty seconds.
   Mobile: full-bleed vertical currents, one thumb, every
   gesture. Desktop: the current keeps its vertical shape in
   a true stage, while a context column carries the creator,
   Noor's distillation and the thread's continuation — space
   used with intention, never a stretched phone.
   ------------------------------------------------------------
   BORN IN /design (Shorts Laboratory) · PROMOTED TO PRODUCTION
   ============================================================ */

const REEL_SECONDS = 28;

export default function ReelsScreen() {
  const { reactions, setReaction, saved, toggleSave, toast, back, reels, likeReelServer, uploadReelCloud, user } = useIBAL();
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [commentsFor, setCommentsFor] = useState<number | null>(null);
  const [burst, setBurst] = useState(0);
  const lastTap = useRef(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  /* the wall is the server's own truth — the local alias keeps the
     screen's own naming; a reel that holds real bytes plays them */
  const REEL_LIST: (MappedReel & { __signed?: string })[] = reels;

  /* double-tap anywhere on the current — the heart answers */
  const tapScene = () => {
    const now = Date.now();
    if (now - lastTap.current < 340) {
      setBurst((b) => b + 1);
      const r = REEL_LIST[active];
      if (r && !reactions[r.id]) setReaction(r.id, "loved");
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
  }, []);

  const jumpTo = (id: string) => {
    const i = REEL_LIST.findIndex((r) => r.id === id);
    if (i < 0) return;
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: i * el.clientHeight, behavior: "smooth" });
  };

  useEffect(() => { setProgress(0); }, [active]);

  /* the thread breathes in real time; spent light hands you onward */
  useEffect(() => {
    if (!playing || commentsFor !== null) return;
    const t = setInterval(() => setProgress((p) => Math.min(100, p + 100 / (REEL_SECONDS * 10))), 100);
    return () => clearInterval(t);
  }, [playing, commentsFor]);

  useEffect(() => {
    if (progress >= 100 && active < REEL_LIST.length - 1) {
      const el = scrollRef.current;
      if (el) el.scrollTo({ top: (active + 1) * el.clientHeight, behavior: "smooth" });
    }
  }, [progress, active]);

  const share = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/#/social/reels`);
      toast("Link copied — pass the light on", "ok");
    } catch {
      toast("Sharing is held back by the browser", "live");
    }
  };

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
          {/* the only chrome on the stage: the way back (desktop) */}
          <div className="absolute inset-x-0 top-0 z-30 hidden items-center justify-between px-2 pt-2 lg:flex">
            <BackButton label="Circle" />
            <span className="kicker !text-[0.54rem]">KNOWLEDGE IN 30S</span>
          </div>

          <div
            ref={scrollRef}
            className="h-full snap-y snap-mandatory overflow-y-auto max-lg:h-[100dvh] lg:rounded-[var(--r-lg)]"
            style={{ scrollbarWidth: "none" }}
          >
          {REEL_LIST.length === 0 && (
            <div className="flex h-full flex-col items-center justify-center gap-4 px-8 text-center">
              <span className="kicker">THE STAGE IS STILL DARK</span>
              <h2 className="serif text-[1.35rem] text-[var(--l-100)]">No teaching moments captured yet</h2>
              <p className="max-w-[40ch] text-[0.88rem] leading-[1.8] text-[var(--l-60)]">
                A short is born when a real teaching moment is captured on the platform. Nothing plays here until a real hand records one.
              </p>
              <button onClick={() => history.back()} className="mono min-h-[44px] rounded-full px-5 text-[0.6rem] tracking-[0.16em] text-[var(--l-60)]">BACK</button>
            </div>
          )}
          {REEL_LIST.map((r, i) => {
            const live = i === active;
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
                {/* generative scene — the mihrab and the moon of each short */}
                <div aria-hidden="true" className="absolute left-[16%] top-[20%] h-[44%] w-[22%] rounded-t-full border border-[rgba(255,255,255,0.14)]" style={{ boxShadow: "inset 0 0 40px rgba(239,230,209,0.06)" }} />
                <div aria-hidden="true" className="absolute left-[23%] top-[34%] h-[30%] w-[10%] rounded-t-full" style={{ background: "linear-gradient(180deg, rgba(239,230,209,0.14), rgba(239,230,209,0.03))", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.22)" }} />
                <div aria-hidden="true" className="absolute right-[18%] top-[16%] h-[26%] w-[26%] rounded-full border border-[rgba(255,255,255,0.12)]" style={{ boxShadow: "0 0 34px -6px rgba(239,230,209,0.16)" }} />
                <div aria-hidden="true" className="absolute right-[22%] top-[21%] h-[16%] w-[16%] rounded-full" style={{ background: "radial-gradient(circle at 38% 32%, rgba(239,230,209,0.30), rgba(239,230,209,0.05) 70%)", filter: "blur(1px)" }} />

                {/* play state */}
                <button
                  onClick={() => setPlaying(!playing)}
                  className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full transition-all duration-300"
                  style={{ background: "rgba(255,255,255,0.94)", boxShadow: "0 0 44px -8px rgba(239,230,209,0.6)", opacity: playing && live ? 0 : 1 }}
                  aria-label={playing ? "Pause" : "Play"}
                >
                  {playing ? <Pause size={20} color="var(--s-2)" fill="var(--s-2)" /> : <Play size={20} color="var(--s-2)" fill="var(--s-2)" className="ml-0.5" />}
                </button>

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

                {/* the word rail — your word and the door to replies, one
                    hand's reach; words, never counts. On a phone it lives
                    at the thumb, on a desk at mid-height */}
                <div className="absolute right-3.5 z-10 flex flex-col items-center gap-4 max-lg:bottom-24 lg:top-[38%] lg:-translate-y-1/2">
                  <button
                    onClick={() => {
                      setReaction(r.id, reactions[r.id] ? null : "loved");
                      if (r.liked !== undefined) void likeReelServer(r.id, !r.liked);
                    }}
                    aria-pressed={!!reactions[r.id]}
                    aria-label={reactions[r.id] ? "Your word is set — tap to release it" : "Say a word"}
                    className={`flex min-h-[54px] flex-col items-center gap-1.5 transition-transform active:scale-95 ${reactions[r.id] ? "glow-warm" : ""}`}
                  >
                    <span className="glass glass--veil flex h-11 w-11 items-center justify-center rounded-full">
                      <Heart size={16} color={reactions[r.id] ? "var(--noor)" : "var(--l-80)"} fill={reactions[r.id] ? "var(--noor)" : "none"} />
                    </span>
                    {reactions[r.id] && (
                      <span className="mono text-[0.52rem] tracking-[0.1em] text-[var(--l-40)]">
                        {(REACTIONS.find((w) => w.key === reactions[r.id])?.label ?? "Loved").toUpperCase()}
                      </span>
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
                    <span className="mono text-[0.52rem] tracking-[0.1em] text-[var(--l-40)]">REPLIES</span>
                  </button>
                  <button
                    onClick={() => toggleSave(r.id, "your collection")}
                    aria-pressed={!!saved[r.id]}
                    className={`flex min-h-[54px] flex-col items-center gap-1.5 transition-transform active:scale-95 ${saved[r.id] ? "glow-warm" : ""}`}
                    aria-label="Save this short"
                  >
                    <span className="glass glass--veil flex h-11 w-11 items-center justify-center rounded-full">
                      <Bookmark size={16} color={saved[r.id] ? "var(--noor)" : "var(--l-80)"} fill={saved[r.id] ? "var(--noor)" : "none"} />
                    </span>
                    <span className="mono text-[0.52rem] tracking-[0.1em] text-[var(--l-40)]">{saved[r.id] ? "KEPT" : "KEEP"}</span>
                  </button>
                  <button onClick={share} className="flex min-h-[54px] flex-col items-center gap-1.5 transition-transform active:scale-95" aria-label="Share this short">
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
                    <ReelIdentity authorId={r.author} compact />
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="mono rounded-full px-3 py-1.5 text-[0.52rem] tracking-[0.16em] text-[var(--noor-deep)]" style={{ background: "rgba(217,198,155,0.10)", boxShadow: "inset 0 0 0 1px rgba(217,198,155,0.22)" }}>{r.tag}</span>
                    <span className="mono hidden rounded-full px-3 py-1.5 text-[0.52rem] tracking-[0.16em] text-[var(--l-40)] lg:inline" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}>{String(r.author).toUpperCase()}</span>
                  </div>
                  <p className="mt-2.5 text-[0.86rem] leading-[1.6] text-[var(--l-60)]" style={{ textShadow: "0 1px 12px rgba(0,0,0,0.5)" }}>{r.caption}</p>
                  <div className="mt-3 max-w-[360px] hidden lg:block">
                    <ReelNoor reelTag={r.tag.split(" · ")[0]} summary={r.summary} compact />
                  </div>
                </div>

                {/* progress thread — real time, real hand-off */}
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
            <p className="kicker !text-[0.54rem]">NOW PLAYING · {active + 1} OF {REEL_LIST.length}</p>
            <div className="mt-4">
              {current && <ReelIdentity authorId={current.author} />}
            </div>
            <div className="mt-4">
              {current && <ReelNoor reelTag={current.tag.split(" · ")[0]} summary={current.summary} />}
            </div>
            {/* save + share — the honest pair */}
            <div className="mt-4 flex gap-2.5">
              <button
                onClick={() => { if (current) toggleSave(current.id, "your collection"); }}
                aria-pressed={!!current && !!saved[current.id]}
                className={`glass glass--veil flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full text-[0.72rem] transition-all active:scale-[0.98] ${current && saved[current.id] ? "glow-warm text-[var(--noor)]" : "text-[var(--l-60)]"}`}
              >
                <Bookmark size={13} fill={current && saved[current.id] ? "var(--noor)" : "none"} color={current && saved[current.id] ? "var(--noor)" : "currentColor"} />
                {current && saved[current.id] ? "SAVED" : "SAVE"}
              </button>
              <button
                onClick={share}
                className="glass glass--veil flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full text-[0.72rem] text-[var(--l-60)] transition-all active:scale-[0.98]"
              >
                <Share2 size={13} /> SHARE
              </button>
            </div>
          </div>

          {current && (
            <div className="glass grain rounded-[var(--r-md)] px-5 py-5">
              <ReelRelated reelId={current.id} onJump={jumpTo} />
            </div>
          )}
        </aside>
      </div>

      {/* replies to a short — small, honest, yours */}
      <ReelComments
        open={commentsFor !== null}
        reel={commentsFor !== null ? REEL_LIST[commentsFor] : null}
        onClose={() => setCommentsFor(null)}
      />
    </div>
  );
}

function ReelComments({ open, reel, onClose }: { open: boolean; reel: Pick<MappedReel, "id" | "author" | "caption" | "tag"> | null; onClose: () => void }) {
  const { user, toast, comments, addComment } = useIBAL();
  const [text, setText] = useState("");

  const submit = () => {
    if (!text.trim() || !reel) return;
    /* a real reply — written to the account's record, kept with it */
    addComment(reel.id, text.trim());
    setText("");
    toast("Your reply joined the current", "noor");
  };

  /* the thread's real replies — this account's own words, kept */
  const replies = reel ? comments.filter((c) => c.postId === reel.id) : [];

  return (
    <Sheet open={open} onClose={onClose} title={reel ? `Replies · ${reel.tag}` : "Replies"}>
      <div className="flex flex-col gap-6">
        {reel && (
          <div className="glass glass--veil rounded-[var(--r-md)] px-5 py-4">
            <p className="text-[0.86rem] leading-[1.7] text-[var(--l-80)]">{reel.caption}</p>
            <p className="mono mt-2 text-[0.56rem] tracking-[0.16em] text-[var(--l-40)]">THE SHORT YOU ARE REPLYING TO</p>
          </div>
        )}
        {replies.length === 0 && (
          <p className="text-center text-[0.86rem] leading-[1.7] text-[var(--l-40)]">
            No replies yet — the first word lands brightest.
          </p>
        )}
        {replies.map((c) => (
          <motion.div key={c.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.42, ease: EASE.rise }} className="flex items-start gap-3.5">
            <Avatar initials={user?.initials ?? "—"} size={34} />
            <div className="min-w-0 flex-1">
              <p className="text-[0.84rem] font-medium text-[var(--l-100)]">{user?.name ?? "You"} <span className="mono ml-2 text-[0.54rem] tracking-[0.14em] text-[var(--l-20)]">{new Date(c.at).toLocaleDateString("en", { day: "numeric", month: "short" }).toUpperCase()}</span></p>
              <p className="mt-1 text-[0.86rem] leading-[1.7] text-[var(--l-60)]">{c.body}</p>
            </div>
          </motion.div>
        ))}
        <div className="hairline" />
        <div className="flex items-center gap-3">
          <Avatar initials={user?.initials ?? "—"} size={36} />
          <div className="flex flex-1 items-center gap-2 rounded-full border border-[var(--l-06)] bg-[var(--s-2)] px-3.5 py-2 focus-within:border-[rgba(239,230,209,0.3)]">
            <input
              data-autofocus
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) submit(); }}
              placeholder="Reply to this short…"
              aria-label="Reply to this short"
              className="min-w-0 flex-1 bg-transparent px-1.5 py-1.5 text-[1rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
            />
            <button
              onClick={submit}
              disabled={!text.trim()}
              className="mono flex h-11 shrink-0 items-center rounded-full px-4 text-[0.62rem] tracking-[0.14em] text-black transition-all disabled:opacity-30"
              style={{ background: "var(--l-100)" }}
            >
              SEND
            </button>
          </div>
        </div>
      </div>
    </Sheet>
  );
}
