"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BadgeCheck, Hash, Image as ImageIcon, Plus, Quote, Sparkles, Users, X } from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { usePullToRefresh } from "@/components/app/gestures";
import { pickFiles, compressImage, putMedia } from "@/lib/media";
import { Avatar, Chip } from "@/components/ui/controls";
import { EmptyState, Sheet } from "@/components/app/kit";
import { LIVE, PEOPLE, type Post } from "@/lib/data";
import PostCard from "./PostCard";

/* ============================================================
   CIRCLE — the social experience of IBAL.
   Three currents of the same water: For You, Following, Discover.
   The feed is seeded voices plus your own; posting happens in a
   sheet. Every count on this screen is real or absent.
   ============================================================ */

const TAB_ITEMS = ["For you", "Following", "Discover"];

export default function SocialScreen() {
  const { go, user, follows, toggleFollow, addPost, myPosts, feedPosts, people, toast, refreshCloud } = useIBAL();
  const { indicator: pullHint } = usePullToRefresh(async () => {
    await refreshCloud();
    toast("The circle renewed — the words the world has written are here", "noor");
  });
  /* the circle meets the world's words every time it is entered —
     the pull at the door, not only the pull of the hand */
  useEffect(() => {
    refreshCloud();
  }, [refreshCloud]);
  const [tab, setTab] = useState("For you");
  const [composerOpen, setComposerOpen] = useState(false);
  const [tagFilter, setTagFilter] = useState<string | null>(null);

  /* the shell's create sheet can raise this composer directly */
  useEffect(() => {
    const onCreate = (e: Event) => {
      const kind = (e as CustomEvent).detail?.kind;
      if (kind === "post") setComposerOpen(true);
    };
    window.addEventListener("ibal:create", onCreate);
    return () => window.removeEventListener("ibal:create", onCreate);
  }, []);

  /* the feed: your words and the world's real words — the
     circle holds nothing else */
  const authorKey = (p: Post) => (p as Post & { authorId?: string }).authorId ?? p.author;
  const posts = [...myPosts, ...feedPosts];
  const followingPosts = posts.filter((p) => p.author === "me" || follows[authorKey(p)]);
  const feed = tagFilter
    ? posts.filter((p) => (p.tag ?? "").toLowerCase() === tagFilter.toLowerCase())
    : posts;
  const followingFeed = tagFilter
    ? followingPosts.filter((p) => (p.tag ?? "").toLowerCase() === tagFilter.toLowerCase())
    : followingPosts;
  /* the people the account actually knows — the server's roster */
  const suggestions = Object.values(people).filter((p) => p.name).slice(0, 4);
  const spotlight = feedPosts[1];

  const openTag = (tag: string) => {
    setTagFilter(tag.replace("#", ""));
    setTab("For you");
  };

  return (
    <>
    {pullHint}
    {/* on a desk the Circle becomes two currents: the feed holds the
        centre, and the room's pulse — live, voices, tags — rests beside */}
    <div className="lg:mx-auto lg:grid lg:w-full lg:max-w-[980px] lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-12">
      <div className="flex min-w-0 flex-col gap-9">
      <h1 className="sr-only">Circle</h1>
      {/* header + tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
        <TabsLight items={TAB_ITEMS} value={tab} onChange={(t) => { setTab(t); }} />
        <button
          onClick={() => setComposerOpen(true)}
          className="flex min-h-[44px] items-center gap-2.5 rounded-full px-5 text-[0.82rem] font-medium text-black transition-all duration-300 hover:scale-[1.025] active:scale-[0.98]"
          style={{ background: "var(--l-100)", boxShadow: "0 0 28px -6px rgba(239,230,209,0.5)" }}
        >
          <Plus size={14} strokeWidth={2} /> Post
        </button>
      </div>

      {/* a tag chosen in Discover narrows the current until let go */}
      {tagFilter && (
        <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-3">
          <button
            onClick={() => setTagFilter(null)}
            className="glass glass--veil flex min-h-[40px] items-center gap-2.5 rounded-full px-4.5 text-[0.8rem] text-[var(--noor)] transition-all duration-300 hover:bg-[rgba(255,255,255,0.07)]"
          >
            <span>#{tagFilter}</span>
            <X size={13} />
            <span className="mono text-[0.54rem] tracking-[0.14em] text-[var(--l-40)]">CLEAR</span>
          </button>
        </motion.div>
      )}

      {/* feed / discover */}
      <AnimatePresence mode="wait">
        {tab !== "Discover" ? (
          <motion.div key="feed" {...swapAnim} className="flex flex-col gap-5">
            {(tab === "Following" ? followingFeed : feed).length === 0 ? (
              tab === "Following" && !tagFilter ? (
                <EmptyState
                  icon={Users}
                  title="You are following no voices yet"
                  hint="The Circle fills as you follow. Start with the scholars below — each one teaches in the light."
                  action="Discover voices"
                  onAction={() => setTab("Discover")}
                />
              ) : (
                <EmptyState
                  icon={Hash}
                  title={tagFilter ? `Nothing gathered under #${tagFilter} yet` : "The Circle is quiet"}
                  hint={tagFilter ? "Be the first — write the post this tag is waiting for." : "Post the first word, or let the Discover current carry you."}
                  action={tagFilter ? "Write under this tag" : "Open Discover"}
                  onAction={() => (tagFilter ? setComposerOpen(true) : setTab("Discover"))}
                />
              )
            ) : (
              (tab === "Following" ? followingFeed : feed)
                .map((p) => <PostCard key={p.id} post={p} onProfile={(id) => go(`social/profile/${id}`)} />)
            )}
          </motion.div>
        ) : (
          <motion.div key="discover" {...swapAnim} className="flex flex-col gap-10">
            {/* hashtags — a topic exists only where real writing
                gathered; none is invented */}
            {feed.length > 0 && (
            <section>
              <span className="kicker">MOVING THROUGH IBAL</span>
              <div className="mt-4 flex flex-wrap gap-2.5">
                {/* topics — a chip is a door, not a scoreboard; the
                    writing under each tag is the only count that matters */}
                {feed.length > 0 && [...new Set(feed.map((p) => p.tag).filter((t): t is string => !!t))].slice(0, 8).map((t) => (
                  <button
                    key={t}
                    onClick={() => openTag(t)}
                    className={`glass glass--veil flex min-h-[44px] items-center gap-2.5 rounded-full px-4.5 text-[0.82rem] transition-all duration-300 hover:bg-[rgba(255,255,255,0.07)] active:scale-[0.98] ${tagFilter === t.replace("#", "") ? "text-[var(--noor)] glow-warm" : "text-[var(--l-80)]"}`}
                  >
                    <span>#{t}</span>
                  </button>
                ))}
              </div>
            </section>
            )}
            {/* people the account actually knows — the server's roster */}
            {suggestions.length > 0 && (
            <section>
              <span className="kicker">VOICES WORTH FOLLOWING</span>
              <div className="mt-4 flex flex-col gap-2.5">
                {suggestions.map((p) => (
                  <div key={p.id} className="glass glass--veil flex items-center gap-4 rounded-[var(--r-md)] px-5 py-4">
                    <Avatar initials={p.initials} size={44} tone="default" />
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 text-[0.9rem] font-medium text-[var(--l-100)]">
                        {p.name}
                      </p>
                      <p className="mono mt-1 truncate text-[0.58rem] tracking-[0.14em] text-[var(--l-20)]">A REAL HAND ON THE PLATFORM</p>
                    </div>
                    <button
                      onClick={() => toggleFollow(p.id, p.name)}
                      className={`flex min-h-[44px] shrink-0 items-center rounded-full px-5 text-[0.76rem] font-medium transition-all duration-300 active:scale-[0.98] ${follows[p.id] ? "glass glass--veil text-[var(--l-60)]" : "text-black"}`}
                      style={!follows[p.id] ? { background: "var(--l-100)", boxShadow: "0 0 24px -6px rgba(239,230,209,0.45)" } : undefined}
                    >
                      {follows[p.id] ? "Following" : "Follow"}
                    </button>
                  </div>
                ))}
              </div>
            </section>
            )}
            {/* a voice from the circle — presented, not ranked;
                only when a real word exists */}
            {spotlight && (
            <section>
              <div className="flex items-center gap-2.5">
                <Sparkles size={13} color="var(--noor)" />
                <span className="kicker">A WORD FROM THE CIRCLE</span>
              </div>
              <div className="mt-4">
                <PostCard post={spotlight} onProfile={(id) => go(`social/profile/${id}`)} />
              </div>
            </section>
            )}
            {feed.length === 0 && suggestions.length === 0 && (
              <EmptyState
                icon={Hash}
                title="The Circle is quiet"
                hint="When real hands write, their words gather here — nothing is invented to fill the silence."
                action="Write the first word"
                onAction={() => setComposerOpen(true)}
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>
      </div>

      {/* ---- the room's pulse — desktop rail ---- */}
      <aside className="hidden flex-col gap-9 pt-4 lg:flex">
        {/* the room's pulse is honest: a gathering is seated, never
            pretended open — the ember burns only when a host opens it */}
        {LIVE.filter((l) => l.status === "soon").map((l) => (
          <button key={l.id} onClick={() => go("live/waiting")} className="glass grain rounded-[var(--r-md)] p-5 text-left transition-colors hover:bg-[rgba(255,255,255,0.05)]">
            <span className="mono flex items-center gap-2 text-[0.54rem] tracking-[0.18em]" style={{ color: "var(--live)" }}>
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--live)", boxShadow: "0 0 10px rgba(226,138,118,0.8)" }} />
              IN THE ROOM SOON
            </span>
            <p className="serif mt-2.5 text-[1.05rem] leading-snug text-[var(--l-100)]">{l.title}</p>
            <p className="mono mt-1.5 text-[0.54rem] tracking-[0.14em] text-[var(--l-20)]">{PEOPLE[l.teacher]?.name?.toUpperCase()} · {l.when.toUpperCase()} · {l.room.toUpperCase()}</p>
          </button>
        ))}
        <section>
          <span className="kicker">VOICES WORTH FOLLOWING</span>
          <div className="mt-3.5 flex flex-col gap-1">
            {suggestions.length === 0 ? (
          <p className="mono text-[0.56rem] tracking-[0.14em] text-[var(--l-20)]">VOICES ARRIVE AS PEOPLE ARRIVE</p>
        ) : null}
        {suggestions.slice(0, 3).map((p) => (
              <div key={p.id} className="flex items-center gap-3 rounded-[var(--r-sm)] px-3 py-2.5 transition-colors hover:bg-[rgba(255,255,255,0.04)]">
                <Avatar initials={p.initials} size={34} tone="default" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[0.82rem] font-medium text-[var(--l-100)]">{p.name}</p>
                  <p className="mono mt-0.5 truncate text-[0.52rem] tracking-[0.12em] text-[var(--l-20)]">A HAND ON THE PLATFORM</p>
                </div>
                <button
                  onClick={() => toggleFollow(p.id, p.name)}
                  aria-label={`Follow ${p.name}`}
                  className={`mono shrink-0 rounded-full px-3.5 py-2 text-[0.54rem] tracking-[0.14em] transition-all ${follows[p.id] ? "text-[var(--l-40)]" : "text-[var(--noor)]"}`}
                  style={follows[p.id] ? { boxShadow: "inset 0 0 0 1px var(--l-10)" } : { boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.3)" }}
                >
                  {follows[p.id] ? "MUTED" : "FOLLOW"}
                </button>
              </div>
            ))}
          </div>
        </section>
        {posts.length > 0 && (
        <section>
          <span className="kicker">MOVING THROUGH IBAL</span>
          <div className="mt-3.5 flex flex-wrap gap-2">
            {[...new Set(posts.map((p) => p.tag).filter(Boolean))].slice(0, 6).map((t) => (
              <button key={t} onClick={() => openTag(`#${t}`)} className="mono rounded-full px-3.5 py-2 text-[0.58rem] tracking-[0.12em] text-[var(--l-40)] transition-colors hover:text-[var(--noor)]" style={{ boxShadow: "inset 0 0 0 1px var(--l-10)" }}>
                #{t}
              </button>
            ))}
          </div>
        </section>
        )}
      </aside>
    </div>

    <ComposerSheet
        open={composerOpen}
        onClose={() => setComposerOpen(false)}
        onSubmit={(p) => addPost(p)}
      />
    </>
  );
}

const swapAnim = {
  initial: { opacity: 0, y: 12, filter: "blur(6px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: DUR.glide, ease: EASE.rise } },
  exit: { opacity: 0, y: -8, filter: "blur(4px)", transition: { duration: 0.16, ease: EASE.swift } },
};

export function TabsLight({ items, value, onChange }: { items: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <div role="tablist" aria-label="Circle currents" className="flex items-center gap-1.5">
      {items.map((it) => {
        const active = it === value;
        return (
          <button
            key={it}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(it)}
            className="relative flex min-h-[44px] items-center px-4 text-[0.88rem] font-medium transition-colors duration-300"
            style={{ color: active ? "var(--l-100)" : "var(--l-40)" }}
          >
            {active && <motion.span layoutId="social-tab" transition={{ duration: DUR.glide, ease: EASE.rise }} className="absolute inset-x-3 bottom-1 h-[2px] rounded-full" style={{ background: "linear-gradient(90deg, rgba(239,230,209,0.3), rgba(239,230,209,0.95))", boxShadow: "0 0 10px rgba(239,230,209,0.5)" }} />}
            {it}
          </button>
        );
      })}
    </div>
  );
}

/* ---- composer ---------------------------------------------------
   Sharing a thought is a small ceremony: who it reaches, what it
   carries, and a gentle guide that the Circle reads best short. */

const AUDIENCES = ["The Circle", "Followers", "My study group"] as const;

const VERSE_ATTACHMENTS = [
  { ar: "إِنَّ مَعَ الْعُسْرِ يُسْرًا", label: "ash-Sharḥ 94:6" },
  { ar: "وَفَوْقَ كُلِّ ذِي عِلْمٍ عَلِيمٌ", label: "Yūsuf 12:76" },
  { ar: "اللَّهُ نُورُ السَّمَاوَاتِ", label: "an-Nūr 24:35" },
];

const READ_COMFORT = 600;

function ComposerSheet({ open, onClose, onSubmit }: { open: boolean; onClose: () => void; onSubmit: (p: Post) => void }) {
  const { user, toast } = useIBAL();
  const [text, setText] = useState("");
  const [audience, setAudience] = useState<(typeof AUDIENCES)[number]>("The Circle");
  const [verseAttached, setVerseAttached] = useState(false);
  const verse = VERSE_ATTACHMENTS[0];
  /* a real photograph — picked, compressed, kept in the vault; the
     post carries what was actually attached, or nothing */
  const [photo, setPhoto] = useState<{ vaultKey: string; previewURL: string; name: string; w?: number; h?: number } | null>(null);
  const [keeping, setKeeping] = useState(false);

  /* tidy the wording — a real, stated act: whitespace and capitals.
     Noor does not write your words; you do. */
  const tidy = () =>
    setText((s) => {
      const t = s.replace(/\s+/g, " ").trim();
      if (!t) return s;
      const capped = t.charAt(0).toUpperCase() + t.slice(1);
      return /[.!?؟]$/.test(capped) ? capped : capped + ".";
    });

  const attachPhoto = async () => {
    const picked = await pickFiles({ accept: "image/*", multiple: false });
    if (!picked.length) return;
    const f = picked[0];
    setKeeping(true);
    const packed = await compressImage(f.file);
    const put = await putMedia(packed.blob, { name: f.file.name, mime: packed.blob.type, w: packed.w, h: packed.h });
    setKeeping(false);
    if (!put) {
      toast("The photo could not be kept on this device — the post was not sent half-kept", "ok");
      return;
    }
    setPhoto({ vaultKey: put.key, previewURL: f.previewURL, name: f.file.name, w: packed.w, h: packed.h });
  };

  const post = () => {
    if (!text.trim()) return;
    const body = text.trim();
    setText("");
    setVerseAttached(false);
    const takenPhoto = photo;
    setPhoto(null);
    onClose();
    onSubmit({
      id: `me-${Date.now()}`,
      author: "me",
      day: "Just now",
      body,
      tag: (body.match(/#(\w+)/)?.[1] ?? "").toLowerCase() || undefined,
      ...(takenPhoto
        ? { media: { kind: "photo" as const, seed: takenPhoto.vaultKey, vaultKey: takenPhoto.vaultKey, label: takenPhoto.name } }
        : verseAttached
          ? { media: { kind: "verse" as const, seed: `me-${Date.now()}`, label: verse.label, ar: verse.ar } }
          : {}),
    });
    toast(`Posted to ${audience.toLowerCase() === "my study group" ? "your study group" : audience.toLowerCase()}`, "noor");
  };

  const over = text.length > READ_COMFORT;

  return (
    <Sheet open={open} onClose={onClose} title="Share with the Circle">
      <div className="flex items-start gap-4">
        <Avatar initials={user?.initials ?? "—"} size={42} tone="noor" />
        <div className="min-w-0 flex-1">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="What did the light teach you today?"
            rows={4}
            aria-label="Write a post"
            className="min-w-0 w-full resize-none rounded-[var(--r-sm)] border border-[var(--l-06)] bg-[var(--s-2)] px-4.5 py-3.5 text-[1rem] leading-[1.7] text-[var(--l-100)] outline-none transition-colors placeholder:text-[var(--l-20)] focus:border-[rgba(239,230,209,0.3)]"
            style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.06)" }}
          />
          {/* the gentle guide — never a hard wall */}
          <p
            className="mono mt-2 text-right text-[0.56rem] tracking-[0.12em]"
            style={{ color: over ? "var(--warn)" : "var(--l-20)" }}
            aria-live="polite"
          >
            {over
              ? `${text.length} WORDS OF LIGHT — THE CIRCLE READS BEST UNDER ${READ_COMFORT}`
              : text.length > 0
                ? `${text.length} / ${READ_COMFORT}`
                : ""}
          </p>
        </div>
      </div>

      {/* what the post carries — a verse card answers with presence */}
      <AnimatePresence initial={false}>
        {verseAttached && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: DUR.glide, ease: EASE.rise }}
            className="overflow-hidden"
          >
            <div className="mt-2 flex items-center justify-between rounded-[var(--r-md)] px-5 py-5" style={{ background: "linear-gradient(180deg, rgba(239,230,209,0.06), rgba(239,230,209,0.015))", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.14)" }}>
              <p className="ar text-[1.4rem] text-[var(--l-100)]">{verse.ar}</p>
              <span className="mono text-[0.56rem] tracking-[0.14em] text-[var(--l-20)]">{verse.label.toUpperCase()}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <button
          onClick={() => setVerseAttached(!verseAttached)}
          className={`glass glass--veil flex min-h-[40px] items-center gap-2.5 rounded-full px-4 text-[0.76rem] transition-all duration-300 ${verseAttached ? "text-[var(--noor)] glow-warm" : "text-[var(--l-60)]"}`}
          aria-pressed={verseAttached}
        >
          <Quote size={13} color={verseAttached ? "var(--noor)" : "var(--l-60)"} /> {verseAttached ? "Verse card attached" : "Attach a verse card"}
        </button>
        {["#tafsir", "#arabic", "#hifz", "#seerah"].map((t) => (
          <button key={t} onClick={() => setText((s) => (s + " " + t).trim())} className="mono rounded-full border border-[var(--l-10)] px-3.5 py-1.5 text-[0.6rem] tracking-[0.12em] text-[var(--l-40)] transition-colors hover:border-[rgba(239,230,209,0.3)] hover:text-[var(--noor)]">
            {t}
          </button>
        ))}
      </div>

      {/* who receives it — three rooms, one voice */}
      <div className="mt-5 flex items-center gap-2" role="radiogroup" aria-label="Who will read this">
        {AUDIENCES.map((a) => (
          <button
            key={a}
            role="radio"
            aria-checked={audience === a}
            onClick={() => setAudience(a)}
            className={`flex min-h-[40px] items-center rounded-full px-4 text-[0.76rem] transition-all duration-300 ${audience === a ? "text-[var(--noor)]" : "text-[var(--l-40)]"}`}
            style={audience === a
              ? { background: "rgba(239,230,209,0.10)", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.32)" }
              : { boxShadow: "inset 0 0 0 1px var(--l-10)" }}
          >
            {a}
          </button>
        ))}
      </div>

      {/* the photo — kept whole, shown before it is sent */}
      {photo && (
        <div className="relative mt-3 overflow-hidden rounded-[var(--r-md)]" style={{ boxShadow: "inset 0 0 0 1px var(--l-10)" }}>
          <img src={photo.previewURL} alt={photo.name} className="max-h-56 w-full object-cover" />
          <button
            onClick={() => setPhoto(null)}
            aria-label="Remove the photo"
            className="glass absolute right-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-full text-[var(--l-80)]"
          >
            <X size={13} />
          </button>
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-2.5">
        <button
          onClick={attachPhoto}
          disabled={keeping}
          className={`glass glass--veil flex min-h-[40px] items-center gap-2.5 rounded-full px-4 text-[0.76rem] transition-all duration-300 ${photo ? "text-[var(--noor)] glow-warm" : "text-[var(--l-60)]"}`}
        >
          <ImageIcon size={13} color={photo ? "var(--noor)" : "var(--l-60)"} /> {keeping ? "Keeping the photo…" : photo ? "Photo attached" : "Attach a photo"}
        </button>
        {text.trim() && (
          <button
            onClick={tidy}
            className="glass glass--veil mono flex min-h-[40px] items-center rounded-full px-4 text-[0.6rem] tracking-[0.12em] text-[var(--l-60)] transition-all duration-300 hover:text-[var(--l-100)]"
          >
            TIDY THE WORDING — SPACES & CAPITALS
          </button>
        )}
      </div>
      <button
        onClick={post}
        disabled={!text.trim()}
        className="mt-6 w-full rounded-full py-3.5 text-[0.88rem] font-medium text-black transition-all duration-300 hover:scale-[1.01] active:scale-[0.99] disabled:cursor-not-allowed"
        style={{ background: "var(--l-100)", boxShadow: "0 0 30px -8px rgba(239,230,209,0.55)", opacity: text.trim() ? 1 : 0.4 }}
      >
        Share with {audience === "My study group" ? "your study group" : audience.toLowerCase()}
      </button>
    </Sheet>
  );
}
