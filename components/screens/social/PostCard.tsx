"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { BadgeCheck, Bookmark, Check, Heart, MessageCircle, MoreHorizontal, Music2, Send, Share2 } from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { Avatar } from "@/components/ui/controls";
import { Chip, Sheet } from "@/components/app/kit";
import { COMMENTS, PEOPLE, type Post } from "@/lib/data";

/* ============================================================
   POST CARD — a voice at rest. Media is generated light,
   never an imported image. Actions answer with motion.
   ============================================================ */

export default function PostCard({ post, onProfile }: { post: Post; onProfile?: (id: string) => void }) {
  const { likes, toggleLike, saved, toggleSave } = useIBAL();
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [shared, setShared] = useState(false);
  const person = PEOPLE[post.author];
  const liked = !!likes[post.id];
  const isSaved = !!saved[post.id];
  const likeCount = post.likes + (liked ? 1 : 0);

  return (
    <>
      <article className="glass grain relative overflow-hidden rounded-[var(--r-lg)] p-6">
        <header className="flex items-start justify-between gap-4">
          <button onClick={() => onProfile?.(post.author)} className="flex items-center gap-3.5 text-left">
            <Avatar initials={person.initials} size={42} tone={person.verified ? "noor" : "default"} />
            <div>
              <p className="flex items-center gap-2 text-[0.92rem] font-medium text-[var(--l-100)]">
                {person.name}
                {person.verified && <BadgeCheck size={14} color="var(--noor)" />}
              </p>
              <p className="mono mt-1 text-[0.58rem] tracking-[0.14em] text-[var(--l-20)]">
                {post.time} AGO {post.tag ? `· #${post.tag.toUpperCase()}` : ""}
              </p>
            </div>
          </button>
          <button className="rounded-full p-2 text-[var(--l-20)] transition-colors hover:text-[var(--l-60)]" aria-label="More">
            <MoreHorizontal size={16} />
          </button>
        </header>

        <p className="mt-4 max-w-[62ch] text-[0.94rem] leading-[1.8] text-[var(--l-80)]">{post.body}</p>

        {post.media?.kind === "audio" && <AudioAttachment />}
        {post.media?.kind === "art" && (
          <div className="mt-4 overflow-hidden rounded-[var(--r-md)]">
            <div className="relative h-44 w-full">
              <PostArt seed={post.media.seed} />
              <span className="mono absolute bottom-3 left-3.5 rounded-md bg-black/45 px-3 py-1.5 text-[0.56rem] tracking-[0.14em] text-[var(--l-80)] backdrop-blur-sm">
                {post.media.label?.toUpperCase()}
              </span>
            </div>
          </div>
        )}
        {post.media?.kind === "verse" && (
          <div className="mt-4 flex items-center justify-between rounded-[var(--r-md)] px-5 py-6" style={{ background: "linear-gradient(180deg, rgba(239,230,209,0.06), rgba(239,230,209,0.015))", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.14)" }}>
            <p className="ar text-[1.5rem] text-[var(--l-100)]">{post.media.ar}</p>
            <span className="mono text-[0.56rem] tracking-[0.14em] text-[var(--l-20)]">{post.media.label?.toUpperCase()}</span>
          </div>
        )}
        {post.lessonRef && (
          <button className="glass glass--veil mt-4 flex w-full items-center gap-3.5 rounded-[var(--r-sm)] px-4.5 py-3.5 text-left transition-colors hover:bg-[rgba(255,255,255,0.05)]">
            <span className="flex h-8 w-8 items-center justify-center rounded-full" style={{ background: "var(--s-4)" }}>
              <MessageCircle size={13} color="var(--noor)" />
            </span>
            <span className="mono flex-1 text-[0.62rem] tracking-[0.14em] text-[var(--l-60)]">ATTACHED: OPEN THE LESSON THIS POST DRAWS FROM</span>
            <span className="text-[0.7rem] text-[var(--noor)]">→</span>
          </button>
        )}

        <footer className="mt-5 flex items-center gap-2.5">
          <button
            onClick={() => toggleLike(post.id)}
            className={`glass glass--veil flex items-center gap-2.5 rounded-full px-4 py-2 transition-all duration-300 hover:bg-[rgba(255,255,255,0.06)] ${liked ? "glow-warm" : ""}`}
            aria-label="Like"
          >
            <motion.span animate={liked ? { scale: [1, 1.35, 1] } : { scale: 1 }} transition={{ duration: 0.4, ease: EASE.breathe }}>
              <Heart size={14} color={liked ? "var(--noor)" : "var(--l-60)"} fill={liked ? "var(--noor)" : "none"} />
            </motion.span>
            <span className="mono text-[0.64rem] text-[var(--l-60)]">{likeCount}</span>
          </button>
          <button
            onClick={() => setCommentsOpen(true)}
            className="glass glass--veil flex items-center gap-2.5 rounded-full px-4 py-2 transition-colors hover:bg-[rgba(255,255,255,0.06)]"
            aria-label="Comments"
          >
            <MessageCircle size={14} color="var(--l-60)" />
            <span className="mono text-[0.64rem] text-[var(--l-60)]">{post.comments}</span>
          </button>
          <button
            onClick={() => toggleSave(post.id, "your collection")}
            className={`glass glass--veil flex items-center rounded-full px-4 py-2 transition-colors hover:bg-[rgba(255,255,255,0.06)] ${isSaved ? "glow-warm" : ""}`}
            aria-label="Save"
          >
            <Bookmark size={14} color={isSaved ? "var(--noor)" : "var(--l-60)"} fill={isSaved ? "var(--noor)" : "none"} />
          </button>
          <button
            onClick={() => { setShared(true); setTimeout(() => setShared(false), 1600); }}
            className="glass glass--veil flex items-center rounded-full px-4 py-2 transition-colors hover:bg-[rgba(255,255,255,0.06)]"
            aria-label="Share"
          >
            {shared ? <Check size={14} color="var(--ok)" /> : <Share2 size={14} color="var(--l-60)" />}
          </button>
          <span className="mono ml-auto hidden text-[0.56rem] tracking-[0.14em] text-[var(--l-20)] sm:block">NOOR NOTES · SOURCES CITED</span>
        </footer>
      </article>

      <CommentsSheet open={commentsOpen} onClose={() => setCommentsOpen(false)} post={post} />
    </>
  );
}

/* ---- generated post art ---------------------------------------- */

function PostArt({ seed }: { seed: string }) {
  return (
    <div
      className="absolute inset-0"
      style={{
        background:
          "radial-gradient(55% 65% at 30% 28%, rgba(239,230,209,0.15), transparent 68%), radial-gradient(45% 55% at 80% 82%, rgba(183,169,216,0.08), transparent 70%), linear-gradient(180deg, var(--s-3), var(--s-void))",
      }}
    >
      <div className="grain absolute inset-0" />
      <div className="absolute left-[14%] top-[22%] h-[52%] w-[22%] rounded-t-full border border-[rgba(255,255,255,0.08)]" />
      <div className="absolute left-[21%] top-[36%] h-[38%] w-[11%] rounded-t-full bg-[var(--s-3)]" style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.14)" }} />
      <div className="absolute right-[20%] top-[18%] h-[30%] w-[30%] rounded-full border border-[rgba(255,255,255,0.06)]" />
      <div className="absolute right-[30%] top-[26%] h-1.5 w-1.5 rounded-full" style={{ background: "var(--noor)", boxShadow: "0 0 12px rgba(239,230,209,0.8)" }} />
    </div>
  );
}

