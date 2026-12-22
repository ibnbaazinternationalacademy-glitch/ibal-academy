"use client";

import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { BadgeCheck, Bookmark, Check, ChevronDown, Heart, MessageCircle, MoreHorizontal, Music2, Send, Share2, X } from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { Avatar, Chip } from "@/components/ui/controls";
import { Sheet } from "@/components/app/kit";
import ReactionBar, { type ReactionKey } from "@/components/lumen/ReactionBar";
import { COMMENTS, PEOPLE, type Post } from "@/lib/data";

/* ============================================================
   POST CARD — a voice at rest. Media is generated light,
   never an imported image. Actions answer with motion.
   Every control does what it says: the lesson opens, the
   link copies, the reply joins the thread. Double-tap the
   art and it answers with a heart of light.
   ============================================================ */

export default function PostCard({ post, onProfile }: { post: Post; onProfile?: (id: string) => void }) {
  const { saved, toggleSave, reactions, setReaction, go, toast, user } = useIBAL();
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [shared, setShared] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mediaBurst, setMediaBurst] = useState(0);
  const lastTap = useRef(0);
  const reduce = useReducedMotion();

  const isMe = post.author === "me";
  const person = isMe
    ? { name: user?.name ?? "You", initials: user?.initials ?? "—", verified: false }
    : PEOPLE[post.author] ?? { name: post.author, initials: post.author.slice(0, 2).toUpperCase(), verified: false };

  const isSaved = !!saved[post.id];
  const myReaction = (reactions[post.id] as ReactionKey | undefined) ?? null;

  const share = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/#/social`);
      setShared(true);
      toast("Link copied — the light travels with you", "ok");
      setTimeout(() => setShared(false), 1600);
    } catch {
      toast("Sharing is held back by the browser", "live");
    }
  };

  /* double-tap on media — the heart answers where the eye already is */
  const tapMedia = () => {
    const now = Date.now();
    if (now - lastTap.current < 340) {
      setMediaBurst((b) => b + 1);
      if (!myReaction) setReaction(post.id, "loved");
      lastTap.current = 0;
    } else lastTap.current = now;
  };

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
              <p className="mono mt-1 text-[0.58rem] tracking-[0.14em] text-[var(--l-40)]">
                {post.time === "NOW" ? "JUST NOW" : `${post.time} AGO`} {post.tag ? `· #${post.tag.toUpperCase()}` : ""}
              </p>
            </div>
          </button>
          <div className="relative">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--l-20)] transition-colors hover:bg-[rgba(255,255,255,0.05)] hover:text-[var(--l-60)]"
              aria-label="More options"
              aria-expanded={menuOpen}
            >
              <MoreHorizontal size={16} />
            </button>
            {menuOpen && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: DUR.instant, ease: EASE.swift }}
                className="glass glass--prism absolute right-0 top-11 z-10 w-[190px] overflow-hidden rounded-[var(--r-sm)] py-1.5"
                role="menu"
              >
                <MenuItem label="Copy link" onClick={() => { setMenuOpen(false); share(); }} />
                <MenuItem label={isSaved ? "Remove from saved" : "Save post"} onClick={() => { setMenuOpen(false); toggleSave(post.id, "your collection"); }} />
                <MenuItem label="Not interested" onClick={() => { setMenuOpen(false); toast("Noted — the Circle will quiet this thread", "ok"); }} />
              </motion.div>
            )}
          </div>
        </header>

        <p className="mt-4 max-w-[62ch] text-[0.94rem] leading-[1.8] text-[var(--l-80)]">{post.body}</p>

        {post.media?.kind === "audio" && (
          <div onClick={tapMedia} className="mt-4" title="Double-tap to love">
            <AudioAttachment />
          </div>
        )}
        {post.media?.kind === "art" && (
          <div onClick={tapMedia} className="mt-4 cursor-default overflow-hidden rounded-[var(--r-md)]" title="Double-tap to love">
            <div className="relative h-44 w-full">
              <PostArt seed={post.media.seed} />
              <span className="mono absolute bottom-3 left-3.5 rounded-md bg-black/45 px-3 py-1.5 text-[0.56rem] tracking-[0.14em] text-[var(--l-80)] backdrop-blur-sm">
                {post.media.label?.toUpperCase()}
              </span>
              <MediaBurst k={mediaBurst} reduce={!!reduce} />
            </div>
          </div>
        )}
        {post.media?.kind === "verse" && (
          <div onClick={tapMedia} className="mt-4 cursor-default" title="Double-tap to love">
            <div className="relative flex items-center justify-between rounded-[var(--r-md)] px-5 py-6" style={{ background: "linear-gradient(180deg, rgba(239,230,209,0.06), rgba(239,230,209,0.015))", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.14)" }}>
              <p className="ar text-[1.5rem] text-[var(--l-100)]">{post.media.ar}</p>
              <span className="mono text-[0.56rem] tracking-[0.14em] text-[var(--l-20)]">{post.media.label?.toUpperCase()}</span>
              <MediaBurst k={mediaBurst} reduce={!!reduce} />
            </div>
          </div>
        )}
        {post.lessonRef && (
          <button
            onClick={() => go(`learn/lesson/${post.lessonRef}`)}
            className="glass glass--veil mt-4 flex min-h-[48px] w-full items-center gap-3.5 rounded-[var(--r-sm)] px-4.5 py-3.5 text-left transition-colors hover:bg-[rgba(255,255,255,0.05)]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full" style={{ background: "var(--s-4)" }}>
              <MessageCircle size={13} color="var(--noor)" />
            </span>
            <span className="mono flex-1 text-[0.62rem] tracking-[0.14em] text-[var(--l-60)]">ATTACHED: OPEN THE LESSON THIS POST DRAWS FROM</span>
            <span className="text-[0.7rem] text-[var(--noor)]">→</span>
          </button>
        )}

        <footer className="mt-5 flex items-center gap-2.5">
          <ReactionBar postId={post.id} total={post.likes} mine={myReaction} onReact={(k) => setReaction(post.id, k)} />
          <button
            onClick={() => setCommentsOpen(true)}
            className="glass glass--veil flex min-h-[40px] items-center gap-2.5 rounded-full px-4 transition-colors hover:bg-[rgba(255,255,255,0.06)] active:scale-95"
            aria-label="Comments"
          >
            <MessageCircle size={14} color="var(--l-60)" />
            <span className="mono text-[0.64rem] text-[var(--l-60)]">{post.comments}</span>
          </button>
          <button
            onClick={() => toggleSave(post.id, "your collection")}
            className={`glass glass--veil flex min-h-[40px] w-[44px] items-center justify-center rounded-full transition-colors hover:bg-[rgba(255,255,255,0.06)] active:scale-95 ${isSaved ? "glow-warm" : ""}`}
            aria-label={isSaved ? "Remove from saved" : "Save"}
            aria-pressed={isSaved}
          >
            <Bookmark size={14} color={isSaved ? "var(--noor)" : "var(--l-60)"} fill={isSaved ? "var(--noor)" : "none"} />
          </button>
          <button
            onClick={share}
            className="glass glass--veil flex min-h-[40px] w-[44px] items-center justify-center rounded-full transition-colors hover:bg-[rgba(255,255,255,0.06)] active:scale-95"
            aria-label="Copy link"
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

/* the double-tap answer — one heart of light, rising and fading */
function MediaBurst({ k, reduce }: { k: number; reduce: boolean }) {
  return (
    <AnimatePresence>
      {k > 0 && (
        <motion.span
          key={k}
          initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.4, y: 8 }}
          animate={reduce ? { opacity: [0, 0.9, 0] } : { opacity: [0, 1, 0], scale: [0.4, 1.25, 1], y: [8, -6, -18] }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0.9 : 1.1, ease: EASE.breathe }}
          className="pointer-events-none absolute inset-0 m-auto flex h-16 w-16 items-center justify-center"
          aria-hidden
        >
          <span
            className="flex h-full w-full items-center justify-center rounded-full"
            style={{ background: "rgba(2,2,3,0.35)", boxShadow: "0 0 40px 8px rgba(239,230,209,0.45), inset 0 0 0 1px rgba(239,230,209,0.5)" }}
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill="var(--noor)" style={{ filter: "drop-shadow(0 0 10px rgba(239,230,209,0.8))" }}>
              <path d="M12 21s-7.5-4.7-10-9.2C.6 8.6 2.6 5 6.1 5c2 0 3.6 1.1 4.4 2.7L12 9.5l1.5-1.8C14.3 6.1 15.9 5 17.9 5c3.5 0 5.5 3.6 4.1 6.8C19.5 16.3 12 21 12 21z" />
            </svg>
          </span>
        </motion.span>
      )}
    </AnimatePresence>
  );
}

