"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Bookmark, Heart, MessageCircle, Pause, Play, Share2 } from "lucide-react";
import { useIBAL } from "@/lib/store";
import { Avatar } from "@/components/ui/controls";
import { BackButton } from "@/components/app/kit";
import { PEOPLE, REELS } from "@/lib/data";

/* ============================================================
   SHORTS — knowledge in thirty seconds.
   Vertical currents of light; each one its own ambient room.
   ============================================================ */

export default function ReelsScreen() {
  const { likes, toggleLike, saved, toggleSave } = useIBAL();
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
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

  return (
    <div className="pt-1">
      <div className="mb-4 flex items-center justify-between">
        <BackButton />
        <span className="kicker">SHORTS · KNOWLEDGE IN 30S</span>
      </div>

      <div
        ref={scrollRef}
        className="h-[calc(100vh-190px)] snap-y snap-mandatory overflow-y-auto rounded-[var(--r-lg)]"
        style={{ scrollbarWidth: "none" }}
      >
        {REELS.map((r, i) => {
          const person = PEOPLE[r.author];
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
              <div className="absolute left-[16%] top-[20%] h-[44%] w-[22%] rounded-t-full border border-[rgba(255,255,255,0.08)]" />
              <div className="absolute left-[23%] top-[34%] h-[30%] w-[10%] rounded-t-full bg-[var(--s-3)]" style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.14)" }} />
              <div className="absolute right-[18%] top-[16%] h-[26%] w-[26%] rounded-full border border-[rgba(255,255,255,0.06)]" />

              {/* play state */}
              <button
                onClick={() => setPlaying(!playing)}
                className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full transition-all duration-300"
                style={{ background: "rgba(255,255,255,0.94)", boxShadow: "0 0 44px -8px rgba(239,230,209,0.6)", opacity: playing && live ? 0 : 1 }}
                aria-label={playing ? "Pause" : "Play"}
              >
                {playing ? <Pause size={20} color="#000" fill="#000" /> : <Play size={20} color="#000" fill="#000" className="ml-0.5" />}
              </button>

              {/* right rail of actions */}
              <div className="absolute bottom-28 right-4 flex flex-col items-center gap-5">
                {[
                  { icon: Heart, label: String(r.likes + (liked ? 1 : 0)), on: liked, act: () => toggleLike(r.id), fill: true },
                  { icon: MessageCircle, label: String(r.comments), on: false, act: () => {} },
                  { icon: Bookmark, label: isSaved ? "Saved" : "Save", on: isSaved, act: () => toggleSave(r.id, "your collection") },
                  { icon: Share2, label: "Share", on: false, act: () => {} },
                ].map((a, j) => (
                  <button key={j} onClick={a.act} className="flex flex-col items-center gap-1.5" aria-label={a.label}>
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

              {/* progress thread */}
              <div className="absolute inset-x-6 top-4 h-[2px] rounded-full bg-[rgba(255,255,255,0.12)]">
                <motion.div
                  key={`${r.id}-${playing}`}
                  animate={{ width: playing && live ? "100%" : "38%" }}
                  transition={{ duration: playing && live ? 28 : 0.6, ease: "linear" }}
                  className="h-full rounded-full"
                  style={{ background: "linear-gradient(90deg, rgba(239,230,209,0.4), rgba(239,230,209,0.95))", boxShadow: "0 0 10px rgba(239,230,209,0.5)" }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