/* ---- audio attachment ------------------------------------------ */

function AudioAttachment() {
  const [playing, setPlaying] = useState(false);
  const bars = [3, 7, 5, 9, 6, 11, 8, 5, 10, 7, 4, 8, 6, 3, 7, 9, 5, 4, 8, 6, 3, 5, 7, 4];
  return (
    <div className="mt-4 flex items-center gap-4 rounded-[var(--r-sm)] bg-[var(--s-2)] px-4.5 py-3.5" style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.07)" }}>
      <button
        onClick={() => setPlaying(!playing)}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-transform duration-300 hover:scale-105"
        style={{ background: "var(--l-100)", boxShadow: "0 0 18px -4px rgba(239,230,209,0.5)" }}
        aria-label="Play reflection"
      >
        <Music2 size={13} color="#000" />
      </button>
      <div className="flex h-8 flex-1 items-center gap-[3px]">
        {bars.map((h, i) => (
          <motion.span
            key={i}
            animate={playing ? { scaleY: [1, 1.5, 1] } : { scaleY: 1 }}
            transition={{ duration: 0.9 + (i % 4) * 0.12, repeat: playing ? Infinity : 0, ease: "easeInOut", delay: i * 0.03 }}
            className="w-[3px] rounded-full"
            style={{
              height: h * 2.4,
              background: i < 9 ? "rgba(239,230,209,0.85)" : "rgba(255,255,255,0.16)",
              boxShadow: i < 9 ? "0 0 8px rgba(239,230,209,0.35)" : "none",
            }}
          />
        ))}
      </div>
      <span className="mono text-[0.62rem] text-[var(--l-20)]">0:48</span>
    </div>
  );
}

