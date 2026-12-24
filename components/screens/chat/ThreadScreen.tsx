"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3, Bell, BellOff, ChevronLeft, FileText, Forward, GraduationCap, Image as ImageIcon,
  Link2, Mic, Paperclip, Pin, Reply, Search, Send, Smile, Sparkles, X,
} from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { CONVERSATIONS, PEOPLE, STICKERS, type Conversation, type Msg } from "@/lib/data";
import { Avatar } from "@/components/ui/controls";
import { Sheet } from "@/components/app/kit";
import { useLongPress } from "@/components/app/gestures";
import { pickFiles, compressImage, putMedia, startVoice, humanSize } from "@/lib/media";
import type { MediaPut } from "@/lib/media";
import { revokeURL } from "@/lib/vault";
import type { ReactionKey } from "@/components/lumen/ReactionBar";
import { ConvoAvatar, MessageBubble, nameOf, syncPeopleRegistry, EMOJI_SETS, PollComposerSheet, QuizComposerSheet, isDayToken } from "@/components/lumen/chat/chat";

/* ============================================================
   A CONVERSATION — the production thread.

   Nothing boxed: the words sit directly on the OLED canvas.
   A dedicated header carries the room's name and presence;
   consecutive messages group into runs — one avatar, one
   name, one clock per breath of speech; the composer rests
   above the safe area; documents arrive as first-class
   study cards. The dock yields; the thread owns the screen.
   ============================================================ */

const REACTION_WORDS: ReactionKey[] = ["loved", "amin", "beneficial", "beautiful"];
const WORD_LABEL: Record<ReactionKey, string> = {
  loved: "loved", amin: "Amīn", beneficial: "beneficial", beautiful: "beautiful",
};
/* the mention picker offers the people the account actually
   knows — the server's own roster, never a seeded list */

export default function ThreadScreen({ id }: { id?: string }) {
  const { back, toast, go, serverConvs, people } = useIBAL();
  /* a server room is the room it claims to be — the id the inbox
     carried resolves to the conversation the platform keeps */
  const serverConv = serverConvs.find((c) => c.id === id);
  const convo = serverConv ?? CONVERSATIONS.find((c) => c.id === id) ?? CONVERSATIONS[0];

  if (!convo) {
    /* no room exists yet — the honest state. A real hand opens the
       first room by writing to another real hand from the directory. */
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-5 px-6 text-center">
        <span className="kicker">THE QUIET INBOX</span>
        <h1 className="serif text-[length:var(--t-h2)] text-[var(--l-100)]">No conversation is open</h1>
        <p className="max-w-[44ch] text-[0.92rem] leading-[1.8] text-[var(--l-60)]">
          A room opens when you write to a real hand — open the directory, find someone learning beside you, and say salām.
        </p>
        <div className="flex items-center gap-3">
          <button onClick={() => go("messages")} className="mono min-h-[44px] rounded-full px-5 text-[0.6rem] tracking-[0.16em] text-[var(--noor)]" style={{ boxShadow: "inset 0 0 0 1px var(--edge-a)" }}>OPEN THE DIRECTORY</button>
          <button onClick={() => back()} className="mono min-h-[44px] rounded-full px-5 text-[0.6rem] tracking-[0.16em] text-[var(--l-60)]">BACK</button>
        </div>
      </div>
    );
  }

  return <ThreadInner key={convo.id} convo={convo} />;
}