function MenuItem({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      role="menuitem"
      onClick={onClick}
      className="flex min-h-[40px] w-full items-center px-4 text-left text-[0.82rem] text-[var(--l-60)] transition-colors hover:bg-[rgba(255,255,255,0.05)] hover:text-[var(--l-100)]"
    >
      {label}
    </button>
  );
}

/* ---- generated post art ---------------------------------------- */

function PostArt({ seed }: { seed: string }) {
  return (
    <div
      aria-hidden="true"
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
    <div className="flex items-center gap-4 rounded-[var(--r-sm)] bg-[var(--s-2)] px-4.5 py-3.5" style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.07)" }}>
      <button
        onClick={(e) => { e.stopPropagation(); setPlaying(!playing); }}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-transform duration-300 hover:scale-105 active:scale-95"
        style={{ background: "var(--l-100)", boxShadow: "0 0 18px -4px rgba(239,230,209,0.5)" }}
        aria-label={playing ? "Pause reflection" : "Play reflection"}
        aria-pressed={playing}
      >
        <Music2 size={13} color="var(--s-2)" />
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
      <span className="mono text-[0.62rem] text-[var(--l-40)]">0:48</span>
    </div>
  );
}

/* ---- comments sheet ---------------------------------------------
   The thread belongs to the post: a deterministic slice of the
   hall's voices, each carrying its own small answers, plus
   everything you add. Replies open in place; mentioning sets
   the composer's intention. */