/* ---- comments sheet --------------------------------------------- */

function CommentsSheet({ open, onClose, post }: { open: boolean; onClose: () => void; post: Post }) {
  const { user, toast, setNoorOpen } = useIBAL();
  const [text, setText] = useState("");
  const [drafting, setDrafting] = useState(false);

  const submit = () => {
    if (!text.trim()) return;
    setText("");
    toast("Your reply joined the conversation", "noor");
  };

  return (
    <Sheet open={open} onClose={onClose} title="Conversation">
      <div className="flex flex-col gap-6">
        {COMMENTS.map((c, i) => (
          <motion.div
            key={c.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06, duration: DUR.glide, ease: EASE.rise }}
            className="flex gap-4"
          >
            <Avatar initials={PEOPLE[c.author].initials} size={36} />
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-baseline gap-x-3">
                <span className="text-[0.86rem] font-medium text-[var(--l-100)]">{PEOPLE[c.author].name}</span>
                <span className="mono text-[0.56rem] tracking-[0.16em] text-[var(--l-20)]">{c.time}</span>
              </p>
              <p className="mt-1.5 max-w-[60ch] text-[0.86rem] leading-[1.7] text-[var(--l-60)]">{c.body}</p>
              <div className="mt-2.5 flex items-center gap-5">
                <button className="mono flex items-center gap-2 text-[0.62rem] tracking-[0.12em] text-[var(--l-20)] transition-colors hover:text-[var(--noor)]">
                  <Heart size={12} /> {c.likes}
                </button>
                <button className="mono text-[0.62rem] tracking-[0.12em] text-[var(--l-20)] transition-colors hover:text-[var(--l-100)]">REPLY</button>
              </div>
            </div>
          </motion.div>
        ))}

        <div className="hairline" />
        <div className="flex items-center gap-3">
          <Chip tone="noor">NOOR</Chip>
          <button
            onClick={() => { setDrafting(true); setTimeout(() => setDrafting(false), 1400); }}
            className="mono text-[0.6rem] tracking-[0.14em] text-[var(--l-40)] transition-colors hover:text-[var(--noor)]"
          >
            {drafting ? "DRAFTING…" : "DRAFT A REPLY WITH NOOR"}
          </button>
        </div>

        <div className="flex items-center gap-4">
          <Avatar initials={user?.initials ?? "—"} size={36} />
          <div className="flex flex-1 items-center gap-3 rounded-full border border-[var(--l-06)] bg-[var(--s-2)] px-5 py-3 transition-colors duration-300 focus-within:border-[rgba(239,230,209,0.3)]" style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.06)" }}>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submit()}
              placeholder="Write with light…"
              className="min-w-0 flex-1 bg-transparent text-[0.86rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
            />
            <Send size={14} color={text.trim() ? "var(--noor)" : "var(--l-20)"} onClick={submit} className="shrink-0 cursor-pointer" />
          </div>
        </div>
        <button
          onClick={() => { onClose(); setNoorOpen(true); }}
          className="mono w-full text-center text-[0.6rem] tracking-[0.16em] text-[var(--l-20)] transition-colors hover:text-[var(--noor)]"
        >
          OPEN THE FULL NOOR ROOM
        </button>
      </div>
    </Sheet>
  );
}
