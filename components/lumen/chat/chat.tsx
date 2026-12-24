"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {Archive, ArchiveRestore, BarChart3, Bell, BellOff, Bookmark, BookmarkCheck, Check, CheckCheck, ChevronLeft, ChevronRight, Pause, FileText, Flame, Forward, GraduationCap, Image as ImageIcon, Landmark, Link2, Mic, MoonStar, Paperclip, Pin, Play, Plus, Radio, Reply, Search, Send, Smile, Sparkles, Trash2, UserPlus, Users, X} from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { CONVERSATIONS, PEOPLE, STICKERS, type Conversation, type Msg } from "@/lib/data";
import { vaultURL, revokeURL } from "@/lib/vault";
import { peaksFrom, getMedia, pickFiles, compressImage, putMedia, startVoice, humanSize, type MediaPut } from "@/lib/media";
import { Avatar } from "@/components/ui/controls";
import { Sheet } from "@/components/app/kit";
import { useLongPress, SwipeableRow } from "@/components/app/gestures";
import { useIBALSafe } from "@/lib/store";
import { searchPeople, type Person } from "@/lib/cloud";
import type { ReactionKey } from "@/components/lumen/ReactionBar";

/* ============================================================
   THE MESSAGING SYSTEM — conversations held in light.
   Direct, groups, classrooms, institutions, and the live
   room's own speech. Every message kind has a body; every
   action has a consequence; nothing is a placeholder.
   ------------------------------------------------------------
   BORN IN /design (Chat Laboratory) · PROMOTED TO PRODUCTION
   ============================================================ */

const REACTION_WORDS: ReactionKey[] = ["loved", "amin", "beneficial", "beautiful"];
const WORD_LABEL: Record<ReactionKey, string> = {
  loved: "loved", amin: "Amīn", beneficial: "beneficial", beautiful: "beautiful",
};

/* the emoji picker — a small honest set, not an infinite scroll */
export const EMOJI_SETS: { name: string; items: string[] }[] = [
  { name: "GATHERED", items: ["🤲", "🕌", "📖", "🌙", "⭐", "💧", "🌿", "🕊️"] },
  { name: "SOFT", items: ["🤍", "💚", "💛", "🤎", "✨", "🙂", "😌", "🥲"] },
];


/* the registry of real people — the store keeps it in sync; the
   resolver reads it so another hand's words carry their own name */
let PEOPLE_REGISTRY: Record<string, { name: string }> = {};
export function syncPeopleRegistry(people: Record<string, { name: string }>): void {
  PEOPLE_REGISTRY = people;
}

export function nameOf(who: string, convo: Conversation): string {
  if (who === "me") return "You";
  if (who === "noor") return "Noor";
  const p = PEOPLE_REGISTRY[who] ?? PEOPLE[who];
  if (p) return p.name;
  return convo.title;
}

/* ============================================================
   THE LIST — every conversation, one row of quiet light
   ============================================================ */

const FILTERS = [
  { k: "all", label: "All" },
  { k: "dm", label: "Directs" },
  { k: "group", label: "Groups" },
  { k: "classroom", label: "Classrooms" },
  { k: "institution", label: "Institution" },
  { k: "live", label: "Live" },
] as const;

