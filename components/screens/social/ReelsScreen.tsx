"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bookmark, Heart, MessageCircle, Pause, Play, Share2 } from "lucide-react";
import { useIBAL } from "@/lib/store";
import { Avatar } from "@/components/ui/controls";
import { BackButton, Sheet } from "@/components/app/kit";
import { PEOPLE, REELS } from "@/lib/data";
import { DUR, EASE } from "@/lib/motion";

/* ============================================================
   SHORTS — knowledge in thirty seconds.
   Vertical currents of light; each one its own ambient room.
   The thread is honest: it fills in real time and hands you
   to the next short when its light is spent.
   ============================================================ */

const REEL_SECONDS = 28;

export default function ReelsScreen() {
  const { likes, toggleLike, saved, toggleSave, toast } = useIBAL();
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [commentsFor, setCommentsFor] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  /* snap-scroll drives which reel owns the light */
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => {
      const i = Math.round(el.scrollTop / el.clientHeight);
      setActive(Math.min(REELS.length - 1, Math.max(0, i)));
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => { setProgress(0); }, [active]);

  /* the thread breathes in real time; spent light hands you onward */
  useEffect(() => {
    if (!playing || commentsFor !== null) return;
    const t = setInterval(() => setProgress((p) => Math.min(100, p + 100 / (REEL_SECONDS * 10))), 100);
    return () => clearInterval(t);
  }, [playing, commentsFor]);

  useEffect(() => {
    if (progress >= 100 && active < REELS.length - 1) {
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

  return (
    <div className="pt-1">
      <div className="mb-4 flex items-center justify-between">
        <BackButton />
        <span className="kicker">SHORTS · KNOWLEDGE IN 30S</span>
      </div>

      <div
        ref={scrollRef}
        className="h-[calc(100vh-190px)] snap-y snap-mandatory overflow-y-auto rounded-[var(--r-lg)] lg:h-[calc(100vh-140px)]"
        style={{ scrollbarWidth: "none" }}
      >
        {REELS.map((r, i) => {
          const person = PEOPLE[r.author] ?? { name: r.author, initials: r.author.slice(0, 2).toUpperCase() };
          const liked = !!likes[r.id];
          const isSaved = !!saved[r.id];
          const live = i === active;
          return (
            <div key={r.id} className="relative h-full w-full snap-start overflow-hidden">
              {/* the reel's own ambient — each short holds its light */}
              <div
                className="absolute inset-0"
                style={{
                  background: `radial-gradient(58% 66% at ${30 + i * 14}% 30%, rgba(239,230,209,${live ? 0.16 : 0.08}), transparent 66%), radial-gradient(46% 56% at 78% 84%, rgba(183,169,216,0.10), transparent 70%), linear-gradient(180deg, var(--s-3), var(--s-void))`,
                  transition: "opacity 0.6s ease",
                }}
              />
              <div className="grain absolute inset-0" />
              {/* generative scene */}
              <div aria-hidden="true" className="absolute left-[16%] top-[20%] h-[44%] w-[22%] rounded-t-full border border-[rgba(255,255,255,0.08)]" />
              <div aria-hidden="true" className="absolute left-[23%] top-[34%] h-[30%] w-[10%] rounded-t-full bg-[var(--s-3)]" style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.14)" }} />
              <div aria-hidden="true" className="absolute right-[18%] top-[16%] h-[26%] w-[26%] rounded-full border border-[rgba(255,255,255,0.06)]" />

              {/* play state */}
              <button
                onClick={() => setPlaying(!playing)}
                className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full transition-all duration-300"
                style={{ background: "rgba(255,255,255,0.94)", boxShadow: "0 0 44px -8px rgba(239,230,209,0.6)", opacity: playing && live ? 0 : 1 }}
                aria-label={playing ? "Pause" : "Play"}
              >
                {playing ? <Pause size={20} color="var(--s-2)" fill="var(--s-2)" /> : <Play size={20} color="var(--s-2)" fill="var(--s-2)" className="ml-0.5" />}
              </button>

              {/* right rail of actions */}
              <div className="absolute bottom-24 right-4 flex flex-col items-center gap-4 sm:bottom-28">
                {[
                  { icon: Heart, label: String(r.likes + (liked ? 1 : 0)), on: liked, act: () => toggleLike(r.id), fill: true, pressed: liked },
                  { icon: MessageCircle, label: String(r.comments), on: false, act: () => setCommentsFor(i), fill: false, pressed: false },
                  { icon: Bookmark, label: isSaved ? "Saved" : "Save", on: isSaved, act: () => toggleSave(r.id, "your collection"), fill: true, pressed: isSaved },
                  { icon: Share2, label: "Share", on: false, act: share, fill: false, pressed: false },
                ].map((a, j) => (
                  <button key={j} onClick={a.act} className="flex min-h-[52px] flex-col items-center gap-1.5 active:scale-95 transition-transform" aria-label={a.label} aria-pressed={a.pressed}>
                    <span className={`glass glass--veil flex h-11 w-11 items-center justify-center rounded-full ${a.on ? "glow-warm" : ""}`}>
                      <a.icon size={16} color={a.on ? "var(--noor)" : "var(--l-80)"} fill={a.fill && a.on ? "var(--noor)" : "none"} />
                    </span>
                    <span className="mono text-[0.52rem] tracking-[0.1em] text-[var(--l-40)]">{a.label.toUpperCase()}</span>
                  </button>
                ))}
              </div>

              {/* caption block */}
              <div className="absolute inset-x-4 bottom-6 flex items-end gap-3.5 pr-20">
                <Avatar initials={person.initials} size={40} tone="noor" />
                <div className="min-w-0 flex-1">
                  <p className="text-[0.88rem] font-medium text-[var(--l-100)]">{person.name}</p>
                  <p className="mono mt-1 text-[0.56rem] tracking-[0.16em] text-[var(--noor-deep)]">{r.tag}</p>
                  <p className="mt-2 text-[0.84rem] leading-[1.6] text-[var(--l-60)]">{r.caption}</p>
                </div>
              </div>

              {/* progress thread — real time, real hand-off */}
              <div className="absolute inset-x-6 top-4 h-[2px] rounded-full bg-[rgba(255,255,255,0.12)]">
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

      {/* replies to a short — small, honest, yours */}
      <ReelComments
        open={commentsFor !== null}
        reel={commentsFor !== null ? REELS[commentsFor] : null}
        onClose={() => setCommentsFor(null)}
      />
    </div>
  );
}

type ReelComment = { id: string; author: string; time: string; body: string };

function ReelComments({ open, reel, onClose }: { open: boolean; reel: (typeof REELS)[number] | null; onClose: () => void }) {
  const { user, toast } = useIBAL();
  const [mine, setMine] = useState<Record<string, ReelComment[]>>({});
  const [text, setText] = useState("");

  const submit = () => {
    if (!text.trim() || !reel) return;
    setMine((m) => ({
      ...m,
      [reel.id]: [
        { id: `me-${Date.now()}`, author: "me", time: "now", body: text.trim() },
        ...(m[reel.id] ?? []),
      ],
    }));
    setText("");
    toast("Your reply joined the current", "noor");
  };

  const replies = reel ? mine[reel.id] ?? [] : [];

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
          <motion.div key={c.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: DUR.glide, ease: EASE.rise }} className="flex items-start gap-3.5">
            <Avatar initials={user?.initials ?? "—"} size={34} />
            <div className="min-w-0 flex-1">
              <p className="text-[0.84rem] font-medium text-[var(--l-100)]">{user?.name ?? "You"} <span className="mono ml-2 text-[0.54rem] tracking-[0.14em] text-[var(--l-20)]">JUST NOW</span></p>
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
