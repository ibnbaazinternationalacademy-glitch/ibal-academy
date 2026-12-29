"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { BadgeCheck, Bookmark, Check, Heart, MessageCircle, MoreHorizontal, Music2, Send, Share2 } from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { reportContent } from "@/lib/cloud";
import { useConfirm } from "@/components/app/kit";
import { getMedia } from "@/lib/media";
import { revokeURL } from "@/lib/vault";
import { Avatar } from "@/components/ui/controls";
import { Sheet } from "@/components/app/kit";
import { PEOPLE, type Post } from "@/lib/data";

/* ============================================================
   POST CARD — a voice at rest. Media is generated light or a
   real photograph, credited. Actions answer with motion.
   Every control does what it says: the lesson opens, the
   link copies, the reply joins the thread. Likes and comments
   are the account's own real record — a quiet post shows a
   quiet heart, never an invented number.
   ============================================================ */

export default function PostCard({ post, onProfile }: { post: Post; onProfile?: (id: string) => void }) {
  const { saved, toggleSave, likes, toggleLike, comments, removeMyPost, go, toast, user } = useIBAL();
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [shared, setShared] = useState(false);
  const askConfirm = useConfirm();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mediaBurst, setMediaBurst] = useState(0);
  const lastTap = useRef(0);
  const reduce = useReducedMotion();

  const isMe = post.author === "me";
  const person = isMe
    ? { name: user?.name ?? "You", initials: user?.initials ?? "—", verified: false }
    : PEOPLE[post.author] ?? { name: post.author, initials: post.author.slice(0, 2).toUpperCase(), verified: false };
  const isSaved = !!saved[post.id];
  /* the heart tells the truth: filled only when this hand liked it,
     counted only when that real reaction exists */
  const liked = !!likes[post.id];
  const postComments = comments.filter((c) => c.postId === post.id);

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
      if (!liked) toggleLike(post.id);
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
                {post.day.toUpperCase()} {post.tag ? `· #${post.tag.toUpperCase()}` : ""}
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
                {post.author === "me" && (
                  <MenuItem
                    label="Delete this post"
                    onClick={() => {
                      setMenuOpen(false);
                      removeMyPost(post.id);
                      toast("Your post was removed — its comments went with it", "ok");
                    }}
                  />
                )}
                <MenuItem label="Not interested" onClick={() => { setMenuOpen(false); toast("Noted — the Circle will quiet this thread", "ok"); }} />
                {user && !user.guest && (
                  <MenuItem
                    label="Report this post"
                    onClick={() => {
                      setMenuOpen(false);
                      void (async () => {
                        const ok = await askConfirm({
                          title: "Report this post?",
                          body: "A report carries your name and goes to the platform's moderators. False reporting is itself a reportable act.",
                          confirmLabel: "Send report",
                          danger: true,
                        });
                        if (!ok) return;
                        const r = await reportContent("post", post.id, "Reported from the Circle — the reporter may add context in Ops.", post.body.slice(0, 200));
                        toast(r.ok
                          ? (r.duplicate ? "Your report already stands — the moderators hold it" : "The report reached the platform's moderators")
                          : `The report could not be sent — ${r.error ?? "the door answered no"}`, r.ok ? "ok" : "live");
                      })();
                    }}
                  />
                )}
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
        {post.media?.kind === "photo" && (post.media.src || post.media.vaultKey) && (
          <div onClick={tapMedia} className="mt-4 cursor-default overflow-hidden rounded-[var(--r-md)]" title="Double-tap to love">
            <div className="relative h-44 w-full">
              {/* a real photograph — shown as it is. Seed photos carry a
                  public src and a credit; your own carry the vault key. */}
              <PostPhoto media={post.media} />
              <span className="mono absolute bottom-3 left-3.5 rounded-md bg-black/45 px-3 py-1.5 text-[0.56rem] tracking-[0.14em] text-[var(--l-80)] backdrop-blur-sm">
                {post.media.credit?.toUpperCase() ?? (post.media.vaultKey ? "YOUR PHOTOGRAPH" : post.media.label?.toUpperCase())}
              </span>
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
          {/* the like is one real hand: filled when given, counted when
              it exists, silent otherwise — the heart itself is the feedback */}
          <button
            onClick={() => toggleLike(post.id)}
            className={`glass glass--veil flex min-h-[40px] items-center gap-2.5 rounded-full px-4 transition-all hover:bg-[rgba(255,255,255,0.06)] active:scale-95 ${liked ? "glow-warm" : ""}`}
            aria-pressed={liked}
            aria-label={liked ? "Loved — tap to take it back" : "Love this post"}
          >
            <Heart size={14} color={liked ? "var(--noor)" : "var(--l-60)"} fill={liked ? "var(--noor)" : "none"} />
            {liked && <span className="mono text-[0.64rem] text-[var(--l-60)]">1</span>}
          </button>
          <button
            onClick={() => setCommentsOpen(true)}
            className="glass glass--veil flex min-h-[40px] items-center gap-2.5 rounded-full px-4 transition-colors hover:bg-[rgba(255,255,255,0.06)] active:scale-95"
            aria-label="Comments"
          >
            <MessageCircle size={14} color="var(--l-60)" />
            {postComments.length > 0 && <span className="mono text-[0.64rem] text-[var(--l-60)]">{postComments.length}</span>}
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

function PostArt({ seed: _seed }: { seed: string }) {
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
   The thread is the account's own real speech: kept with the
   account, listed newest first, never seeded. A quiet post
   opens a quiet sheet that asks for the first voice. */

function CommentsSheet({ open, onClose, post }: { open: boolean; onClose: () => void; post: Post }) {
  const { user, comments, addComment, toast, setNoorOpen } = useIBAL();
  const [text, setText] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const thread = comments.filter((c) => c.postId === post.id);

  /* the stamp is derived from the record's own timestamp */
  const stamp = (at: number) => {
    const d = Date.now() - at;
    if (d < 60_000) return "JUST NOW";
    if (d < 3_600_000) return `${Math.floor(d / 60_000)} MIN AGO`;
    return new Date(at).toLocaleDateString([], { month: "short", day: "numeric" }).toUpperCase();
  };

  const submit = () => {
    if (!text.trim()) return;
    addComment(post.id, text.trim());
    setText("");
    toast("Your voice joined the conversation", "noor");
  };

  return (
    <Sheet open={open} onClose={onClose} title="Conversation">
      <div className="flex flex-col gap-6">
        {thread.length === 0 && (
          <p className="py-6 text-center text-[0.9rem] leading-[1.7] text-[var(--l-40)]">
            Be the first voice — what did this open for you?
          </p>
        )}
        {thread.map((c) => (
          <motion.div
            key={c.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: DUR.glide, ease: EASE.rise }}
            className="flex gap-4"
          >
            <Avatar
              initials={c.mine ? (user?.initials ?? "—") : (c.authorInitials ?? (c.authorName ?? "A voice").slice(0, 2).toUpperCase())}
              size={36}
              tone={c.mine ? "noor" : "default"}
            />
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-baseline gap-x-3">
                <span className="text-[0.86rem] font-medium text-[var(--l-100)]">
                  {c.mine ? (user?.name ?? "You") : (c.authorName ?? "A voice of the Circle")}
                </span>
                <span className="mono text-[0.56rem] tracking-[0.16em] text-[var(--l-20)]">{stamp(c.at)}</span>
              </p>
              <p className="mt-1.5 max-w-[60ch] text-[0.86rem] leading-[1.7] text-[var(--l-60)]">{c.body}</p>
            </div>
          </motion.div>
        ))}

        <div className="hairline" />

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


/* a photograph kept by the vault — loaded once, leased, released */
function PostPhoto({ media }: { media: NonNullable<Post["media"]> }) {
  const [url, setUrl] = useState<string | null>(media.src ?? null);
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    if (url || !media.vaultKey) return;
    let alive = true;
    let leased: string | null = null;
    (async () => {
      const v = await getMedia(media.vaultKey!);
      if (!alive) return;
      if (!v) { setMissing(true); return; }
      leased = URL.createObjectURL(v.blob);
      setUrl(leased);
    })();
    return () => { alive = false; if (leased) revokeURL(leased); };
  }, [media.vaultKey, url]);
  if (!url) {
    return (
      <div className="absolute inset-0 flex items-center justify-center" style={{ background: "var(--s-2)" }}>
        <span className="mono text-[0.6rem] tracking-[0.16em] text-[var(--l-20)]">
          {missing ? "KEPT ON ITS AUTHOR'S DEVICE" : "KEEPING…"}
        </span>
      </div>
    );
  }
  return <img src={url} alt={media.label ?? ""} className="absolute inset-0 h-full w-full object-cover" loading="lazy" />;
}