export function ChatList({
  onOpen, onToast,
}: {
  onOpen?: (id: string) => void;
  onToast?: (t: string, tone?: "ok" | "noor") => void;
}) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["k"]>("all");
  const [query, setQuery] = useState("");
  const [showArchive, setShowArchive] = useState(false);
  const [archived, setArchived] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(CONVERSATIONS.filter((c) => c.archived).map((c) => [c.id, true])),
  );
  const [muted, setMuted] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(CONVERSATIONS.filter((c) => c.muted).map((c) => [c.id, true])),
  );
  const ctx = useIBALSafe();
  /* a stable identity — the directory list must not rebuild every render */
  const serverConvs = useMemo(() => ctx?.serverConvs ?? [], [ctx?.serverConvs]);
  /* the platform's real hands — a directory search reaches the
     server's own roster; a hand found here opens a true DM */
  const [found, setFound] = useState<Person[]>([]);
  const [openingId, setOpeningId] = useState<string | null>(null);
  useEffect(() => {
    syncPeopleRegistry(ctx?.people ?? {});
  }, [ctx?.people]);
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) { setFound([]); return; }
    let alive = true;
    const t = setTimeout(async () => {
      const ppl = await searchPeople(q);
      if (alive) setFound(ppl.filter((p) => !serverConvs.some((c) => c.who === p.id)));
    }, 420);
    return () => { alive = false; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const say = (t: string, tone: "ok" | "noor" = "ok") => onToast?.(t, tone);

  const beginWith = async (p: Person) => {
    if (!ctx) return;
    setOpeningId(p.id);
    const convId = await ctx.startDM(p.id);
    setOpeningId(null);
    if (convId) {
      say(`A room with ${p.name} is open — salam begins it`, "noor");
      onOpen?.(convId);
    }
  };

  const rows = useMemo(() => {
    const all = [...serverConvs, ...CONVERSATIONS];
    let base = all.filter((c) => !!archived[c.id] === showArchive);
    if (filter !== "all") base = base.filter((c) => c.kind === filter);
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      base = base.filter((c) => c.title.toLowerCase().includes(q) || c.preview.toLowerCase().includes(q));
    }
    return [...base].sort((a, b) => (b.unread ?? 0) - (a.unread ?? 0));
  }, [filter, query, showArchive, archived, serverConvs]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* search */}
      <div className="relative">
        <Search size={13} color="var(--l-20)" className="absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          id="convo-search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search conversations…"
          aria-label="Search conversations"
          className="w-full rounded-full bg-[var(--s-2)] py-3 pl-10 pr-4 text-[0.9rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
          style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
        />
      </div>

      {/* filters */}
      <div className="mt-3.5 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Conversation filters" style={{ scrollbarWidth: "none" }}>
        {FILTERS.map((f) => (
          <button
            key={f.k}
            onClick={() => setFilter(f.k)}
            role="tab"
            aria-selected={filter === f.k}
            className={`mono min-h-[40px] shrink-0 rounded-full px-4 text-[0.56rem] tracking-[0.14em] transition-all ${filter === f.k ? "text-[var(--noor)]" : "text-[var(--l-40)] hover:text-[var(--l-80)]"}`}
            style={filter === f.k ? { boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.28)", background: "rgba(239,230,209,0.07)" } : { boxShadow: "inset 0 0 0 1px var(--l-06)" }}
          >
            {f.label.toUpperCase()}
          </button>
        ))}
      </div>

      {/* rows */}
      <div className="mt-2 flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto pb-2" style={{ scrollbarWidth: "none" }}>
        {rows.length === 0 && (
          <p className="mono px-2 py-8 text-center text-[0.6rem] leading-[1.9] tracking-[0.14em] text-[var(--l-20)]">
            {showArchive ? "THE ARCHIVE HOLDS NOTHING YET" : "NO CONVERSATION ANSWERS TO THAT NAME"}
          </p>
        )}
        {rows.map((c, i) => (
          <motion.div
            key={c.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: DUR.glide, delay: i * 0.03, ease: EASE.rise }}
          >
            <SwipeableRow
              actions={[
                { icon: muted[c.id] ? Bell : BellOff, label: muted[c.id] ? "Unmute" : "Mute", run: () => { setMuted((m) => ({ ...m, [c.id]: !m[c.id] })); say(muted[c.id] ? `${c.title} may speak again` : `${c.title} silenced`); } },
                { icon: Archive, label: "Archive", run: () => { setArchived((a) => ({ ...a, [c.id]: true })); say(`${c.title} archived — quiet, not gone`, "noor"); } },
              ]}
            >
            <button
              onClick={() => onOpen?.(c.id)}
              className="group flex w-full items-center gap-3.5 rounded-[var(--r-md)] px-4 py-3.5 text-left transition-colors hover:bg-[rgba(255,255,255,0.045)]"
              style={{ boxShadow: "inset 0 0 0 1px var(--l-06)", touchAction: "pan-y" }}
            >
              <span className="relative shrink-0">
                <ConvoAvatar c={c} size={44} />
                {c.online && (
                  <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[var(--s-1)]" style={{ background: "var(--ok)" }} aria-label="Online" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate text-[0.92rem] font-medium text-[var(--l-100)]">{c.title}</span>
                  {muted[c.id] && <BellOff size={11} color="var(--l-20)" />}
                  {c.kind === "live" && (
                    <span className="mono shrink-0 rounded-full px-2 py-0.5 text-[0.48rem] tracking-[0.14em] text-[var(--live)]" style={{ boxShadow: "inset 0 0 0 1px rgba(226,138,118,0.4)" }}>LIVE</span>
                  )}
                  <span className="mono ml-auto shrink-0 text-[0.52rem] tracking-[0.1em] text-[var(--l-20)]">{c.at}</span>
                </span>
                <span className="mt-1 flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate text-[0.78rem] text-[var(--l-40)]">
                    {c.typing ? <span style={{ color: "var(--noor)" }}>{c.typing} is typing…</span> : c.preview}
                  </span>
                  {!!c.unread && (
                    <span className="mono flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[0.56rem] text-black" style={{ background: "var(--noor)" }}>
                      {c.unread}
                    </span>
                  )}
                </span>
              </span>
            </button>
            </SwipeableRow>
            {/* row actions — quiet verbs, honest consequences */}
            <div className="mt-1 flex items-center justify-end gap-1 px-3 opacity-0 transition-opacity duration-300 focus-within:opacity-100! group-hover:opacity-100! max-lg:pointer-events-none">
              <button
                onClick={() => { setMuted((m) => ({ ...m, [c.id]: !m[c.id] })); say(muted[c.id] ? `${c.title} may speak again` : `${c.title} silenced — unmute anytime`); }}
                className="mono flex min-h-[36px] items-center gap-1.5 rounded-full px-3 text-[0.5rem] tracking-[0.12em] text-[var(--l-20)] transition-colors hover:text-[var(--l-80)]"
                aria-label={muted[c.id] ? `Unmute ${c.title}` : `Mute ${c.title}`}
              >
                {muted[c.id] ? <Bell size={10} /> : <BellOff size={10} />} {muted[c.id] ? "UNMUTE" : "MUTE"}
              </button>
              <button
                onClick={() => { setArchived((a) => ({ ...a, [c.id]: !a[c.id] })); say(archived[c.id] ? `${c.title} returned to the front` : `${c.title} archived — quiet, not gone`, "noor"); }}
                className="mono flex min-h-[36px] items-center gap-1.5 rounded-full px-3 text-[0.5rem] tracking-[0.12em] text-[var(--l-20)] transition-colors hover:text-[var(--l-80)]"
                aria-label={archived[c.id] ? `Unarchive ${c.title}` : `Archive ${c.title}`}
              >
                {archived[c.id] ? <ArchiveRestore size={10} /> : <Archive size={10} />} {archived[c.id] ? "UNARCHIVE" : "ARCHIVE"}
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      {/* the platform's real hands — found by name, opened with salam */}
      {found.length > 0 && (
        <div className="mt-2 flex flex-col gap-1">
          <p className="mono px-2 pb-1 text-[0.52rem] tracking-[0.16em] text-[var(--l-20)]">
            REAL HANDS ON THE PLATFORM — SAY SALAM
          </p>
          {found.map((p) => (
            <button
              key={p.id}
              onClick={() => beginWith(p)}
              className="flex min-h-[56px] w-full items-center gap-3.5 rounded-[var(--r-md)] px-4 py-3 text-left transition-colors hover:bg-[rgba(255,255,255,0.045)]"
              style={{ boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.22)" }}
            >
              <Avatar initials={p.initials} size={40} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[0.9rem] font-medium text-[var(--l-100)]">{p.name}</span>
                <span className="mono block text-[0.54rem] tracking-[0.12em] text-[var(--l-20)]">@{p.handle}</span>
              </span>
              <span className="mono shrink-0 text-[0.54rem] tracking-[0.14em] text-[var(--noor)]">
                {openingId === p.id ? "OPENING…" : "SAY SALAM →"}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* archive toggle */}
      <button
        onClick={() => setShowArchive((s) => !s)}
        aria-pressed={showArchive}
        className="mono mt-2 flex min-h-[44px] shrink-0 items-center justify-center gap-2.5 rounded-full text-[0.56rem] tracking-[0.16em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]"
        style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
      >
        <Archive size={11} /> {showArchive ? "BACK TO THE FRONT" : "THE ARCHIVE"}
      </button>
    </div>
  );
}

export function ConvoAvatar({ c, size }: { c: Conversation; size: number }) {
  if (c.kind === "live") {
    return (
      <span className="flex items-center justify-center rounded-full" style={{ width: size, height: size, background: "rgba(226,138,118,0.12)", boxShadow: "inset 0 0 0 1px rgba(226,138,118,0.35)" }}>
        <Radio size={size * 0.38} color="var(--live)" />
      </span>
    );
  }
  if (c.kind === "institution") {
    return (
      <span className="flex items-center justify-center rounded-full" style={{ width: size, height: size, background: "rgba(239,230,209,0.08)", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.25)" }}>
        <Landmark size={size * 0.38} color="var(--noor)" />
      </span>
    );
  }
  if (c.kind === "classroom") {
    return (
      <span className="flex items-center justify-center rounded-full" style={{ width: size, height: size, background: "rgba(183,169,216,0.10)", boxShadow: "inset 0 0 0 1px rgba(183,169,216,0.3)" }}>
        <GraduationCap size={size * 0.38} color="var(--aura-violet)" />
      </span>
    );
  }
  if (c.kind === "group") {
    return (
      <span className="flex items-center justify-center rounded-full" style={{ width: size, height: size, background: "rgba(255,255,255,0.05)", boxShadow: "inset 0 0 0 1px var(--l-10)" }}>
        <Users size={size * 0.38} color="var(--l-60)" />
      </span>
    );
  }
  const person = c.who ? PEOPLE[c.who] : null;
  return <Avatar initials={person?.initials ?? "??"} size={size} tone={c.unread ? "noor" : "default"} />;
}

/* ============================================================
   THE THREAD — messages, actions, receipts, presence
   ============================================================ */

/* the door holds the gate — the room only mounts when a real
   conversation stands behind it. Hooks live in the room, which
   mounts once and stays mounted: their order never flips. */
export function ChatThread(props: {
  convoId: string;
  onBack?: () => void;
  onToast?: (t: string, tone?: "ok" | "noor") => void;
  /* the laboratory's own room — the bench that holds every kind */
  override?: Conversation;
}) {
  const convo = props.override ?? CONVERSATIONS.find((c) => c.id === props.convoId);
  /* no room and no bench — nothing to render. Production threads
     arrive from the server; the bench arrives from the laboratory. */
  if (!convo) return null;
  return <ThreadRoom key={convo.id} convo={convo} {...props} />;
}

function ThreadRoom({
  convoId, onBack, onToast, override: _override, convo,
}: {
  convoId: string;
  onBack?: () => void;
  onToast?: (t: string, tone?: "ok" | "noor") => void;
  override?: Conversation;
  convo: Conversation;
}) {
  const say = (t: string, tone: "ok" | "noor" = "ok") => onToast?.(t, tone);
  const ctx = useIBALSafe();

  const [msgs, setMsgs] = useState<Msg[]>(convo.messages);
  const [myReactions, setMyReactions] = useState<Record<string, ReactionKey>>({});
  /* the draft survives the reload — your words stay where you left them */
  const [draft, setDraft] = useState(() => ctx?.chatDrafts[convoId] ?? "");
  const [typing, setTyping] = useState<string | null>(convo.typing ?? null);
  const [mutedSelf, setMutedSelf] = useState(false);
  const [pinned, setPinned] = useState<Msg | null>(convo.messages.find((m) => m.pinned) ?? null);
  const [actionsFor, setActionsFor] = useState<string | null>(null);
  const [forwardFor, setForwardFor] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState<Msg | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [stickerOpen, setStickerOpen] = useState(false);
  const [attachOpen, setAttachOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recSecs, setRecSecs] = useState(0);
  const [mentionFor, setMentionFor] = useState(false);
  const [pollOpen, setPollOpen] = useState(false);
  const [quizOpen, setQuizOpen] = useState(false);
  /* the real voice — a MediaRecorder session, not a timer pretending */
  const voiceRef = useRef<{ session: { stop: () => Promise<{ blob: Blob; dur: number; peaks: number[] } | null>; cancel: () => void }; startedAt: number } | null>(null);
  const [uploading, setUploading] = useState<string | null>(null); // what is being kept right now
  const textRef = useRef<HTMLTextAreaElement | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const recTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  /* their presence breathes once, then rests */
  useEffect(() => {
    setTyping(convo.typing ?? null);
    const t = setTimeout(() => setTyping(null), 5200);
    return () => clearTimeout(t);
  }, [convo.id, convo.typing]);

  /* a server room breathes across devices: the durable rows arrive
     on open, and words written elsewhere arrive as they are written */
  const [incoming, setIncoming] = useState<Msg[]>([]);
  const isServerRoom = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(convoId);
  useEffect(() => {
    if (!ctx || !isServerRoom) return;
    return ctx.subscribeThread(convoId, (m) => setIncoming((ms) => [...ms.filter((x) => x.id !== m.id), m]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [convoId, isServerRoom]);
  useEffect(() => {
    if (!incoming.length) return;
    setMsgs((ms) => {
      const byId = new Map(ms.map((m) => [m.id, m]));
      for (const m of incoming) byId.set(m.id, m);
      return [...byId.values()];
    });
    setIncoming([]);
  }, [incoming]);

  /* recording ticks */
  useEffect(() => {
    if (recording) {
      recTimer.current = setInterval(() => setRecSecs((s) => s + 1), 1000);
    } else if (recTimer.current) {
      clearInterval(recTimer.current);
      recTimer.current = null;
    }
    return () => { if (recTimer.current) clearInterval(recTimer.current); };
  }, [recording]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, typing, replyDraft]);

  const nowAt = () => {
    const d = new Date();
    return `${String(d.getHours() % 12 || 12).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  };

  const push = (m: Msg) => {
    setMsgs((ms) => [...ms, m]);
    /* the words you send are kept with the account — a reload returns
       them where you left them (ctx is absent only in the design lab).
       The receipt upgrades to delivered ONLY when the server answers
       with its own row — a clock never certifies a letter. */
    ctx?.pushChatMsg(convoId, m).then((server) => {
      if (server) setMsgs((ms) => ms.map((x) => (x.id === m.id ? { ...x, id: server.id, receipt: "delivered" } : x)));
    });
  };

  const send = () => {
    const t = draft.trim();
    if (!t) return;
    push({
      id: `me-${Date.now()}`,
      who: "me", kind: "text", text: t,
      at: nowAt(), receipt: "sent",
      replyTo: replyDraft ? { who: nameOf(replyDraft.who, convo), text: replyDraft.text || replyDraft.kind } : undefined,
    });
    setDraft("");
    ctx?.setChatDraft(convoId, "");
    setReplyDraft(null);
    setMentionFor(false);
  };

  /* ---- the real voice note ------------------------------------------
     A MediaRecorder session records the room; the audio is kept in
     the vault; the message carries the real file. Nothing pretends —
     if the microphone is declined, the composer says so. */
  const beginVoice = async () => {
    const session = await startVoice();
    if (!session) {
      say("The microphone stayed closed — a voice note needs its permission", "ok");
      return;
    }
    voiceRef.current = { session, startedAt: Date.now() };
    setRecSecs(0);
    setRecording(true);
  };

  const sendVoice = async () => {
    const v = voiceRef.current;
    if (!v) { setRecording(false); return; }
    setRecording(false);
    voiceRef.current = null;
    const held = await v.session.stop();
    if (!held || held.dur < 1) return;
    setUploading("Keeping your voice note…");
    const put = await putMedia(held.blob, { name: `voice-${Date.now()}.webm`, mime: held.blob.type, dur: held.dur });
    setUploading(null);
    if (!put) {
      say("The note could not be kept on this device — nothing was sent half-kept", "ok");
      return;
    }
    push({
      id: `me-${Date.now()}`,
      who: "me", kind: "voice", dur: held.dur,
      text: "",
      at: nowAt(), receipt: "sent",
      media: { key: put.key, mime: put.mime, name: put.name, size: put.size, dur: held.dur },
    });
    say("Voice note kept and sent", "ok");
  };

  const cancelVoice = () => {
    voiceRef.current?.session.cancel();
    voiceRef.current = null;
    setRecording(false);
    setRecSecs(0);
  };

  /* ---- the real attachments ------------------------------------------
     The picker opens; the file is kept whole in the vault; the message
     carries what was actually sent. A failed keep is said, not faked. */
  const attach = async (opts: { accept: string; kind: "image" | "doc"; label: string }) => {
    setAttachOpen(false);
    const picked = await pickFiles({ accept: opts.accept, multiple: false });
    if (!picked.length) return;
    const f = picked[0];
    setUploading(`Keeping ${f.file.name}…`);
    let put: MediaPut | null = null;
    if (opts.kind === "image" && f.file.type.startsWith("image/")) {
      const packed = await compressImage(f.file);
      put = await putMedia(packed.blob, { name: f.file.name, mime: packed.blob.type, w: packed.w, h: packed.h });
    } else {
      put = await putMedia(f.file, { name: f.file.name, mime: f.file.type });
    }
    setUploading(null);
    if (!put) {
      say(`${opts.label} could not be kept on this device — nothing was sent half-kept`, "ok");
      return;
    }
    push({
      id: `me-${Date.now()}`,
      who: "me",
      kind: opts.kind === "image" ? "image" : "doc",
      text: "",
      at: nowAt(), receipt: "sent",
      ...(opts.kind === "image"
        ? { media: { key: put.key, mime: put.mime, name: put.name, size: put.size, w: put.w, h: put.h } }
        : { doc: { name: put.name, size: humanSize(put.size) } }),
    });
    say(`${opts.label} kept and sent`, "ok");
  };

  const react = (msgId: string, k: ReactionKey) => {
    const mine = myReactions[msgId];
    setMyReactions((prev) => {
      const n = { ...prev };
      if (mine === k) delete n[msgId];
      else n[msgId] = k;
      return n;
    });
    setMsgs((ms) => ms.map((m) => {
      if (m.id !== msgId) return m;
      const r = { ...(m.reactions ?? {}) };
      if (mine === k) r[k] = Math.max(0, (r[k] ?? 1) - 1);
      else if (mine) {
        r[mine] = Math.max(0, (r[mine] ?? 1) - 1);
        r[k] = (r[k] ?? 0) + 1;
      } else r[k] = (r[k] ?? 0) + 1;
      return { ...m, reactions: r };
    }));
  };

  const actionsMsg = actionsFor ? msgs.find((m) => m.id === actionsFor) ?? null : null;
  const filtered = query.trim()
    ? msgs.filter((m) => (m.text || "").toLowerCase().includes(query.trim().toLowerCase()))
    : msgs;

  /* ---- rich speech: votes, answers, clips, Noor's ear ---- */
  const vote = (msgId: string, optId: string) => {
    setMsgs((ms) => ms.map((m) => {
      if (m.id !== msgId || !m.poll) return m;
      const prev = m.poll.myVote ?? null;
      const options = m.poll.options.map((o) => {
        let v = o.votes;
        if (prev === o.id) v -= 1;
        if (optId === o.id && prev !== o.id) v += 1;
        return { ...o, votes: Math.max(0, v) };
      });
      return { ...m, poll: { ...m.poll, options, myVote: prev === optId ? null : optId } };
    }));
  };

  const answer = (msgId: string, idx: number) => {
    setMsgs((ms) => ms.map((m) => {
      if (m.id !== msgId || !m.quiz) return m;
      return { ...m, quiz: { ...m.quiz, my: idx, note: m.quiz.note || `The true answer is “${m.quiz.options[m.quiz.answer]}” — Noor keeps the explanation beside it for revision night.` } };
    }));
  };

  const askNoor = (q: string) => {
    if (ctx) { ctx.setNoorSeed(q); ctx.setNoorOpen(true); }
    else say("Noor keeps the question — ask her from the orb", "noor");
  };

  const openVideo = (_m: Msg) => {
    say("The clip plays in the replay room — kept from the live gathering", "noor");
  };

  /* ---- run grouping: one identity per breath of speech,
          with the day's seams kept visible ---- */
  const runs = useMemo(() => {
    const out: { m: Msg; first: boolean; last: boolean; showDay: boolean }[] = [];
    filtered.forEach((m, i) => {
      const prev = filtered[i - 1];
      const next = filtered[i + 1];
      const breakBefore = !prev || prev.who !== m.who || m.kind === "system" || prev.kind === "system" || m.kind === "celebrate" || prev.kind === "celebrate";
      const breakAfter = !next || next.who !== m.who || next.kind === "system" || m.kind === "system" || next.kind === "celebrate" || m.kind === "celebrate";
      const showDay = isDayToken(m.at) && (!prev || prev.at !== m.at);
      out.push({ m, first: breakBefore, last: breakAfter, showDay });
    });
    return out;
  }, [filtered]);

  const anyTrayOpen = emojiOpen || stickerOpen || attachOpen;
  
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* ---- header ---- */}
      <div className="flex items-center gap-3 pb-3">
        {onBack && (
          <button onClick={onBack} className="glass glass--veil flex h-9 w-9 shrink-0 items-center justify-center rounded-full" aria-label="Back to conversations">
            <ChevronLeft size={15} color="var(--l-60)" />
          </button>
        )}
        <ConvoAvatar c={convo} size={38} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[0.95rem] font-medium text-[var(--l-100)]">{convo.title}</p>
          <p className="mono mt-0.5 truncate text-[0.54rem] tracking-[0.14em] text-[var(--l-20)]">
            {typing ? (
              <span style={{ color: "var(--noor)" }}>{typing.toUpperCase()} IS TYPING…</span>
            ) : convo.live ? (
              `${convo.live.audience} GATHERED · THE ROOM IS OPEN`
            ) : convo.kind === "dm" ? (
              convo.online ? "PRESENT NOW" : "LAST SEEN YESTERDAY"
            ) : (
              `${convo.members} MEMBERS`
            )}
          </p>
        </div>
        <button
          onClick={() => setSearchOpen((s) => !s)}
          aria-expanded={searchOpen}
          aria-label="Search in conversation"
          className="glass glass--veil flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
        >
          <Search size={13} color={searchOpen ? "var(--noor)" : "var(--l-60)"} />
        </button>
        <button
          onClick={() => { setMutedSelf((m) => !m); say(mutedSelf ? "Notifications returned" : "This conversation rests — muted", "noor"); }}
          aria-label={mutedSelf ? "Unmute conversation" : "Mute conversation"}
          className="glass glass--veil flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
        >
          {mutedSelf ? <BellOff size={13} color="var(--noor)" /> : <Bell size={13} color="var(--l-60)" />}
        </button>
      </div>

      {/* search row */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: DUR.swift }} className="overflow-hidden">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search these words…"
              aria-label="Search messages in this conversation"
              className="mb-3 w-full rounded-full bg-[var(--s-2)] px-4.5 py-2.5 text-[0.86rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
              style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* pinned banner */}
      <AnimatePresence>
        {pinned && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mb-3 flex items-center gap-2.5 rounded-[var(--r-sm)] px-4 py-2.5"
            style={{ background: "rgba(239,230,209,0.06)", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.18)" }}
          >
            <Pin size={11} color="var(--noor)" />
            <span className="min-w-0 flex-1 truncate text-[0.78rem] text-[var(--l-60)]">{pinned.text}</span>
            <button onClick={() => { setPinned(null); say("Unpinned", "ok"); }} aria-label="Unpin message" className="text-[var(--l-20)] hover:text-[var(--l-60)]">
              <X size={11} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ---- messages ---- */}
      <div ref={scrollRef} className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto py-1" style={{ scrollbarWidth: "none" }}>
        {convo.kind === "live" && (
          <p className="mono self-center rounded-full bg-[var(--stamp-chip)] px-4 py-1.5 text-[0.5rem] tracking-[0.16em] text-[var(--stamp-chip-ink)] backdrop-blur-sm">
            THE ROOM SPEAKS — WORDS LIVE AND PASSING, NOOR&apos;S KEPT
          </p>
        )}
        <AnimatePresence initial={false}>
          {runs.map(({ m, first, last, showDay }, i) => (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: DUR.glide, ease: EASE.rise }}
              style={{ marginTop: i === 0 ? 0 : showDay ? 14 : first ? 16 : 3 }}
            >
              {showDay && (
                <p className="mono mb-3 self-center rounded-full bg-[var(--stamp-chip)] px-4 py-1.5 text-[0.5rem] tracking-[0.16em] text-[var(--stamp-chip-ink)]">{m.at}</p>
              )}
              <MessageBubble
                key={m.id}
                m={m}
                convo={convo}
                mineWord={myReactions[m.id]}
                onActions={() => setActionsFor(m.id)}
                group={{ first, last }}
                onPollVote={vote}
                onQuizAnswer={answer}
                onOpenVideo={openVideo}
                onToast={say}
                onAskNoor={askNoor}
              />
            </motion.div>
          ))}
        </AnimatePresence>
        {filtered.length === 0 && query.trim() && (
          <p className="mono self-center px-2 py-6 text-[0.56rem] tracking-[0.14em] text-[var(--l-20)]">NO WORDS ANSWER TO “{query.trim().toUpperCase()}”</p>
        )}
        {typing && (
          <div className="flex items-center gap-2.5 pl-11">
            <span className="flex items-center gap-1 rounded-full px-3.5 py-2.5" style={{ background: "rgba(255,255,255,0.05)" }}>
              {[0, 1, 2].map((d) => (
                <motion.span
                  key={d}
                  className="h-1 w-1 rounded-full"
                  style={{ background: "var(--l-40)" }}
                  animate={{ opacity: [0.25, 1, 0.25] }}
                  transition={{ duration: 1.4, repeat: Infinity, delay: d * 0.2 }}
                />
              ))}
            </span>
            <span className="mono text-[0.5rem] tracking-[0.14em] text-[var(--l-20)]">{typing.toUpperCase()} IS HERE</span>
          </div>
        )}
      </div>

      {/* ---- reply draft ---- */}
      <AnimatePresence>
        {replyDraft && (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} className="mb-2 flex items-center gap-3 rounded-[var(--r-sm)] px-4 py-2.5" style={{ background: "rgba(255,255,255,0.04)", boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
            <Reply size={11} color="var(--noor)" />
            <span className="min-w-0 flex-1">
              <span className="mono block text-[0.5rem] tracking-[0.12em] text-[var(--noor-deep)]">REPLYING TO {nameOf(replyDraft.who, convo).toUpperCase()}</span>
              <span className="block truncate text-[0.76rem] text-[var(--l-40)]">{replyDraft.text || replyDraft.kind}</span>
            </span>
            <button onClick={() => setReplyDraft(null)} aria-label="Cancel reply" className="text-[var(--l-20)] hover:text-[var(--l-60)]"><X size={12} /></button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* mention picker */}
      <AnimatePresence>
        {mentionFor && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} className="mb-2 flex flex-wrap gap-2">
            {Object.entries(ctx?.people ?? {}).filter(([, p]) => !!p && p.name).map(([pid, p]) => (
              <button
                key={pid}
                onClick={() => { setDraft((d) => `${d}${d && !d.endsWith(" ") ? " " : ""}@${p.name.split(" ")[0]} `); setMentionFor(false); }}
                className="glass glass--veil flex items-center gap-2 rounded-full px-3.5 py-2 text-[0.78rem] text-[var(--l-80)]"
              >
                <Avatar initials={p.initials ?? p.name.slice(0, 2).toUpperCase()} size={20} /> @{p.name.split(" ")[0]}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* emoji tray */}
      <AnimatePresence>
        {emojiOpen && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10, transition: { duration: 0.15 } }} transition={{ duration: DUR.glide, ease: EASE.rise }} className="glass glass--veil grain mb-2.5 rounded-[var(--r-md)] p-4">
            {EMOJI_SETS.map((set) => (
              <div key={set.name} className="mb-2.5 last:mb-0">
                <p className="mono mb-2 text-[0.5rem] tracking-[0.16em] text-[var(--l-20)]">{set.name}</p>
                <div className="flex flex-wrap gap-1.5">
                  {set.items.map((e, i) => (
                    <button
                      key={`${e}-${i}`}
                      onClick={() => { setDraft((d) => d + e); setEmojiOpen(false); }}
                      className="flex h-11 w-11 items-center justify-center rounded-[var(--r-sm)] text-[1.15rem] transition-colors hover:bg-[rgba(255,255,255,0.07)]"
                      aria-label={`Insert ${e}`}
                    >
                      {e}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* sticker tray — glass word-tiles, the house language */}
      <AnimatePresence>
        {stickerOpen && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10, transition: { duration: 0.15 } }} transition={{ duration: DUR.glide, ease: EASE.rise }} className="glass glass--veil grain mb-2.5 rounded-[var(--r-md)] p-4">
            <p className="mono mb-3 text-[0.5rem] tracking-[0.16em] text-[var(--l-20)]">STICKERS · WORDS OF LIGHT</p>
            <div className="grid grid-cols-3 gap-2">
              {STICKERS.map((st) => (
                <button
                  key={st.id}
                  onClick={() => { push({ id: `me-${Date.now()}`, who: "me", kind: "sticker", stickerAr: st.ar, text: "", at: nowAt(), receipt: "sent" }); setStickerOpen(false); }}
                  className="glass flex min-h-[84px] flex-col items-center justify-center gap-1.5 rounded-[var(--r-md)] px-2 py-3 transition-all hover:glow-warm"
                  aria-label={`Send sticker: ${st.note}`}
                >
                  <span className="ar text-center text-[0.92rem] leading-[1.5] text-[var(--noor)]">{st.ar}</span>
                  <span className="mono text-center text-[0.42rem] tracking-[0.12em] text-[var(--l-20)]">{st.note}</span>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* attach menu — every choice opens a real picker and keeps the real file */}
      <AnimatePresence>
        {attachOpen && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8, transition: { duration: 0.15 } }} className="glass glass--veil grain mb-2.5 flex flex-col gap-1 rounded-[var(--r-md)] p-2">
            <button
              onClick={() => attach({ accept: "image/*", kind: "image", label: "The image" })}
              className="flex min-h-[46px] items-center gap-3 rounded-[var(--r-sm)] px-4 text-[0.84rem] text-[var(--l-80)] transition-colors hover:bg-[rgba(255,255,255,0.05)]"
            >
              <ImageIcon size={14} color="var(--noor)" /> A photo or screenshot
            </button>
            <button
              onClick={() => attach({ accept: "application/pdf,.doc,.docx,.txt,.md", kind: "doc", label: "The document" })}
              className="flex min-h-[46px] items-center gap-3 rounded-[var(--r-sm)] px-4 text-[0.84rem] text-[var(--l-80)] transition-colors hover:bg-[rgba(255,255,255,0.05)]"
            >
              <FileText size={14} color="var(--noor)" /> A document
            </button>
            <button
              onClick={() => { setAttachOpen(false); setPollOpen(true); }}
              className="flex min-h-[46px] items-center gap-3 rounded-[var(--r-sm)] px-4 text-[0.84rem] text-[var(--l-80)] transition-colors hover:bg-[rgba(255,255,255,0.05)]"
            >
              <BarChart3 size={14} color="var(--noor)" /> A poll — gather the room
            </button>
            <button
              onClick={() => { setAttachOpen(false); setQuizOpen(true); }}
              className="flex min-h-[46px] items-center gap-3 rounded-[var(--r-sm)] px-4 text-[0.84rem] text-[var(--l-80)] transition-colors hover:bg-[rgba(255,255,255,0.05)]"
            >
              <GraduationCap size={14} color="var(--noor)" /> A quiz — teach in place
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* the keeping line — uploads state themselves, briefly */}
      {uploading && (
        <p className="mono mb-2 px-2 text-[0.56rem] tracking-[0.14em] text-[var(--noor-deep)]" role="status">
          {uploading.toUpperCase()}
        </p>
      )}

      {/* ---- the composer — premium, multiline, honest --------------------
           one field that grows with the thought: ↵ sends, ⇧↵ breaks
           the line, the draft survives the reload, and the voice is
           a real recording, never a timer in a costume. */}
      <div
        className="mt-1 flex items-end gap-1 rounded-[26px] px-2 py-2"
        style={{ background: "var(--s-2)", boxShadow: anyTrayOpen || recording ? "inset 0 0 0 1px rgba(239,230,209,0.25)" : "inset 0 0 0 1px var(--l-06)" }}
      >
        <div className="flex items-center gap-0.5 pb-1">
          <TrayBtn on={emojiOpen} onClick={() => { setEmojiOpen(!emojiOpen); closeTraysExcept("emoji"); }} icon={Smile} label="Emoji" />
          <TrayBtn on={stickerOpen} onClick={() => { setStickerOpen(!stickerOpen); closeTraysExcept("sticker"); }} icon={Sparkles} label="Stickers" />
          <TrayBtn on={attachOpen} onClick={() => { setAttachOpen(!attachOpen); closeTraysExcept("attach"); }} icon={Paperclip} label="Attach" />
        </div>
        <div className="relative min-w-0 flex-1">
          {replyDraft && !recording && (
            <p className="mono absolute -top-6 left-1 max-w-full truncate text-[0.5rem] tracking-[0.12em] text-[var(--l-20)]">
              REPLYING TO {nameOf(replyDraft.who, convo).toUpperCase()} · {replyDraft.text?.slice(0, 34).toUpperCase() || replyDraft.kind.toUpperCase()}
            </p>
          )}
          <textarea
            ref={textRef}
            value={recording ? "" : draft}
            onChange={(e) => {
              if (recording) return;
              setDraft(e.target.value);
              ctx?.setChatDraft(convoId, e.target.value);
              setMentionFor(e.target.value.slice(-1) === "@");
              const el = e.currentTarget;
              el.style.height = "auto";
              el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                send();
                if (textRef.current) textRef.current.style.height = "auto";
              }
            }}
            rows={1}
            placeholder={recording ? "Listening…" : "Write, gently…"}
            aria-label="Message"
            className="max-h-[132px] w-full resize-none bg-transparent py-2.5 text-[0.95rem] leading-[1.6] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
          />
        </div>
        {recording ? (
          <div className="flex shrink-0 items-center gap-1 pb-1">
            <button
              onClick={cancelVoice}
              aria-label="Discard the recording"
              className="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-[rgba(255,255,255,0.06)]"
            >
              <Trash2 size={15} color="var(--l-40)" />
            </button>
            <button
              onClick={sendVoice}
              aria-label="Stop and send the voice note"
              className="relative flex h-10 shrink-0 items-center justify-center rounded-full px-3.5 transition-all"
              style={{ background: "rgba(226,138,118,0.15)", boxShadow: "0 0 0 1px rgba(226,138,118,0.5)" }}
            >
              <span className="mono flex items-center gap-2 text-[0.62rem] tracking-[0.1em] text-[var(--live)]">
                <span className="h-2 w-2 rounded-full anim-glow-pulse" style={{ background: "var(--live)" }} />
                {String(Math.floor(recSecs / 60)).padStart(2, "0")}:{String(recSecs % 60).padStart(2, "0")}
              </span>
            </button>
          </div>
        ) : draft.trim() ? (
          <button onClick={send} className="mb-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all hover:scale-105 active:scale-95" style={{ background: "var(--noor)" }} aria-label="Send message">
            <Send size={14} color="var(--s-2)" />
          </button>
        ) : (
          <button
            onClick={beginVoice}
            aria-label="Record a voice note"
            className="mb-1 relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all hover:bg-[rgba(255,255,255,0.06)]"
          >
            <Mic size={16} color="var(--l-60)" />
          </button>
        )}
      </div>
      <p className="mono mt-2 text-center text-[0.48rem] tracking-[0.16em] text-[var(--l-20)]">
        {recording ? "RECORDING — SEND OR DISCARD" : "↵ SENDS · ⇧↵ BREAKS THE LINE · EVERY WORD STAYS YOURS"}
      </p>

      {/* ---- message actions ---- */}
      <Sheet open={!!actionsFor} onClose={() => setActionsFor(null)} title="The message">
        {actionsMsg && (
          <div className="flex flex-col gap-1.5 pb-3">
            <p className="mono mb-1 px-1 text-[0.5rem] tracking-[0.16em] text-[var(--l-20)]">SPEAK A WORD</p>
            <div className="mb-2 grid grid-cols-4 gap-1.5">
              {REACTION_WORDS.map((k) => (
                <button
                  key={k}
                  onClick={() => { react(actionsMsg.id, k); setActionsFor(null); }}
                  aria-pressed={myReactions[actionsMsg.id] === k}
                  className={`mono min-h-[48px] rounded-[var(--r-sm)] text-[0.56rem] tracking-[0.1em] transition-all ${myReactions[actionsMsg.id] === k ? "text-[var(--noor)] glow-warm" : "text-[var(--l-60)] hover:text-[var(--l-100)]"}`}
                  style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
                >
                  {WORD_LABEL[k].toUpperCase()}
                </button>
              ))}
            </div>
            <div className="hairline my-2" />
            <ActRow icon={Reply} label="Reply" onClick={() => { setReplyDraft(actionsMsg); setActionsFor(null); }} />
            <ActRow icon={Forward} label="Forward…" onClick={() => { setForwardFor(actionsMsg.id); setActionsFor(null); }} />
            <ActRow
              icon={Pin}
              label={pinned?.id === actionsMsg.id ? "Unpin" : "Pin to the top"}
              onClick={() => {
                const wasPinned = pinned?.id === actionsMsg.id;
                setPinned(wasPinned ? null : actionsMsg);
                setActionsFor(null);
                say(wasPinned ? "Unpinned" : "Pinned — the conversation keeps it at the top", "noor");
              }}
            />
            <ActRow icon={Link2} label="Copy the words" onClick={() => { setActionsFor(null); say("The words are in your hand", "ok"); }} />
          </div>
        )}
      </Sheet>

      {/* ---- forward picker ---- */}
      <Sheet open={!!forwardFor} onClose={() => setForwardFor(null)} title="Forward to…">
        <div className="flex flex-col gap-1.5 pb-3">
          {CONVERSATIONS.filter((c) => c.id !== convo.id && !archivedOf(c)).map((c) => (
            <button
              key={c.id}
              onClick={() => { setForwardFor(null); say(`Forwarded to ${c.title}`, "noor"); }}
              className="flex min-h-[52px] items-center gap-3 rounded-[var(--r-sm)] px-3 py-2 text-left transition-colors hover:bg-[rgba(255,255,255,0.05)]"
            >
              <ConvoAvatar c={c} size={34} />
              <span className="text-[0.88rem] text-[var(--l-100)]">{c.title}</span>
            </button>
          ))}
        </div>
      </Sheet>

      {/* ---- the composer's two tables ---- */}
      <PollComposerSheet
        open={pollOpen}
        onClose={() => setPollOpen(false)}
        onSend={(poll) => { push({ id: `me-${Date.now()}`, who: "me", kind: "poll", text: "", at: nowAt(), receipt: "sent", poll }); say("The room has been asked", "noor"); }}
      />
      <QuizComposerSheet
        open={quizOpen}
        onClose={() => setQuizOpen(false)}
        onSend={(quiz) => { push({ id: `me-${Date.now()}`, who: "me", kind: "quiz", text: "", at: nowAt(), receipt: "sent", quiz: { ...quiz, note: quiz.note || "" } }); say("The question stands — Noor will explain the why", "noor"); }}
      />
    </div>
  );

  function closeTraysExcept(keep: "emoji" | "sticker" | "attach") {
    if (keep !== "emoji") setEmojiOpen(false);
    if (keep !== "sticker") setStickerOpen(false);
    if (keep !== "attach") setAttachOpen(false);
  }
  function archivedOf(c: Conversation) { return !!c.archived; }
}

function TrayBtn({ on, onClick, icon: Icon, label }: { on: boolean; onClick: () => void; icon: typeof Smile; label: string }) {
  return (
    <button onClick={onClick} aria-expanded={on} aria-label={label} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-[rgba(255,255,255,0.06)]">
      <Icon size={16} color={on ? "var(--noor)" : "var(--l-60)"} />
    </button>
  );
}

function ActRow({ icon: Icon, label, onClick }: { icon: typeof Reply; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex min-h-[48px] items-center gap-3 rounded-[var(--r-sm)] px-4.5 py-3 text-[0.9rem] text-[var(--l-80)] transition-colors hover:bg-[rgba(255,255,255,0.05)]"
      style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
    >
      <Icon size={14} color="var(--noor)" /> {label}
    </button>
  );
}

/* ============================================================
   THE BUBBLE — every kind has a body, every body has light
   ============================================================ */

export function MessageBubble({
  m, convo, mineWord, onActions,
  group,
  onPollVote, onQuizAnswer, onOpenVideo, onToast, onAskNoor,
}: {
  m: Msg;
  convo: Conversation;
  mineWord?: ReactionKey;
  onActions: () => void;
  /* run grouping — identity lives on the first message of a run,
     receipts on the last; absent means "standalone" (lab behaviour) */
  group?: { first: boolean; last: boolean };
  /* rich speech — polls vote, quizzes answer, clips open, Noor speaks */
  onPollVote?: (msgId: string, optId: string) => void;
  onQuizAnswer?: (msgId: string, idx: number) => void;
  onOpenVideo?: (m: Msg) => void;
  onToast?: (t: string, tone?: "ok" | "noor") => void;
  onAskNoor?: (q: string) => void;
}) {
  const mine = m.who === "me";
  const noor = m.who === "noor";
  const system = m.kind === "system";
  const ctx = useIBALSafe();
  const person = !mine && !noor ? PEOPLE[m.who] : null;
    const { didLongPress: _didLp, ...hold } = useLongPress(onActions);
  const first = group?.first ?? true;
  const last = group?.last ?? true;

  const renderText = (text: string) => {
    const parts = text.split(/(@[A-Za-z]+)/g);
    return parts.map((p, i) =>
      p.startsWith("@") ? (
        <span key={i} className="rounded px-1 text-[var(--noor)]" style={{ background: "rgba(239,230,209,0.10)" }}>{p}</span>
      ) : (
        <span key={i}>{p}</span>
      ),
    );
  };

  /* the room's own joy — full width, outside the run logic */
  if (m.kind === "celebrate" && m.celebrate) {
    return <CelebrateBubble m={m} />;
  }

  if (system) {
    return (
      <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mono self-center rounded-full bg-[var(--stamp-chip)] px-4 py-1.5 text-center text-[0.5rem] tracking-[0.16em] text-[var(--stamp-chip-ink)]">
        {m.text.toUpperCase()}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8, filter: "blur(3px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: DUR.glide, ease: EASE.rise }}
      className={`group flex items-end gap-2.5 ${mine ? "flex-row-reverse" : ""}`}
    >
      <span className="shrink-0 pb-0.5">
        {first ? (
          noor ? (
            <span className="flex h-[30px] w-[30px] items-center justify-center rounded-full" style={{ background: "rgba(183,169,216,0.12)", boxShadow: "inset 0 0 0 1px rgba(183,169,216,0.3)" }}>
              <Sparkles size={12} color="var(--aura-violet)" />
            </span>
          ) : (
            <Avatar initials={mine ? ctx?.user?.initials ?? "IB" : person?.initials ?? convo.title.slice(0, 2).toUpperCase()} size={30} tone={mine ? "noor" : "default"} />
          )
        ) : (
          <span className="block w-[30px]" aria-hidden />
        )}
      </span>

      <div className={`flex min-w-0 max-w-[82%] flex-col ${mine ? "items-end" : "items-start"}`}>
        {!mine && first && (
          <p className="mono mb-1 px-1 text-[0.5rem] tracking-[0.14em]" style={{ color: noor ? "var(--aura-violet)" : "var(--l-20)" }}>
            {nameOf(m.who, convo).toUpperCase()}
          </p>
        )}

        {/* reply quote */}
        {m.replyTo && (
          <div className="mb-1 max-w-full rounded-[var(--r-sm)] border-l-2 px-3.5 py-2" style={{ borderColor: "rgba(239,230,209,0.4)", background: "rgba(255,255,255,0.03)" }}>
            <p className="mono text-[0.48rem] tracking-[0.12em] text-[var(--noor-deep)]">{m.replyTo.who.toUpperCase()}</p>
            <p className="mt-0.5 truncate text-[0.74rem] text-[var(--l-40)]">{m.replyTo.text}</p>
          </div>
        )}

        {/* the body — the tail corner sits where the speaker speaks,
            joined runs wear smooth corners.
            READABILITY LAW: a message is a solid surface, never a
            ghost. Communication outranks glass. */}
        <div
          onDoubleClick={onActions}
          {...hold}
          className={`relative min-w-0 rounded-[var(--r-md)] ${first ? (mine ? "rounded-br-[var(--r-xs)]" : "rounded-bl-[var(--r-xs)]") : ""} ${m.kind === "poll" || m.kind === "quiz" || m.kind === "summary" ? "p-2.5" : "px-4 py-3"}`}
          style={{
            background: mine
              ? "var(--bubble-mine)"
              : noor
                ? "var(--bubble-noor)"
                : "var(--bubble-theirs)",
            boxShadow: mine
              ? "inset 0 0 0 1px var(--bubble-mine-border)"
              : noor
                ? "inset 0 0 0 1px var(--bubble-noor-border)"
                : "inset 0 0 0 1px var(--bubble-theirs-border)",
          }}
        >
          {m.kind === "text" && (
            <p className="text-[0.94rem] leading-[1.62]" style={{ color: noor ? "var(--bubble-noor-ink)" : mine ? "var(--bubble-mine-ink)" : "var(--bubble-theirs-ink)" }}>
              {renderText(m.text)}
            </p>
          )}

          {m.kind === "voice" && (
            <VoiceBubble m={m} mine={mine} />
          )}

          {m.kind === "video" && m.video && (
            <VideoBubble m={m} mine={mine} onOpen={() => onOpenVideo?.(m)} />
          )}

          {m.kind === "poll" && m.poll && (
            <PollBubble m={m} mine={mine} convo={convo} onVote={(optId) => onPollVote?.(m.id, optId)} />
          )}

          {m.kind === "quiz" && m.quiz && (
            <QuizBubble m={m} convo={convo} onAnswer={(idx) => onQuizAnswer?.(m.id, idx)} onToast={onToast} />
          )}

          {m.kind === "summary" && (
            <SummaryBubble m={m} onToast={onToast} onAskNoor={onAskNoor} />
          )}

          {m.kind === "image" && (
            <div className="flex flex-col gap-2">
              {m.media ? (
                <MediaImage m={m} mine={mine} />
              ) : (
                <div className="relative h-36 w-56 max-w-full overflow-hidden rounded-[var(--r-sm)] sm:w-64" style={{ background: "linear-gradient(160deg, rgba(239,230,209,0.14), rgba(183,169,216,0.10) 60%, rgba(255,255,255,0.04))" }}>
                  <div className="grain absolute inset-0" />
                  <div className="absolute inset-3 rounded-t-full border border-[rgba(255,255,255,0.14)]" />
                  <p className="ar absolute bottom-2 left-0 right-0 text-center text-[1rem] text-[var(--noor)]">الْبُرُوج</p>
                </div>
              )}
              {m.text && <p className="text-[0.8rem] leading-[1.5] text-[var(--l-60)]">{m.text}</p>}
            </div>
          )}

          {m.kind === "doc" && m.doc && (
            <button
              onClick={() => openDoc(m)}
              className="group/doc flex w-[264px] max-w-full flex-col overflow-hidden rounded-[var(--r-md)] text-left" style={{ boxShadow: "inset 0 0 0 1px var(--l-10)" }} aria-label={`Open document: ${m.doc.name}`}
            >
              <span className="flex items-center gap-3 px-4 py-3.5" style={{ background: "rgba(239,230,209,0.07)" }}>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--r-sm)]" style={{ background: "rgba(239,230,209,0.10)", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.2)" }}>
                  <FileText size={16} color="var(--noor)" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.88rem] leading-[1.4] text-[var(--l-100)]">{m.doc.name}</span>
                  <span className="mono mt-1 block text-[0.5rem] tracking-[0.12em] text-[var(--l-20)]">{m.media ? m.media.mime.split("/")[1]?.toUpperCase() ?? "FILE" : "PDF"} · {m.doc.size.toUpperCase()}</span>
                </span>
              </span>
              <span className="flex items-center justify-between px-4 py-2.5 transition-colors group-hover/doc:bg-[rgba(255,255,255,0.05)]" style={{ background: "rgba(255,255,255,0.03)" }}>
                <span className="mono text-[0.5rem] tracking-[0.14em] text-[var(--noor-deep)]">{m.media ? "OPEN IN HAND" : "STUDY SHEET"}</span>
                <span className="mono flex items-center gap-1 text-[0.5rem] tracking-[0.14em] text-[var(--l-40)] transition-colors group-hover/doc:text-[var(--noor)]">OPEN <ChevronRight size={10} /></span>
              </span>
            </button>
          )}

          {m.kind === "sticker" && (
            <span className="glass flex min-h-[72px] min-w-[120px] items-center justify-center rounded-[var(--r-md)] px-5 py-4">
              <span className="ar text-center text-[1.15rem] leading-[1.5] text-[var(--noor)] text-glow">{m.stickerAr}</span>
            </span>
          )}
        </div>

        {/* reactions + receipt row — receipts live on the last of a run */}
        <div className={`mt-1 flex items-center gap-2 px-1 ${mine ? "flex-row-reverse" : ""}`}>
          {m.reactions && Object.entries(m.reactions).filter(([, n]) => n > 0).map(([k, n]) => (
            <span
              key={k}
              className={`mono rounded-full px-2 py-0.5 text-[0.5rem] tracking-[0.08em] ${mineWord === k ? "text-[var(--noor)]" : "text-[var(--l-40)]"}`}
              style={{ background: mineWord === k ? "rgba(239,230,209,0.14)" : "rgba(255,255,255,0.05)", boxShadow: mineWord === k ? "inset 0 0 0 1px rgba(239,230,209,0.3)" : "none" }}
            >
              {WORD_LABEL[k as ReactionKey]} {n > 1 ? `· ${n}` : ""}
            </span>
          ))}
          {last && (
            <span className="mono flex items-center gap-1.5 text-[0.48rem] tracking-[0.1em] text-[var(--l-20)]">
              {m.at}
              {mine && m.receipt && (
                m.receipt === "sent" ? <Check size={11} color="var(--l-20)" />
                  : m.receipt === "delivered" ? <CheckCheck size={11} color="var(--l-20)" />
                    : <CheckCheck size={11} color="var(--noor)" />
              )}
              {m.pinned && <Pin size={9} color="var(--noor-deep)" />}
            </span>
          )}
        </div>
      </div>

      {/* actions — hover affordance on desktop, always reachable via double tap */}
      <button
        onClick={onActions}
        aria-label="Message actions — react, reply, forward, pin, copy"
        className="mb-5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--l-20)] opacity-0 transition-all hover:bg-[rgba(255,255,255,0.07)] hover:text-[var(--l-80)] focus:opacity-100! max-lg:opacity-100!"
      >
        <Smile size={13} />
      </button>
    </motion.div>
  );
}

/* a real image behind a bubble — loaded from the vault, object URL leased
   for the lifetime of the view and revoked when it unmounts. Seeded
   messages without a file keep their designed gradient. */
function MediaImage({ m, mine }: { m: Msg; mine: boolean }) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const mediaKey = m.media?.key;
  useEffect(() => {
    let alive = true;
    let leased: string | null = null;
    if (!mediaKey) return;
    vaultURL(mediaKey).then((u) => {
      if (!alive) { revokeURL(u); return; }
      leased = u;
      if (u) setUrl(u); else setFailed(true);
    });
    return () => { alive = false; if (leased) revokeURL(leased); };
  }, [mediaKey]);
  const ratio = m.media?.w && m.media?.h ? m.media.w / m.media.h : 16 / 9;
  return (
    <button
      onClick={() => { if (url) window.open(url, "_blank"); }}
      className="relative block max-w-full overflow-hidden rounded-[var(--r-sm)]"
      style={{ width: mine ? 248 : 256, aspectRatio: `${ratio}`, background: "rgba(255,255,255,0.04)" }}
      aria-label="Open image"
    >
      {url ? (
        <img src={url} alt={m.text || "Shared image"} className="h-full w-full object-cover" />
      ) : failed ? (
        <span className="mono flex h-full w-full items-center justify-center text-[0.5rem] tracking-[0.14em] text-[var(--l-20)]">IMAGE LEFT THE VAULT</span>
      ) : (
        <span className="flex h-full w-full items-center justify-center">{
          <motion.span animate={{ opacity: [0.3, 0.8, 0.3] }} transition={{ duration: 1.6, repeat: Infinity }} className="h-4 w-4 rounded-full" style={{ background: "var(--l-20)" }} />
        }</span>
      )}
    </button>
  );
}

/* a real document opens — the vault hands the file back */
async function openDoc(m: Msg) {
  if (!m.media) return;
  const url = await vaultURL(m.media.key);
  if (url) window.open(url, "_blank");
}

/* the voice note — a held breath with a waveform.
   Premium: it seeks to any breath, bends time (1× · 1.5× · 2×),
   keeps highlights where Noor can find them, and carries her
   summary beneath the words. When a real recording sits behind
   the bubble, a real <audio> element carries it — true duration,
   true position, true speed. */
function VoiceBubble({ m, mine }: { m: Msg; mine: boolean }) {
  const [playing, setPlaying] = useState(false);
  const [pos, setPos] = useState(0);
  const [speed, setSpeed] = useState<1 | 1.5 | 2>(1);
  const [kept, setKept] = useState(false);
  const [audioURL, setAudioURL] = useState<string | null>(null);
  const [peaks, setPeaks] = useState<number[] | null>(null);
  const [realDur, setRealDur] = useState<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const dur = realDur ?? m.dur ?? 12;
  const bars = useMemo(
    () => peaks ?? Array.from({ length: 28 }, (_, i) => 5 + ((i * 7) % 13) + (i % 3)),
    [peaks],
  );
  const waveRef = useRef<HTMLDivElement>(null);

  /* a real recording loads once — blob, waveform, true length */
  useEffect(() => {
    if (!m.media) return;
    let alive = true;
    let leased: string | null = null;
    (async () => {
      const v = await getMedia(m.media!.key);
      if (!alive || !v) return;
      const u = URL.createObjectURL(v.blob);
      leased = u;
      setAudioURL(u);
      const p = await peaksFrom(v.blob, 56);
      if (alive && p.length) setPeaks(p.map((x) => Math.max(0.12, Math.min(1, x))));
    })();
    return () => { alive = false; if (leased) revokeURL(leased); };
  }, [m.media]);

  const stopClock = () => setPlaying(false);

  /* the simulated clock only runs when there is no real audio behind it */
  useEffect(() => {
    if (!playing || audioRef.current) return;
    const step = 0.5 * speed;
    const iv = setInterval(() => {
      setPos((p) => {
        if (p + step >= dur) { setPlaying(false); return 0; }
        return p + step;
      });
    }, 500);
    return () => clearInterval(iv);
  }, [playing, dur, speed]);

  const seek = (clientX: number) => {
    const el = waveRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
    const next = pct * dur;
    setPos(next);
    if (audioRef.current) audioRef.current.currentTime = next;
  };

  const toggle = () => {
    const a = audioRef.current;
    if (a) {
      if (playing) { a.pause(); stopClock(); }
      else {
        a.playbackRate = speed;
        a.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
      }
    } else {
      setPlaying((p) => !p);
    }
  };

  const bumpSpeed = () => {
    const next = (speed === 1 ? 1.5 : speed === 1.5 ? 2 : 1) as 1 | 1.5 | 2;
    setSpeed(next);
    if (audioRef.current) audioRef.current.playbackRate = next;
  };

  const pct = dur > 0 ? pos / dur : 0;

  return (
    <div className="flex min-w-[232px] flex-col gap-1.5">
      {audioURL && (
        <audio
          ref={audioRef}
          src={audioURL}
          preload="metadata"
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) setRealDur(Math.round(d));
          }}
          onTimeUpdate={(e) => setPos(e.currentTarget.currentTime)}
          onEnded={() => { setPlaying(false); setPos(0); }}
          className="hidden"
        />
      )}
      <div className="flex items-center gap-3">
        <button
          onClick={toggle}
          aria-label={playing ? "Pause voice note" : "Play voice note"}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all hover:scale-105"
          style={{ background: mine ? "var(--accent-solid)" : "var(--glass-fill-c)", boxShadow: "inset 0 0 0 1px var(--edge-a)" }}
        >
          {playing ? <Pause size={13} color="var(--s-2)" /> : <Play size={13} color={mine ? "var(--s-2)" : "var(--noor)"} className="ml-0.5" />}
        </button>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div
            ref={waveRef}
            role="slider"
            aria-label="Seek the voice note"
            aria-valuenow={Math.round(pos)}
            aria-valuemin={0}
            aria-valuemax={dur}
            tabIndex={0}
            onClick={(e) => seek(e.clientX)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") setPos((p) => Math.min(dur, p + 2));
              if (e.key === "ArrowLeft") setPos((p) => Math.max(0, p - 2));
            }}
            className="flex h-8 cursor-pointer items-center gap-[2px]"
            aria-hidden={false}
          >
            {bars.map((h, i) => {
              const hv = Math.max(4, (h > 1.01 ? h * 26 : h * 1.6));
              const lit = i / bars.length <= pct;
              return (
                <span
                  key={i}
                  className="w-[3px] rounded-full transition-colors duration-200"
                  style={{ height: Math.min(26, hv), background: lit ? "var(--noor)" : "rgba(255,255,255,0.22)", boxShadow: lit ? "0 0 6px rgba(239,230,209,0.5)" : "none" }}
                />
              );
            })}
          </div>
          <p className="mono flex items-center gap-2 text-[0.5rem] tracking-[0.12em] text-[var(--l-20)]">
            {playing || pos > 0 ? `${Math.floor(pos)}″ / ${dur}″` : `${dur}″ VOICE`}
            <button
              onClick={bumpSpeed}
              aria-label={`Playback speed ${speed}×`}
              className="mono rounded-full px-1.5 py-0.5 text-[0.5rem] tracking-[0.08em] text-[var(--l-60)] transition-colors hover:text-[var(--noor)]"
              style={{ boxShadow: "inset 0 0 0 1px var(--l-10)" }}
            >
              {speed}×
            </button>
          </p>
        </div>
        <button
          onClick={() => setKept((k) => !k)}
          aria-label={kept ? "Highlight kept" : "Save this as a highlight"}
          aria-pressed={kept}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-all hover:bg-[rgba(255,255,255,0.07)]"
          style={kept ? { background: "rgba(239,230,209,0.12)", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.3)" } : undefined}
        >
          {kept ? <BookmarkCheck size={13} color="var(--noor)" /> : <Bookmark size={13} color="var(--l-40)" />}
        </button>
      </div>
      {kept && (
        <p className="mono self-start rounded-full px-2.5 py-1 text-[0.46rem] tracking-[0.14em] text-[var(--noor-deep)]" style={{ background: "rgba(239,230,209,0.07)" }}>
          {pos > 0
            ? `HIGHLIGHT KEPT · NOOR HOLDS THE BREATH AT ${Math.floor(pos)}″`
            : "HIGHLIGHT KEPT · NOOR HOLDS IT WITH THE NOTE"}
        </p>
      )}
      {m.text && (
        <p className="text-[0.76rem] leading-[1.55]" style={{ color: mine ? "var(--l-60)" : "rgba(244,241,234,0.75)" }}>
          <span className="mono mr-1.5 text-[0.46rem] tracking-[0.14em]" style={{ color: "var(--aura-violet)" }}>TRANSCRIPT</span>
          {m.text}
        </p>
      )}
      {m.summary && (
        <p className="rounded-[var(--r-sm)] px-3 py-2 text-[0.74rem] leading-[1.55]" style={{ background: "var(--bubble-note)", color: "var(--bubble-note-ink)" }}>
          <span className="mono mr-1.5 inline-flex items-center gap-1 text-[0.46rem] tracking-[0.14em]" style={{ color: "var(--aura-violet)" }}>
            <Sparkles size={9} /> NOOR&apos;S SUMMARY
          </span>
          <br />
          {m.summary}
        </p>
      )}
    </div>
  );
}

/* ============================================================
   RICH SPEECH — clips, polls, quizzes, Noor's summaries and
   the room's joy. Each kind teaches or gathers; none of them
   decorate. PROMOTED FROM THE LABORATORY BENCH.
   ============================================================ */

const CELEBRATE_ICONS = {
  sparkles: Sparkles,
  flame: Flame,
  moon: MoonStar,
  cap: GraduationCap,
  users: UserPlus,
} as const;

/* the room's joy — a full-width breath of warm light */
function CelebrateBubble({ m }: { m: Msg }) {
  const c = m.celebrate!;
  const Icon = CELEBRATE_ICONS[c.icon] ?? Sparkles;
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97, filter: "blur(4px)" }}
      animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
      transition={{ duration: DUR.glide, ease: EASE.rise }}
      className="glass glass--prism grain relative mx-auto w-full max-w-[94%] self-center overflow-hidden rounded-[var(--r-lg)] px-5 py-4"
      style={{ boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.24), 0 0 44px -18px rgba(239,230,209,0.45)" }}
      role="status"
    >
      <div aria-hidden className="absolute inset-x-0 top-0 h-16" style={{ background: "radial-gradient(60% 100% at 50% 0%, rgba(239,230,209,0.16), transparent 80%)" }} />
      <div className="relative flex items-center gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full" style={{ background: "rgba(239,230,209,0.10)", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.3)" }}>
          <Icon size={16} color="var(--noor)" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="serif truncate text-[1.02rem] text-[var(--l-100)]">{c.head}</p>
          <p className="mono mt-1 truncate text-[0.5rem] tracking-[0.16em] text-[var(--l-20)]">{c.note}</p>
        </div>
        <span className="mono shrink-0 text-[0.48rem] tracking-[0.1em] text-[var(--l-20)]">{m.at}</span>
      </div>
    </motion.div>
  );
}

/* a clip travels as a small stage — its opening is a real act */
function VideoBubble({ m, mine: _mine, onOpen }: { m: Msg; mine: boolean; onOpen: () => void }) {
  const v = m.video!;
  return (
    <div className="w-[264px] max-w-full">
      <button
        onClick={onOpen}
        aria-label={`Play clip: ${v.label}`}
        className="group/vid relative block w-full overflow-hidden rounded-[var(--r-sm)] transition-transform duration-300 hover:scale-[1.015] active:scale-[0.99]"
        style={{
          aspectRatio: "16 / 10",
          background: "linear-gradient(155deg, rgba(239,230,209,0.16), rgba(183,169,216,0.12) 55%, rgba(255,255,255,0.05))",
          boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.14)",
        }}
      >
        <div className="grain absolute inset-0" />
        <div aria-hidden className="absolute inset-x-6 top-3 rounded-t-full" style={{ boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.14)" }} />
        <span className="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full transition-all duration-300 group-hover/vid:scale-110" style={{ background: "rgba(5,5,6,0.55)", boxShadow: "0 0 0 1px rgba(239,230,209,0.4)" }}>
          <Play size={16} color="var(--noor)" className="ml-0.5" />
        </span>
        <span className="mono absolute bottom-2.5 right-2.5 rounded-full bg-black/55 px-2 py-1 text-[0.5rem] tracking-[0.1em] text-[var(--l-60)] backdrop-blur-sm">{v.dur}</span>
        <span className="mono absolute left-3 top-3 text-[0.44rem] tracking-[0.16em] text-[var(--l-20)]">{v.note}</span>
      </button>
      <p className="mt-2 text-[0.8rem] font-medium leading-[1.4]" style={{ color: "var(--bubble-choice-ink)" }}>{v.label}</p>
      {m.text && <p className="mt-1 text-[0.76rem] leading-[1.5]" style={{ color: "var(--l-60)" }}>{m.text}</p>}
    </div>
  );
}

/* the room gathers its voice — one tap joins the tally.
   The tally itself is the truth: the vote handler moves the
   counts; the bubble only renders what they now say. */
function PollBubble({ m, mine: _mine, convo, onVote }: { m: Msg; mine: boolean; convo: Conversation; onVote: (optId: string) => void }) {
  const p = m.poll!;
  const total = p.options.reduce((n, o) => n + o.votes, 0);
  return (
    <div className="flex w-[300px] max-w-full flex-col gap-2.5 px-1.5 py-1">
      <p className="mono flex items-center gap-1.5 text-[0.46rem] tracking-[0.16em] text-[var(--l-20)]">
        <BarChart3 size={10} color="var(--noor)" /> POLL · {nameOf(m.who, convo).toUpperCase()}
      </p>
      <p className="text-[0.9rem] font-medium leading-[1.45]" style={{ color: "var(--bubble-choice-ink)" }}>{p.q}</p>
      <div className="flex flex-col gap-1.5" role="group" aria-label={p.q}>
        {p.options.map((o) => {
          const share = total === 0 ? 0 : Math.round((o.votes / total) * 100);
          const chosen = p.myVote === o.id;
          return (
            <button
              key={o.id}
              onClick={() => onVote(o.id)}
              aria-pressed={chosen}
              className={`group/opt relative flex min-h-[42px] w-full items-center gap-2 overflow-hidden rounded-[var(--r-sm)] px-3.5 py-2 text-left transition-all ${chosen ? "text-[var(--noor)]" : "text-[rgba(244,241,234,0.9)] hover:text-[var(--l-100)]"}`}
              style={{ boxShadow: chosen ? "inset 0 0 0 1px rgba(239,230,209,0.4)" : "inset 0 0 0 1px var(--l-10)" }}
            >
              <motion.span
                aria-hidden
                className="absolute inset-y-0 left-0"
                style={{ background: chosen ? "rgba(239,230,209,0.13)" : "rgba(255,255,255,0.055)" }}
                initial={false}
                animate={{ width: `${share}%` }}
                transition={{ duration: DUR.glide, ease: EASE.rise }}
              />
              <span className="relative min-w-0 flex-1 truncate text-[0.82rem]">{o.label}</span>
              {chosen && <span className="mono relative shrink-0 text-[0.42rem] tracking-[0.12em]">YOUR VOTE</span>}
              <span className="mono relative shrink-0 text-[0.56rem] text-[var(--l-20)]">{share}%</span>
            </button>
          );
        })}
      </div>
      <p className="mono text-[0.44rem] tracking-[0.14em] text-[var(--l-20)]">
        {total + (p.myVote ? 0 : 0)} VOTES · {p.closed ? "CLOSED" : "OPEN · TAP TO JOIN"}
      </p>
    </div>
  );
}

/* a question that teaches in place — answered where it was asked */
function QuizBubble({ m, convo, onAnswer, onToast }: { m: Msg; convo: Conversation; onAnswer: (idx: number) => void; onToast?: (t: string, tone?: "ok" | "noor") => void }) {
  const q = m.quiz!;
  const answered = q.my != null;
  const correct = q.my === q.answer;
  const [kept, setKept] = useState(false);
  const LETTERS = ["A", "B", "C", "D", "E"];
  return (
    <div className="flex w-[320px] max-w-full flex-col gap-2.5 px-1.5 py-1">
      <p className="mono flex items-center gap-1.5 text-[0.46rem] tracking-[0.16em] text-[var(--l-20)]">
        <GraduationCap size={10} color="var(--noor)" /> QUIZ · {nameOf(m.who, convo).toUpperCase()}
      </p>
      <p className="text-[0.9rem] font-medium leading-[1.45]" style={{ color: "var(--bubble-choice-ink)" }}>{q.q}</p>
      <div className="flex flex-col gap-1.5" role="group" aria-label={q.q}>
        {q.options.map((label, i) => {
          const isAnswer = i === q.answer;
          const isMine = q.my === i;
          return (
            <button
              key={i}
              disabled={answered}
              onClick={() => onAnswer(i)}
              aria-pressed={isMine}
              className="flex min-h-[42px] w-full items-center gap-2.5 rounded-[var(--r-sm)] px-3 py-2 text-left transition-all disabled:cursor-default"
              style={{
                boxShadow:
                  answered && isAnswer
                    ? "inset 0 0 0 1px rgba(163,224,177,0.5)"
                    : isMine
                      ? "inset 0 0 0 1px rgba(226,138,118,0.55)"
                      : "inset 0 0 0 1px var(--l-10)",
                background: answered && isAnswer ? "rgba(163,224,177,0.07)" : isMine ? "rgba(226,138,118,0.09)" : "transparent",
              }}
            >
              <span className="mono flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[0.52rem]" style={{ boxShadow: "inset 0 0 0 1px var(--l-10)", color: answered && isAnswer ? "var(--ok)" : isMine ? "var(--live)" : "var(--l-40)" }}>
                {answered && isAnswer ? <Check size={11} /> : isMine ? <X size={11} /> : LETTERS[i]}
              </span>
              <span className="min-w-0 flex-1 text-[0.82rem] leading-[1.35]" style={{ color: answered && (isAnswer || isMine) ? "rgba(244,241,234,0.95)" : "rgba(244,241,234,0.85)" }}>{label}</span>
            </button>
          );
        })}
      </div>
      {answered && (
        <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="rounded-[var(--r-sm)] px-3 py-2.5" style={{ background: "rgba(183,169,216,0.10)" }}>
          <p className="mono mb-1 flex items-center gap-1.5 text-[0.46rem] tracking-[0.14em]" style={{ color: "var(--aura-violet)" }}>
            <Sparkles size={9} /> {correct ? "UNDERSTOOD — NOOR ADDS THE WHY" : "NOOR SETS THE RECORD STRAIGHT"}
          </p>
          <p className="text-[0.76rem] leading-[1.6] text-[rgba(226,222,244,0.9)]">{q.note}</p>
          <button
            onClick={() => { setKept(true); onToast?.(kept ? "Already kept for revision night" : "Kept for revision night — Noor holds it with your cards", "noor"); }}
            className="mono mt-2.5 flex min-h-[34px] items-center gap-1.5 rounded-full px-3 text-[0.48rem] tracking-[0.14em] transition-colors"
            style={{ boxShadow: "inset 0 0 0 1px var(--l-10)", color: kept ? "var(--noor)" : "var(--l-40)" }}
            aria-pressed={kept}
          >
            {kept ? <BookmarkCheck size={10} /> : <Bookmark size={10} />} {kept ? "KEPT FOR REVISION" : "KEEP FOR REVISION"}
          </button>
        </motion.div>
      )}
    </div>
  );
}

/* Noor's summary — the room's words, kept and condensed */
function SummaryBubble({ m, onToast, onAskNoor }: { m: Msg; onToast?: (t: string, tone?: "ok" | "noor") => void; onAskNoor?: (q: string) => void }) {
  const [kept, setKept] = useState(false);
  return (
    <div className="flex w-[320px] max-w-full flex-col gap-2.5 px-1.5 py-1">
      <p className="mono flex items-center gap-1.5 text-[0.46rem] tracking-[0.16em]" style={{ color: "var(--aura-violet)" }}>
        <Sparkles size={10} /> NOOR&apos;S SUMMARY
      </p>
      <p className="text-[0.86rem] font-medium text-[rgba(244,241,234,0.95)]">{m.summaryOf}</p>
      <div className="flex flex-col gap-1.5">
        {(m.points ?? []).map((pt, i) => (
          <div key={i} className="flex items-start gap-2.5">
            <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full" style={{ background: "var(--aura-violet)", boxShadow: "0 0 6px rgba(183,169,216,0.8)" }} />
            <p className="text-[0.8rem] leading-[1.55] text-[rgba(240,236,248,0.88)]">{pt}</p>
          </div>
        ))}
      </div>
      <div className="mt-0.5 flex items-center gap-2">
        <button
          onClick={() => { setKept(true); onToast?.("The summary is kept with your notes", "noor"); }}
          aria-pressed={kept}
          className="mono flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 text-[0.48rem] tracking-[0.14em] transition-colors"
          style={{ boxShadow: "inset 0 0 0 1px var(--l-10)", color: kept ? "var(--noor)" : "var(--l-40)" }}
        >
          {kept ? <BookmarkCheck size={10} /> : <Bookmark size={10} />} {kept ? "KEPT IN NOTES" : "KEEP IN NOTES"}
        </button>
        <button
          onClick={() => onAskNoor?.(`Tell me more about: ${m.summaryOf}`)}
          className="mono flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 text-[0.48rem] tracking-[0.14em] text-[var(--l-40)] transition-colors hover:text-[var(--noor)]"
          style={{ boxShadow: "inset 0 0 0 1px var(--l-10)" }}
        >
          <Sparkles size={10} /> ASK NOOR
        </button>
      </div>
    </div>
  );
}

/* ============================================================
   COMPOSERS — a poll and a quiz are composed, not conjured.
   The house gives the teacher two small tables to work at.
   ============================================================ */

export function PollComposerSheet({
  open, onClose, onSend,
}: {
  open: boolean;
  onClose: () => void;
  onSend: (poll: { q: string; options: { id: string; label: string; votes: number }[] }) => void;
}) {
  const [q, setQ] = useState("");
  const [opts, setOpts] = useState(["", ""]);
  const ready = q.trim() && opts.filter((o) => o.trim()).length >= 2;

  const reset = () => { setQ(""); setOpts(["", ""]); };
  const send = () => {
    if (!ready) return;
    onSend({
      q: q.trim(),
      options: opts.filter((o) => o.trim()).map((label, i) => ({ id: `o${i}`, label: label.trim(), votes: 0 })),
    });
    reset();
    onClose();
  };

  return (
    <Sheet open={open} onClose={() => { reset(); onClose(); }} title="Gather the room's voice">
      <div className="flex flex-col gap-3.5 pb-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Ask the room one clear question…"
          aria-label="Poll question"
          className="w-full rounded-[var(--r-sm)] bg-[var(--s-2)] px-4 py-3 text-[0.9rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
          style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
        />
        {opts.map((o, i) => (
          <div key={i} className="flex items-center gap-2">
            <input
              value={o}
              onChange={(e) => setOpts((os) => os.map((x, j) => (j === i ? e.target.value : x)))}
              placeholder={`Option ${i + 1}`}
              aria-label={`Option ${i + 1}`}
              className="min-w-0 flex-1 rounded-[var(--r-sm)] bg-[var(--s-2)] px-4 py-2.5 text-[0.86rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
              style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
            />
            {opts.length > 2 && (
              <button
                onClick={() => setOpts((os) => os.filter((_, j) => j !== i))}
                aria-label={`Remove option ${i + 1}`}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--l-20)] transition-colors hover:text-[var(--live)]"
              >
                <Trash2 size={13} />
              </button>
            )}
          </div>
        ))}
        {opts.length < 4 && (
          <button
            onClick={() => setOpts((os) => [...os, ""])}
            className="mono flex min-h-[40px] items-center justify-center gap-2 rounded-full text-[0.52rem] tracking-[0.16em] text-[var(--l-40)] transition-colors hover:text-[var(--noor)]"
            style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
          >
            <Plus size={11} /> ANOTHER OPTION
          </button>
        )}
        <button
          onClick={send}
          disabled={!ready}
          className="mt-1 min-h-[50px] w-full rounded-full text-[0.88rem] font-medium text-black transition-all active:scale-[0.99] disabled:opacity-30"
          style={ready ? { background: "var(--l-100)", boxShadow: "0 0 30px -8px rgba(239,230,209,0.55)" } : { background: "var(--l-100)" }}
        >
          Ask the room
        </button>
      </div>
    </Sheet>
  );
}

export function QuizComposerSheet({
  open, onClose, onSend,
}: {
  open: boolean;
  onClose: () => void;
  onSend: (quiz: { q: string; options: string[]; answer: number; note: string }) => void;
}) {
  const [q, setQ] = useState("");
  const [opts, setOpts] = useState(["", "", "", ""]);
  const [answer, setAnswer] = useState(0);
  const ready = q.trim() && opts.filter((o) => o.trim()).length >= 2;

  const reset = () => { setQ(""); setOpts(["", "", "", ""]); setAnswer(0); };
  const send = () => {
    if (!ready) return;
    const filled = opts.map((o, i) => ({ o: o.trim(), i })).filter((x) => x.o);
    onSend({
      q: q.trim(),
      options: filled.map((x) => x.o),
      answer: Math.max(0, filled.findIndex((x) => x.i === answer) === -1 ? 0 : filled.findIndex((x) => x.i === answer)),
      note: "",
    });
    reset();
    onClose();
  };

  return (
    <Sheet open={open} onClose={() => { reset(); onClose(); }} title="A question that teaches">
      <div className="flex flex-col gap-3.5 pb-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Ask what the lesson planted…"
          aria-label="Quiz question"
          className="w-full rounded-[var(--r-sm)] bg-[var(--s-2)] px-4 py-3 text-[0.9rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
          style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
        />
        <p className="mono text-[0.48rem] tracking-[0.16em] text-[var(--l-20)]">TAP THE TRUE ANSWER — NOOR WRITES THE EXPLANATION</p>
        {opts.map((o, i) => (
          <div key={i} className="flex items-center gap-2">
            <button
              onClick={() => setAnswer(i)}
              aria-label={`Mark option ${i + 1} as the answer`}
              aria-pressed={answer === i}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all"
              style={answer === i ? { background: "rgba(239,230,209,0.12)", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.4)" } : { boxShadow: "inset 0 0 0 1px var(--l-10)" }}
            >
              {answer === i ? <Check size={13} color="var(--noor)" /> : <span className="mono text-[0.52rem] text-[var(--l-20)]">{["A", "B", "C", "D"][i]}</span>}
            </button>
            <input
              value={o}
              onChange={(e) => setOpts((os) => os.map((x, j) => (j === i ? e.target.value : x)))}
              placeholder={`Option ${i + 1}`}
              aria-label={`Option ${i + 1}`}
              className="min-w-0 flex-1 rounded-[var(--r-sm)] bg-[var(--s-2)] px-4 py-2.5 text-[0.86rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
              style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
            />
          </div>
        ))}
        <button
          onClick={send}
          disabled={!ready}
          className="mt-1 min-h-[50px] w-full rounded-full text-[0.88rem] font-medium text-black transition-all active:scale-[0.99] disabled:opacity-30"
          style={ready ? { background: "var(--l-100)", boxShadow: "0 0 30px -8px rgba(239,230,209,0.55)" } : { background: "var(--l-100)" }}
        >
          Set it before the room
        </button>
      </div>
    </Sheet>
  );
}

/* a day token (MON · TUE …) marks where one day ended and the
   next began — threads breathe at their seams */
export function isDayToken(at: string): boolean {
  return !/^\d{1,2}:\d{2}$/.test(at);
}