function ThreadInner({ convo }: { convo: Conversation }) {
  const { back, toast, go, setNoorSeed, setNoorOpen, user, chatExtra, pushChatMsg, chatDrafts, setChatDraft, people, subscribeThread } = useIBAL();
  const say = (t: string, tone: "ok" | "noor" = "ok") => toast(t, tone);

  /* ---- the conversation's own state — and what the house remembers ----
     Seeded letters meet the words you actually sent; drafts return
     exactly where they were left. */
  const extraMsgs = chatExtra[convo.id] ?? [];
  const [msgs, setMsgs] = useState<Msg[]>([...convo.messages, ...extraMsgs]);
  const [myReactions, setMyReactions] = useState<Record<string, ReactionKey>>({});
  const [draft, setDraft] = useState(chatDrafts[convo.id] ?? "");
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
  const [uploading, setUploading] = useState<string | null>(null); // a honest progress line, or null
  const scrollRef = useRef<HTMLDivElement>(null);
  const recTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const voiceRef = useRef<ReturnType<typeof startVoice> extends Promise<infer S> ? S : never | null>(null);

  /* ---- real presence: typing lives on a BroadcastChannel -------
     Two tabs of IBAL on one device are genuinely two hands — when
     one writes, the other sees it. Same channel the live room uses. */
  const typingCh = useRef<BroadcastChannel | null>(null);
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const ch = new BroadcastChannel("ibal-typing");
    typingCh.current = ch;
    ch.onmessage = (e) => {
      const d = e.data as { conv: string; name: string; stop?: boolean };
      if (d.conv !== convo.id) return;
      setTyping(d.stop ? null : d.name);
      if (!d.stop) {
        clearTimeout((ch as unknown as { t?: ReturnType<typeof setTimeout> }).t);
        (ch as unknown as { t?: ReturnType<typeof setTimeout> }).t = setTimeout(() => setTyping(null), 3200);
      }
    };
    return () => { ch.close(); typingCh.current = null; };
  }, [convo.id]);

  /* their presence breathes once, then rests */
  useEffect(() => {
    setMsgs([...convo.messages, ...(chatExtra[convo.id] ?? [])]);
    setMyReactions({});
    setPinned(convo.messages.find((m) => m.pinned) ?? null);
    setTyping(convo.typing ?? null);
    setDraft(chatDrafts[convo.id] ?? "");
    const t = setTimeout(() => setTyping(null), 5200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [convo.id, convo.messages, convo.typing]);

  /* the resolver reads the server's own roster — another hand's
     words carry their own name, never the viewer's */
  useEffect(() => {
    syncPeopleRegistry(people);
  }, [people]);

  /* a server room breathes across devices: the durable rows arrive
     on open, and words written elsewhere arrive as they are written */
  const [incoming, setIncoming] = useState<Msg[]>([]);
  const isServerRoom = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(convo.id);
  useEffect(() => {
    if (!isServerRoom) return;
    return subscribeThread(convo.id, (m) => setIncoming((ms) => [...ms.filter((x) => x.id !== m.id), m]));
  }, [convo.id, isServerRoom, subscribeThread]);
  useEffect(() => {
    if (!incoming.length) return;
    setMsgs((ms) => {
      const byId = new Map(ms.map((m) => [m.id, m]));
      for (const m of incoming) byId.set(m.id, m);
      return [...byId.values()];
    });
    setIncoming([]);
  }, [incoming]);

  useEffect(() => {
    if (recording) recTimer.current = setInterval(() => setRecSecs((s) => s + 1), 1000);
    else if (recTimer.current) { clearInterval(recTimer.current); recTimer.current = null; }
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
    /* the house keeps the letter — and the receipt upgrades to
       delivered ONLY when the server answers with its own row.
       A clock never certifies a letter. */
    pushChatMsg(convo.id, m).then((server) => {
      if (server) setMsgs((ms) => ms.map((x) => (x.id === m.id ? { ...x, id: server.id, receipt: "delivered" } : x)));
    });
  };

  const announceTyping = (stop = false) => {
    typingCh.current?.postMessage({ conv: convo.id, name: user?.name ?? "You", stop });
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
    setChatDraft(convo.id, "");
    setReplyDraft(null);
    setMentionFor(false);
    announceTyping(true);
  };

  /* ---- the real voice recorder — MediaRecorder, not a clock ------ */
  const beginVoice = async () => {
    const session = await startVoice();
    if (!session) {
      say("The microphone stayed closed — check the browser's permission and try again", "ok");
      return;
    }
    voiceRef.current = session;
    setRecSecs(0);
    setRecording(true);
  };

  const sendVoice = async () => {
    const session = voiceRef.current;
    setRecording(false);
    if (!session) { setRecSecs(0); return; }
    voiceRef.current = null;
    const taken = await session.stop();
    if (!taken || taken.dur < 1) { setRecSecs(0); return; }
    setUploading("Holding the note in the vault…");
    const put = await putMedia(taken.blob, {
      name: `Voice note · ${taken.dur}s`, mime: taken.blob.type || "audio/webm", dur: taken.dur,
    });
    setUploading(null);
    if (!put) { say("The note could not be kept — the vault refused it", "ok"); setRecSecs(0); return; }
    push({
      id: `me-${Date.now()}`,
      who: "me", kind: "voice", dur: taken.dur,
      media: { key: put.key, mime: put.mime, name: put.name, size: put.size, dur: taken.dur },
      text: "", at: nowAt(), receipt: "sent",
    });
    setRecSecs(0);
    say("Voice note sent — recorded, kept, and replayable", "noor");
  };

  const cancelVoice = () => {
    voiceRef.current?.cancel();
    voiceRef.current = null;
    setRecording(false);
    setRecSecs(0);
    say("The note was released unrecorded", "ok");
  };

  /* ---- real attachments — gallery, camera, documents ---------- */
  const attachMedia = async (kind: "image" | "camera" | "doc") => {
    setAttachOpen(false);
    const picked = await pickFiles(
      kind === "doc"
        ? { accept: "*/*" }
        : { accept: "image/*", multiple: kind === "image", capture: kind === "camera" ? "environment" : undefined },
    );
    if (!picked.length) return;
    for (const p of picked.slice(0, 4)) {
      setUploading(kind === "doc" ? `Keeping ${p.file.name}…` : "Compressing and keeping…");
      let blob: Blob = p.file;
      let dims: { w?: number; h?: number } = { w: p.w, h: p.h };
      if (kind !== "doc" && p.file.type.startsWith("image/")) {
        const c = await compressImage(p.file);
        blob = c.blob;
        dims = { w: c.w, h: c.h };
      }
      const put = await putMedia(blob, { name: p.file.name, mime: blob.type || p.file.type, w: dims.w, h: dims.h });
      setUploading(null);
      if (!put) { say(`“${p.file.name}” could not be kept`, "ok"); continue; }
      revokeURL(p.previewURL);
      if (kind === "doc") {
        push({ id: `me-${Date.now()}`, who: "me", kind: "doc", doc: { name: p.file.name, size: humanSize(put.size) }, media: put, text: "", at: nowAt(), receipt: "sent" });
        say("Document sent — openable in hand", "noor");
      } else {
        push({ id: `me-${Date.now()}`, who: "me", kind: "image", media: put, text: "", at: nowAt(), receipt: "sent" });
        say("Image sent — compressed, kept, replayable", "noor");
      }
    }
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

  /* ---- run grouping: one identity per breath of speech,
          with the day's seams kept visible ---- */
  const shown = useMemo(
    () => (query.trim() ? msgs.filter((m) => m.kind === "system" || (m.text || "").toLowerCase().includes(query.trim().toLowerCase())) : msgs),
    [msgs, query],
  );
  const runs = useMemo(() => {
    /* the unread seam — everything from here on arrived unseen;
       one honest line, then the eye owns the room */
    const unreadStart = Math.max(0, shown.length - Math.max(0, convo.unread ?? 0));
    const out: { m: Msg; first: boolean; last: boolean; showDay: boolean; unreadBefore: boolean }[] = [];
    shown.forEach((m, i) => {
      const prev = shown[i - 1];
      const next = shown[i + 1];
      const breakBefore = !prev || prev.who !== m.who || m.kind === "system" || prev.kind === "system" || m.kind === "celebrate" || prev.kind === "celebrate";
      const breakAfter = !next || next.who !== m.who || next.kind === "system" || m.kind === "system" || next.kind === "celebrate" || m.kind === "celebrate";
      const showDay = isDayToken(m.at) && (!prev || prev.at !== m.at);
      out.push({ m, first: breakBefore, last: breakAfter, showDay, unreadBefore: i === unreadStart && unreadStart > 0 });
    });
    return out;
  }, [shown, convo.unread]);

  const filtered = query.trim()
    ? msgs.filter((m) => (m.text || "").toLowerCase().includes(query.trim().toLowerCase()))
    : msgs;

  const actionsMsg = actionsFor ? msgs.find((m) => m.id === actionsFor) ?? null : null;
  const anyTrayOpen = emojiOpen || stickerOpen || attachOpen;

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
    setNoorSeed(q);
    setNoorOpen(true);
  };

  const openVideo = (_m: Msg) => {
    go("live/replay");
  };
  const closeTraysExcept = (keep: "emoji" | "sticker" | "attach") => {
    if (keep !== "emoji") setEmojiOpen(false);
    if (keep !== "sticker") setStickerOpen(false);
    if (keep !== "attach") setAttachOpen(false);
  };

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden">
      <h1 className="sr-only">{`Conversation — ${convo.title}`}</h1>

      {/* ============ the dedicated thread header ============ */}
      <header
        className="relative z-20 flex shrink-0 items-center gap-3 px-4 pb-3 pt-safe lg:mx-auto lg:w-full lg:max-w-[820px] lg:px-6 lg:pt-4"
        style={{ background: "var(--thread-head-scrim)" }}
      >
        <button
          onClick={back}
          className="glass glass--veil -ml-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all hover:bg-[rgba(255,255,255,0.07)] active:scale-95"
          aria-label="Back to conversations"
        >
          <ChevronLeft size={16} color="var(--l-60)" />
        </button>
        <span className="relative shrink-0">
          <ConvoAvatar c={convo} size={36} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[0.95rem] font-medium leading-tight text-[var(--l-100)]">{convo.title}</p>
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
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-[rgba(255,255,255,0.06)]"
        >
          <Search size={16} color={searchOpen ? "var(--noor)" : "var(--l-60)"} />
        </button>
        <button
          onClick={() => { setMutedSelf((m) => !m); say(mutedSelf ? "Notifications returned" : "This conversation rests — muted", "noor"); }}
          aria-label={mutedSelf ? "Unmute conversation" : "Mute conversation"}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-[rgba(255,255,255,0.06)]"
        >
          {mutedSelf ? <BellOff size={16} color="var(--noor)" /> : <Bell size={16} color="var(--l-60)" />}
        </button>
      </header>

      {/* search row */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: DUR.swift }}
            className="relative z-10 shrink-0 overflow-hidden lg:mx-auto lg:w-full lg:max-w-[820px] lg:px-6"
          >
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
            className="relative z-10 mx-4 mb-1 flex shrink-0 items-center gap-2.5 rounded-[var(--r-sm)] px-4 py-2.5 lg:mx-auto lg:w-[calc(100%-3rem)] lg:max-w-[calc(820px-3rem)]"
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

      {/* ============ the words — directly on the canvas ============ */}
      <div
        ref={scrollRef}
        className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-4 lg:mx-auto lg:w-full lg:max-w-[820px] lg:px-6"
        style={{ scrollbarWidth: "none" }}
      >
        {convo.kind === "live" && (
          <p className="mono mb-4 self-center rounded-full bg-[var(--stamp-chip)] px-4 py-1.5 text-[0.5rem] tracking-[0.16em] text-[var(--stamp-chip-ink)] backdrop-blur-sm">
            THE ROOM SPEAKS — WORDS LIVE AND PASSING, NOOR&apos;S KEPT
          </p>
        )}
        <AnimatePresence initial={false}>
          {runs.map(({ m, first, last, showDay, unreadBefore }, i) => (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 8, filter: "blur(3px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: DUR.glide, ease: EASE.rise }}
              style={{ marginTop: i === 0 ? 0 : showDay ? 14 : first ? 16 : 3 }}
            >
              {showDay && (
                <p className="mono mb-3 self-center rounded-full bg-[var(--stamp-chip)] px-4 py-1.5 text-[0.5rem] tracking-[0.16em] text-[var(--stamp-chip-ink)]">{m.at}</p>
              )}
              {unreadBefore && (
                <div className="mb-3 flex items-center gap-3" role="separator" aria-label="Unread messages begin">
                  <span className="hairline min-w-0 flex-1" />
                  <span className="mono flex items-center gap-1.5 text-[0.5rem] tracking-[0.2em]" style={{ color: "var(--noor)" }}>
                    <span className="inline-block h-1 w-1 rounded-full" style={{ background: "var(--noor)" }} />
                    NEW
                  </span>
                  <span className="hairline min-w-0 flex-1" />
                </div>
              )}
              <MessageBubble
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
        {query.trim() && filtered.length === 0 && (
          <p className="mono self-center px-2 py-6 text-[0.56rem] tracking-[0.14em] text-[var(--l-20)]">
            NO WORDS ANSWER TO “{query.trim().toUpperCase()}”
          </p>
        )}
        {typing && (
          <div className="mt-3 flex items-center gap-2.5 pl-11">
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

      {/* ============ the composer — anchored above the safe area ============ */}
      <div className="relative z-20 shrink-0 lg:mx-auto lg:w-full lg:max-w-[820px]">
        <div className="pointer-events-none absolute inset-x-0 -top-10 h-10 bg-gradient-to-t from-[var(--s-void)] to-transparent" aria-hidden />

        {/* reply draft */}
        <AnimatePresence>
          {uploading && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              className="mx-4 mb-2 flex items-center gap-3 rounded-[var(--r-sm)] px-4 py-2.5 lg:mx-6"
              style={{ background: "rgba(239,230,209,0.05)", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.2)" }}
            >
              <span className="h-2 w-2 rounded-full anim-glow-pulse" style={{ background: "var(--noor)" }} />
              <span className="mono text-[0.6rem] tracking-[0.14em] text-[var(--noor)]">{uploading.toUpperCase()}</span>
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {replyDraft && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              className="mx-4 mb-2 flex items-center gap-3 rounded-[var(--r-sm)] px-4 py-2.5 lg:mx-6"
              style={{ background: "rgba(255,255,255,0.04)", boxShadow: "inset 0 0 0 1px var(--l-06)" }}
            >
              <Reply size={11} color="var(--noor)" />
              <span className="min-w-0 flex-1">
                <span className="mono block text-[0.48rem] tracking-[0.14em] text-[var(--noor-deep)]">{nameOf(replyDraft.who, convo).toUpperCase()}</span>
                <span className="block truncate text-[0.76rem] text-[var(--l-40)]">{replyDraft.text || replyDraft.kind}</span>
              </span>
              <button onClick={() => setReplyDraft(null)} aria-label="Cancel reply" className="text-[var(--l-20)] hover:text-[var(--l-60)]"><X size={12} /></button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* mention picker */}
        <AnimatePresence>
          {mentionFor && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} className="mx-4 mb-2 flex flex-wrap gap-2 lg:mx-6">
              {Object.entries(people).filter(([, p]) => !!p && p.name).map(([pid, p]) => (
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
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8, transition: { duration: 0.16 } }}
              transition={{ duration: DUR.glide, ease: EASE.rise }}
              className="mx-4 mb-2 rounded-[var(--r-md)] p-3.5 lg:mx-6"
              style={{ background: "var(--s-2)", boxShadow: "inset 0 0 0 1px var(--l-06)" }}
            >
              {EMOJI_SETS.map((set) => (
                <div key={set.name}>
                  <p className="mono mb-1.5 mt-1 text-[0.48rem] tracking-[0.16em] text-[var(--l-20)]">{set.name.toUpperCase()}</p>
                  <div className="mb-2 flex flex-wrap gap-1">
                    {set.items.map((e) => (
                      <button
                        key={e}
                        onClick={() => { setDraft((d) => d + e); setEmojiOpen(false); }}
                        className="flex h-10 w-10 items-center justify-center rounded-full text-[1.1rem] transition-all hover:scale-110 hover:bg-[rgba(255,255,255,0.06)]"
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

        {/* sticker tray — words of light, not sticker packs */}
        <AnimatePresence>
          {stickerOpen && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8, transition: { duration: 0.16 } }}
              transition={{ duration: DUR.glide, ease: EASE.rise }}
              className="mx-4 mb-2 grid grid-cols-3 gap-2 rounded-[var(--r-md)] p-3.5 lg:mx-6"
              style={{ background: "var(--s-2)", boxShadow: "inset 0 0 0 1px var(--l-06)" }}
            >
              {STICKERS.map((s) => (
                <button
                  key={s.ar}
                  onClick={() => { push({ id: `me-${Date.now()}`, who: "me", kind: "sticker", stickerAr: s.ar, text: "", at: nowAt(), receipt: "sent" }); setStickerOpen(false); }}
                  className="glass flex min-h-[64px] items-center justify-center rounded-[var(--r-md)] px-3 py-3 transition-all hover:scale-[1.03]"
                >
                  <span className="ar text-center text-[0.95rem] leading-[1.5] text-[var(--noor)]">{s.ar}</span>
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* attach tray — the study flows between hands */}
        <AnimatePresence>
          {attachOpen && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8, transition: { duration: 0.16 } }}
              transition={{ duration: DUR.glide, ease: EASE.rise }}
              className="mx-4 mb-2 flex flex-col gap-1 rounded-[var(--r-md)] p-2 lg:mx-6"
              style={{ background: "var(--s-2)", boxShadow: "inset 0 0 0 1px var(--l-06)" }}
            >
              <button
                onClick={() => attachMedia("image")}
                className="flex min-h-[46px] items-center gap-3 rounded-[var(--r-sm)] px-4 text-[0.84rem] text-[var(--l-80)] transition-colors hover:bg-[rgba(255,255,255,0.05)]"
              >
                <ImageIcon size={14} color="var(--noor)" /> From the gallery — compressed on arrival
              </button>
              <button
                onClick={() => attachMedia("camera")}
                className="flex min-h-[46px] items-center gap-3 rounded-[var(--r-sm)] px-4 text-[0.84rem] text-[var(--l-80)] transition-colors hover:bg-[rgba(255,255,255,0.05)]"
              >
                <ImageIcon size={14} color="var(--noor)" /> From the camera — the page, photographed now
              </button>
              <button
                onClick={() => attachMedia("doc")}
                className="flex min-h-[46px] items-center gap-3 rounded-[var(--r-sm)] px-4 text-[0.84rem] text-[var(--l-80)] transition-colors hover:bg-[rgba(255,255,255,0.05)]"
              >
                <FileText size={14} color="var(--noor)" /> A document — PDF, notes, any study sheet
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

        {/* the input row */}
        <div
          className="flex items-center gap-1 px-2 pb-safe"
          style={{
            background: "linear-gradient(180deg, transparent, var(--s-void) 34%)",
          }}
        >
          <div
            className="mb-3 flex min-h-[52px] flex-1 items-center gap-1 rounded-[26px] px-2 py-2"
            style={{
              background: "var(--s-2)",
              boxShadow: anyTrayOpen ? "inset 0 0 0 1px rgba(239,230,209,0.25)" : "inset 0 0 0 1px var(--l-06)",
            }}
          >
            <TrayBtn on={emojiOpen} onClick={() => { setEmojiOpen(!emojiOpen); closeTraysExcept("emoji"); }} icon={Smile} label="Emoji" />
            <TrayBtn on={stickerOpen} onClick={() => { setStickerOpen(!stickerOpen); closeTraysExcept("sticker"); }} icon={Sparkles} label="Stickers" />
            <TrayBtn on={attachOpen} onClick={() => { setAttachOpen(!attachOpen); closeTraysExcept("attach"); }} icon={Paperclip} label="Attach" />
            <div className="min-w-0 flex-1">
              <input
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  setChatDraft(convo.id, e.target.value); // the draft survives anything
                  setMentionFor(e.target.value.slice(-1) === "@");
                  if (e.target.value.length % 6 === 1) announceTyping();
                }}
                onBlur={() => announceTyping(true)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) send(); }}
                placeholder={recording ? "Recording…" : "Write, gently…"}
                aria-label="Message"
                className="w-full bg-transparent py-2.5 text-[0.95rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
              />
            </div>
            {draft.trim() ? (
              <button onClick={send} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all hover:scale-105" style={{ background: "var(--noor)" }} aria-label="Send message">
                <Send size={14} color="var(--s-2)" />
              </button>
            ) : (
              <button
                onClick={() => { if (recording) sendVoice(); else beginVoice(); }}
                aria-label={recording ? "Stop and send voice note" : "Record a voice note"}
                className={`relative flex h-10 shrink-0 items-center justify-center rounded-full transition-all ${recording ? "px-3.5" : "w-10 hover:bg-[rgba(255,255,255,0.06)]"}`}
                style={recording ? { background: "rgba(226,138,118,0.15)", boxShadow: "0 0 0 1px rgba(226,138,118,0.5)" } : undefined}
              >
                {recording ? (
                  <span className="mono flex items-center gap-2 text-[0.62rem] tracking-[0.1em] text-[var(--live)]">
                    <span className="h-2 w-2 rounded-full anim-glow-pulse" style={{ background: "var(--live)" }} />
                    {String(Math.floor(recSecs / 60)).padStart(2, "0")}:{String(recSecs % 60).padStart(2, "0")}
                  </span>
                ) : (
                  <Mic size={16} color="var(--l-60)" />
                )}
              </button>
            )}
            {recording && (
              <button
                onClick={cancelVoice}
                aria-label="Cancel recording"
                className="mono mb-3 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[0.6rem] text-[var(--l-40)] transition-colors hover:text-[var(--live)]"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ============ the message's quiet actions ============ */}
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
            <ActRow icon={Link2} label="Copy the words" onClick={() => {
              const text = actionsMsg.text || actionsMsg.doc?.name || actionsMsg.stickerAr || "";
              if (text && navigator.clipboard?.writeText) {
                navigator.clipboard.writeText(text).then(
                  () => { setActionsFor(null); say("The words are in your hand", "ok"); },
                  () => say("The hand declined the copy", "ok"),
                );
              } else { setActionsFor(null); say("Nothing here to copy", "ok"); }
            }} />
          </div>
        )}
      </Sheet>

      {/* forward picker — a real handoff: the letter arrives whole */}
      <Sheet open={!!forwardFor} onClose={() => setForwardFor(null)} title="Forward to…">
        <div className="flex flex-col gap-1.5 pb-3">
          {CONVERSATIONS.filter((c) => c.id !== convo.id).map((c) => (
            <button
              key={c.id}
              onClick={() => {
                const src = msgs.find((m) => m.id === forwardFor);
                if (src) {
                  pushChatMsg(c.id, { ...src, id: `fw-${Date.now()}`, receipt: "sent", forwarded: true, pinned: false });
                }
                setForwardFor(null);
                say(`Forwarded to ${c.title} — it is waiting there now`, "noor");
              }}
              className="flex min-h-[52px] items-center gap-3 rounded-[var(--r-sm)] px-3 py-2 text-left transition-colors hover:bg-[rgba(255,255,255,0.05)]"
            >
              <ConvoAvatar c={c} size={34} />
              <span className="text-[0.88rem] text-[var(--l-100)]">{c.title}</span>
            </button>
          ))}
        </div>
      </Sheet>

      {/* the composer's two tables */}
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