type LiveComment = { id: string; author: string; time: string; body: string; likes: number };

function threadFor(postId: string, mine: LiveComment[]): LiveComment[] {
  let h = 0;
  for (let i = 0; i < postId.length; i++) h = (h * 31 + postId.charCodeAt(i)) >>> 0;
  const start = h % COMMENTS.length;
  const count = 2 + (h % 2); // two or three voices per thread
  const picked: LiveComment[] = Array.from({ length: count }, (_, i) => COMMENTS[(start + i) % COMMENTS.length]);
  return [...mine, ...picked];
}

/* one or two quiet answers under some voices — deterministic, honest */
function repliesFor(commentId: string): LiveComment[] {
  let h = 0;
  for (let i = 0; i < commentId.length; i++) h = (h * 33 + commentId.charCodeAt(i)) >>> 0;
  if (h % 3 === 0) return []; // not every voice gathers replies
  const start = h % COMMENTS.length;
  const count = 1 + (h % 2);
  return Array.from({ length: count }, (_, i) => ({
    ...COMMENTS[(start + i + 1) % COMMENTS.length],
    id: `${commentId}-r${i}`,
  }));
}

function CommentsSheet({ open, onClose, post }: { open: boolean; onClose: () => void; post: Post }) {
  const { user, toast, setNoorOpen } = useIBAL();
  const [text, setText] = useState("");
  const [mine, setMine] = useState<LiveComment[]>([]);
  const [likedComments, setLikedComments] = useState<Record<string, boolean>>({});
  const [replyTo, setReplyTo] = useState<LiveComment | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const inputRef = useRef<HTMLInputElement>(null);

  const thread = useMemo(() => threadFor(post.id, mine), [post.id, mine]);

  const submit = () => {
    if (!text.trim()) return;
    const body = text.trim();
    setMine((m) => [
      { id: `me-${Date.now()}`, author: "me", time: "now", body, likes: 0 },
      ...m,
    ]);
    setText("");
    setReplyTo(null);
    toast(replyTo ? "Your answer joined the thread" : "Your reply joined the conversation", "noor");
  };

  const draftWithNoor = () => {
    const seeds = post.tag
      ? [
          `Jazākum Allāhu khayran — this reached me at the right hour. Saving it beside my notes on ${post.tag}.`,
          "I have read this three times and each pass uncovered a layer. The second point especially — I had never heard it put that way.",
          "Sharing this with my study circle tonight. May it find whoever needs it.",
        ]
      : [
          "This stayed with me all day. Saving it for the next time the path feels dim.",
          "A small light, perfectly timed. Thank you for writing it out.",
        ];
    const pick = seeds[Math.floor(Math.random() * seeds.length)];
    setText(pick);
    inputRef.current?.focus();
  };

  const personOf = (author: string) =>
    author === "me"
      ? { name: user?.name ?? "You", initials: user?.initials ?? "—" }
      : PEOPLE[author] ?? { name: author, initials: author.slice(0, 2).toUpperCase() };

  return (
    <Sheet open={open} onClose={onClose} title="Conversation">
      <div className="flex flex-col gap-6">
        {thread.map((c, i) => {
          const person = personOf(c.author);
          const cLiked = !!likedComments[c.id];
          const replies = c.author === "me" ? [] : repliesFor(c.id);
          const openReplies = !!expanded[c.id];
          return (
            <motion.div
              key={c.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i < mine.length ? 0 : i * 0.06, duration: DUR.glide, ease: EASE.rise }}
              className="flex gap-4"
            >
              <Avatar initials={person.initials} size={36} />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-baseline gap-x-3">
                  <span className="text-[0.86rem] font-medium text-[var(--l-100)]">{person.name}</span>
                  <span className="mono text-[0.56rem] tracking-[0.16em] text-[var(--l-20)]">{c.time === "now" ? "JUST NOW" : c.time.toUpperCase()}</span>
                </p>
                <p className="mt-1.5 max-w-[60ch] text-[0.86rem] leading-[1.7] text-[var(--l-60)]">{c.body}</p>
                <div className="mt-2.5 flex items-center gap-5">
                  <button
                    onClick={() => setLikedComments((s) => ({ ...s, [c.id]: !s[c.id] }))}
                    className={`mono flex min-h-[36px] items-center gap-2 text-[0.62rem] tracking-[0.12em] transition-colors ${cLiked ? "text-[var(--noor)]" : "text-[var(--l-20)] hover:text-[var(--noor)]"}`}
                    aria-label={cLiked ? "Unlike comment" : "Like comment"}
                    aria-pressed={cLiked}
                  >
                    <Heart size={12} fill={cLiked ? "var(--noor)" : "none"} /> {c.likes + (cLiked ? 1 : 0)}
                  </button>
                  <button
                    onClick={() => { setReplyTo(c); setText((t) => (t.startsWith(`@${person.name.split(" ")[0]} `) ? t : `@${person.name.split(" ")[0]} ${t}`)); inputRef.current?.focus(); }}
                    className="mono min-h-[36px] text-[0.62rem] tracking-[0.12em] text-[var(--l-20)] transition-colors hover:text-[var(--l-100)]"
                  >
                    REPLY
                  </button>
                </div>

                {/* the small answers beneath a voice */}
                {replies.length > 0 && (
                  <div className="mt-1">
                    <button
                      onClick={() => setExpanded((s) => ({ ...s, [c.id]: !s[c.id] }))}
                      aria-expanded={openReplies}
                      className="mono flex min-h-[36px] items-center gap-2 text-[0.6rem] tracking-[0.12em] text-[var(--noor-deep)] transition-colors hover:text-[var(--noor)]"
                    >
                      <ChevronDown size={11} className={`transition-transform duration-300 ${openReplies ? "rotate-180" : ""}`} />
                      {openReplies ? "HIDE REPLIES" : `VIEW ${replies.length} ${replies.length === 1 ? "REPLY" : "REPLIES"}`}
                    </button>
                    <AnimatePresence initial={false}>
                      {openReplies && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: DUR.glide, ease: EASE.rise }}
                          className="overflow-hidden"
                        >
                          <div className="ml-1 flex flex-col gap-4 border-l pl-4" style={{ borderColor: "var(--l-06)" }}>
                            {replies.map((r) => {
                              const rp = personOf(r.author);
                              const rLiked = !!likedComments[r.id];
                              return (
                                <div key={r.id} className="flex gap-3">
                                  <Avatar initials={rp.initials} size={28} />
                                  <div className="min-w-0 flex-1">
                                    <p className="flex flex-wrap items-baseline gap-x-3">
                                      <span className="text-[0.8rem] font-medium text-[var(--l-80)]">{rp.name}</span>
                                      <span className="mono text-[0.54rem] tracking-[0.14em] text-[var(--l-20)]">{r.time.toUpperCase()}</span>
                                    </p>
                                    <p className="mt-1 max-w-[56ch] text-[0.82rem] leading-[1.65] text-[var(--l-40)]">{r.body}</p>
                                    <button
                                      onClick={() => setLikedComments((s) => ({ ...s, [r.id]: !s[r.id] }))}
                                      className={`mono mt-1.5 flex min-h-[32px] items-center gap-2 text-[0.58rem] tracking-[0.12em] transition-colors ${rLiked ? "text-[var(--noor)]" : "text-[var(--l-20)] hover:text-[var(--noor)]"}`}
                                      aria-label={rLiked ? "Unlike reply" : "Like reply"}
                                      aria-pressed={rLiked}
                                    >
                                      <Heart size={10} fill={rLiked ? "var(--noor)" : "none"} /> {r.likes + (rLiked ? 1 : 0)}
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}

        <div className="hairline" />
        <div className="flex items-center gap-3">
          <Chip tone="noor">NOOR</Chip>
          <button
            onClick={draftWithNoor}
            className="mono min-h-[40px] text-[0.6rem] tracking-[0.14em] text-[var(--l-40)] transition-colors hover:text-[var(--noor)]"
          >
            DRAFT A REPLY WITH NOOR
          </button>
        </div>

        {/* replying-to intention, removable */}
        {replyTo && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3 rounded-[var(--r-sm)] px-4 py-2.5"
            style={{ background: "linear-gradient(180deg, rgba(239,230,209,0.05), transparent)", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.14)" }}
          >
            <span className="mono flex-1 text-[0.58rem] tracking-[0.12em] text-[var(--l-40)]">
              REPLYING TO {personOf(replyTo.author).name.toUpperCase()}
            </span>
            <button
              onClick={() => { setReplyTo(null); setText((t) => t.replace(/^@\S+\s*/, "")); }}
              className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--l-40)] transition-colors hover:bg-[rgba(255,255,255,0.05)] hover:text-[var(--l-100)]"
              aria-label="Cancel reply"
            >
              <X size={12} />
            </button>
          </motion.div>
        )}

        <div className="flex items-center gap-4">
          <Avatar initials={user?.initials ?? "—"} size={36} />
          <div className="flex flex-1 items-center gap-2 rounded-full border border-[var(--l-06)] bg-[var(--s-2)] px-3.5 py-2 transition-colors duration-300 focus-within:border-[rgba(239,230,209,0.3)]" style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.06)" }}>
            <input
              ref={inputRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) submit(); }}
              placeholder="Write with light…"
              aria-label="Write a reply"
              className="min-w-0 flex-1 bg-transparent px-1.5 py-1.5 text-[1rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
            />
            <button
              onClick={submit}
              disabled={!text.trim()}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-all duration-300 disabled:opacity-30"
              style={{ background: text.trim() ? "var(--noor)" : "transparent", boxShadow: text.trim() ? "0 0 18px -4px rgba(239,230,209,0.5)" : "none" }}
              aria-label="Send reply"
            >
              <Send size={14} color={text.trim() ? "var(--s-2)" : "var(--l-20)"} />
            </button>
          </div>
        </div>
        <button
          onClick={() => { onClose(); setNoorOpen(true); }}
          className="mono flex min-h-[40px] w-full items-center justify-center text-center text-[0.6rem] tracking-[0.16em] text-[var(--l-20)] transition-colors hover:text-[var(--noor)]"
        >
          OPEN THE FULL NOOR ROOM
        </button>
      </div>
    </Sheet>
  );
}
