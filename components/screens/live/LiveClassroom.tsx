"use client";

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUp, BarChart3, Camera, CheckCircle2, ChevronLeft, ChevronRight, FileText, Hand,
  LayoutPanelLeft, Mic, MicOff, MonitorPlay, MonitorUp, Pause, Play, Radio,
  Send, Shield, Sparkles, Users, VideoOff, X,
} from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { play as playSound } from "@/lib/audio";
import { can } from "@/lib/roles";
import { LIVE, PEOPLE } from "@/lib/data";
import { Avatar } from "@/components/ui/controls";
import type { ReactionKey } from "@/components/lumen/ReactionBar";
import { chromeMotion, ImmersiveSheet, useImmersiveChrome } from "@/components/lumen/immersive/immersive";
import { joinLive, startRecording, rememberRecording, type LiveHandle, type RoomState, type BusChat, type BusQA, type BusHand, type RecSession } from "@/lib/liveBus";
import LiveNotes, { type LiveNote } from "@/components/lumen/live/LiveNotes";
import LiveNoor from "@/components/lumen/live/LiveNoor";
import { LiveReactButton, ReactionLayer } from "@/components/lumen/live/LiveReactions";
import PinnedMessage from "@/components/lumen/live/PinnedMessage";
import LiveEnding from "@/components/lumen/live/LiveEnding";
import ConnectionDot, { useLinkQuality } from "@/components/lumen/live/ConnectionDot";
import HostTools, { type HostHand, type HostPoll, type StageSeat } from "@/components/lumen/live/HostTools";

/* ============================================================
   LIVE CLASSROOM — a gathering, held in light. The immersive
   form, promoted from the laboratory (experiments 06 & 07).

   The lecture is the screen. No permanent bars, no reserved
   rows: one floating pill (mobile) or desk (desktop) holds
   every panel, chrome breathes with attention, and panels
   arrive from below / the right, then leave when dismissed.
   Presentation mode clears the desk entirely.

   BORN IN /design (Lumen Laboratory v1.2 — Immersive Video
   System) · APPROVED · PROMOTED TO PRODUCTION
   ============================================================ */

type PanelKey = "chat" | "qa" | "notes" | "noor" | "people";

type ChatMsg = { id: string; who: string | null; text: string; t: string; removed?: boolean };

const CHAT_SEED: ChatMsg[] = [
  { id: "c1", who: "zm", text: "Salaam — is the recording kept for the week?", t: "14:04" },
  { id: "c2", who: "so", text: "Yes, replay appears within the hour. Chapters too.", t: "14:05" },
  { id: "c3", who: "ya", text: "The form VI example at 14:02 — could you repeat it?", t: "14:07" },
  { id: "c4", who: "mk", text: "Repeating now — and Noor has pinned the scale to the class notes.", t: "14:08" },
  { id: "c5", who: "noor", text: "I have kept the تَفَاعَلَ example at 14:02 in the key points.", t: "14:08" },
  { id: "c6", who: "lt", text: "Beautiful — the mutual form finally makes sense.", t: "14:11" },
];

const SEATS_SEED: StageSeat[] = [
  { id: "ya", n: "Yusuf A.", mic: true },
  { id: "so", n: "Sara O.", mic: false },
  { id: "od", n: "Omar D.", mic: false },
  { id: "lt", n: "Lina T.", mic: true },
];

const HANDS_SEED: HostHand[] = [
  { id: "so", n: "Sara Ouahbi", note: "Question on the salam exchange", min: 1 },
];

const POLL_SEED: HostPoll = {
  q: "Which register of the water verse lands with you?",
  options: ["Literal mercy", "The light of revelation", "Both, held together"],
  votes: [34, 28, 61],
  open: true,
};

const AMBIENT_WORDS: ReactionKey[] = ["amin", "loved", "beneficial", "beautiful"];

export default function LiveClassroom({ id }: { id?: string }) {
  const { go, user, toast, setNoorOpen, setNoorSeed } = useIBAL();
  const isHost = can(user?.role, "host.live");
  const link = useLinkQuality();

  /* ---- the session this door belongs to ------------------------
     Every route into the room carries its session. The room's
     identity, its bus channel and its kept history all follow
     from it — no session is shown another session's gathering. */
  const session = id ? LIVE.find((s) => s.id === id) : undefined;
  /* the one gathering whose kept history the platform holds is the
     featured weekly halaqah — every other room stays quiet until
     its own host opens it. */
  const featured = session?.id === "lv1";
  const teacher = session ? PEOPLE[session.teacher] : null;

  /* ---- the real transport ----------------------------------------
     When a room is open on the bus, this room is REAL: presence is
     counted from heartbeats, words travel, the host's tools carry
     authority. Without an open room the seeded gathering plays as
     the room's kept history — and every count says so honestly. */
  const busRef = useRef<LiveHandle | null>(null);
  const [roomOpen, setRoomOpen] = useState(false);
  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [peers, setPeers] = useState<{ id: string; name: string; role: "host" | "audience" }[]>([]);
  const [busChat, setBusChat] = useState<BusChat[]>([]);
  const [busQA, setBusQA] = useState<BusQA[]>([]);
  const [busHands, setBusHands] = useState<BusHand[]>([]);
  const [pollVotes, setPollVotes] = useState<number[]>([0, 0, 0]);
  const recRef = useRef<RecSession | null>(null);
  const [recording, setRecording] = useState(false);
  const peakRef = useRef(1);
  const chatCountRef = useRef(0);
  const lastSendRef = useRef(0);
  const firesRef = useRef(0);
  /* the room's ending tells the truth: real reactions fired, real
     notes kept — the counters walk home from their panels */
  const notesCountRef = useRef(0);
  const onNotesCount = useCallback((n: number) => { notesCountRef.current = n; }, []);

  useEffect(() => {
    const handle = joinLive(
      /* one bus channel per session — two gatherings never share a hall */
      session ? `live:${session.id}` : "live:open-hall",
      { name: user?.name ?? "A hand", isHost },
      /* the host opens the room only when the desk told it to */
      isHost && typeof sessionStorage !== "undefined" && sessionStorage.getItem("ibal.openRoom") === "1"
        ? { title: session?.title ?? "The open hall", host: user?.name ?? "The host", hostId: "me", slowMode: false, pinned: null, poll: null }
        : null,
      {
        onState: (s) => {
          setRoomState(s);
          setRoomOpen(!!s && s.status === "open");
          if (s?.status === "ended") setEnding(true);
        },
        onPresence: (list) => {
          setPeers(list);
          peakRef.current = Math.max(peakRef.current, list.length + 1);
        },
        onChat: (msg, deleted) => {
          if (deleted) {
            setBusChat((cs) => cs.map((c) => (c.id === deleted.id ? { ...c, deleted: true } : c)));
            return;
          }
          setBusChat((cs) => (cs.some((c) => c.id === msg.id) ? cs : [...cs, msg]));
          chatCountRef.current += 1;
        },
        onReaction: (r) => setPulse({ id: ++pulseId.current, k: r.key as ReactionKey }),
        onQA: (qs) => setBusQA(qs),
        onHand: (hs) => setBusHands(hs),
        onPollVote: (idx) => setPollVotes((v) => v.map((n, i) => (i === idx ? n + 1 : n))),
        onRTT: () => { /* the ConnectionDot keeps its own quality curve */ },
      },
    );
    busRef.current = handle;
    /* the desk's flag has served its purpose — the room now lives on the bus */
    try { sessionStorage.removeItem("ibal.openRoom"); } catch { /* private mode */ }
    return () => {
      handle?.leave();
      busRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.id]);

  /* the host's honest recorder — the session becomes a replay.
     Pause and resume rest the recorder without ending the session;
     the thumbnail frame comes home with the recording. */
  const [recPaused, setRecPaused] = useState(false);
  const toggleRecording = async () => {
    if (recording) {
      const taken = await recRef.current?.stop();
      recRef.current = null;
      setRecording(false);
      setRecPaused(false);
      if (taken) {
        rememberRecording("main-hall", taken.key, { dur: taken.dur, title: "The open hall", at: Date.now() });
        toast(taken.thumbKey ? "Recording kept — its thumbnail and replay are with the cohort" : "Recording kept — the replay will carry it", "noor");
      } else {
        toast("The recording came back empty", "ok");
      }
    } else {
      const session = await startRecording("The open hall");
      if (!session) {
        toast("The camera and microphone stayed closed — recording needs their permission", "ok");
        return;
      }
      recRef.current = session;
      setRecording(true);
      toast("Recording — every second is being kept", "noor");
    }
  };

  /* the room breathes with attention — idle and the interface
     sinks into the dark, one touch and it returns */
  const { visible: chrome, poke } = useImmersiveChrome(4200);

  /* the host's side of the room — quiet authority, one drawer */
  const [hostOpen, setHostOpen] = useState(false);
  const [seats, setSeats] = useState<StageSeat[]>(featured ? SEATS_SEED : []);
  const [hands, setHands] = useState<HostHand[]>(featured ? HANDS_SEED : []);
  const [slowMode, setSlowMode] = useState(false);
  const [poll, setPoll] = useState<HostPoll>(featured ? POLL_SEED : { q: "", options: [], votes: [0, 0, 0], open: false });
  /* presence is counted from real heartbeats when the room is open —
     never a random walk. A closed room shows only the truth: the
     featured gathering keeps its recorded house; any other room
     holds whoever is actually inside — one hand, arriving. */
  const audience = roomOpen ? peers.length + 1 : featured ? 34 : 1;

  const [mic, setMic] = useState(true);
  const [cam, setCam] = useState(false);
  const [share, setShare] = useState(false);
  const [hand, setHand] = useState(false);
  const [waitCount, setWaitCount] = useState(featured ? 3 : 0);
  /* the clock follows the room's real beginning — a closed room that
     keeps a history shows the history's clock; an empty room has none */
  const [elapsed, setElapsed] = useState(roomState?.startedAt ? Math.round((Date.now() - roomState.startedAt) / 1000) : featured ? 862 : 0);
  const [panel, setPanel] = useState<PanelKey | null>(null);   /* mobile sheet */
  const [deskTab, setDeskTab] = useState<PanelKey>("chat");     /* desktop companion */
  const [deskRight, setDeskRight] = useState(true);
  const [deskLeft, setDeskLeft] = useState(false);
  const [presenting, setPresenting] = useState(false);
  const [resources, setResources] = useState(false);
  const [ending, setEnding] = useState(false);

  /* chat */
  const [chat, setChat] = useState<ChatMsg[]>(featured ? CHAT_SEED : []);
  const [chatDraft, setChatDraft] = useState("");
  const chatRef = useRef<HTMLDivElement>(null);

  /* the room's whole conversation — kept history plus the living words */
  const allChat = useMemo<ChatMsg[]>(() => {
    const live = busChat.map((c) => ({
      id: c.id,
      who: c.who === busRef.current?.id ? "you" : c.name,
      text: c.deleted ? "(removed by the host)" : c.text,
      t: new Date(c.at).toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit", hour12: false }),
      removed: c.deleted,
    }));
    return [...chat, ...live];
  }, [chat, busChat]);

  /* reactions */
  const [pulse, setPulse] = useState<{ id: number; k: ReactionKey } | null>(null);
  const pulseId = useRef(0);

  /* the room speaks on its own only in the kept-history gathering —
     a live room carries real hands, not scripted pulses */
  useEffect(() => {
    if (roomOpen) return;
    const iv = setInterval(() => {
      if (document.hidden) return;
      const k = AMBIENT_WORDS[Math.floor(Math.random() * AMBIENT_WORDS.length)];
      setPulse({ id: ++pulseId.current, k });
    }, 8200);
    return () => clearInterval(iv);
  }, [roomOpen]);

  /* the clock — the room's real age, told in seconds */
  useEffect(() => {
    const iv = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight, behavior: "smooth" });
  }, [allChat, panel, deskTab]);

  const mmss = `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;

  const sendChat = () => {
    const t = chatDraft.trim();
    if (!t) return;
    /* slow mode is real: the host's switch throttles this very hand */
    if (roomState?.slowMode && Date.now() - lastSendRef.current < 10000) {
      toast("Slow mode — the room speaks one word at a time. A few breaths, then yours.", "ok");
      return;
    }
    lastSendRef.current = Date.now();
    busRef.current?.send(t);
    setChat((c) => [...c, { id: `me-${c.length}-${Date.now()}`, who: "you", text: t, t: mmss }]);
    setChatDraft("");
  };

  const fire = (k: ReactionKey) => {
    setPulse({ id: ++pulseId.current, k });
    firesRef.current += 1;
    busRef.current?.react(k); // the word rises in every room at once
    toast(k === "amin" ? "Amīn — echoed through the room" : "Your word rose through the room", "noor");
  };

  const askNoor = () => {
    setNoorSeed("We are in the live halaqah on Arabic morphology — Form V and VI. Explain the difference between تَفَعَّلَ and تَفَاعَلَ with one fresh example I can keep.");
    setNoorOpen(true);
  };

  const leave = () => {
    /* the host's ending is the room's ending — announced, not local */
    if (isHost && roomOpen) busRef.current?.end();
    setEnding(true);
  };

  const totalVotes = poll ? poll.votes.reduce((a, b) => a + b, 0) : 0;
  const [voted, setVoted] = useState<number | null>(null);

  const openPanel = (k: PanelKey) => { setPanel(k); poke(); };
  const openDesk = (k: PanelKey) => { setDeskTab(k); setDeskRight(true); poke(); };

  /* ---- shared bodies — one truth, two rooms ------------------ */

  const chatBody = (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={chatRef} className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto pr-1" style={{ scrollbarWidth: "none" }}>
        <AnimatePresence initial={false}>
          {allChat.map((c) => {
            const mine = c.who === "you";
            const noor = c.who === "noor";
            const person = c.who && c.who !== "you" && c.who !== "noor" ? PEOPLE[c.who] : null;
            return (
              <motion.div
                key={c.id}
                initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: DUR.glide, ease: EASE.rise }}
                className="flex items-start gap-3"
              >
                <span className="shrink-0 pt-0.5">
                  {noor ? (
                    <span className="flex h-[26px] w-[26px] items-center justify-center rounded-full" style={{ background: "rgba(183,169,216,0.12)", boxShadow: "inset 0 0 0 1px rgba(183,169,216,0.3)" }}>
                      <Sparkles size={11} color="var(--aura-violet)" />
                    </span>
                  ) : (
                    <Avatar initials={mine ? user?.initials ?? "—" : person?.initials ?? c.who?.slice(0, 2).toUpperCase() ?? "—"} size={26} tone={mine ? "noor" : "default"} />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="mono flex items-baseline gap-2 text-[0.52rem] tracking-[0.14em]" style={{ color: noor ? "var(--aura-violet)" : "var(--l-20)" }}>
                    <span>{noor ? "NOOR" : mine ? "YOU" : person?.name.toUpperCase() ?? c.who?.toUpperCase()}</span>
                    <span className="text-[var(--l-20)]">{c.t}</span>
                  </p>
                  <p className={`mt-0.5 text-[0.84rem] leading-[1.62] ${noor ? "text-[var(--l-80)]" : "text-[var(--l-60)]"}`} style={noor ? { color: "rgba(226,222,244,0.9)" } : undefined}>{c.text}</p>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        {!allChat.length && (
          <p className="mono py-8 text-center text-[0.56rem] tracking-[0.18em] text-[var(--l-20)]">
            THE ROOM HOLDS NO WORDS YET — THE FIRST ARE YOURS
          </p>
        )}
      </div>
      <div className="mt-3 flex items-center gap-2.5 border-t border-[var(--l-06)] pt-3">
        <input
          value={chatDraft}
          onChange={(e) => setChatDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) sendChat(); }}
          placeholder="Speak into the room…"
          aria-label="Room chat"
          className="min-w-0 flex-1 bg-transparent py-2 text-[1rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
        />
        <button
          onClick={sendChat}
          disabled={!chatDraft.trim()}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-all disabled:opacity-30"
          style={{ background: chatDraft.trim() ? "var(--noor)" : "transparent" }}
          aria-label="Send to room"
        >
          <Send size={14} color={chatDraft.trim() ? "var(--s-2)" : "var(--l-20)"} />
        </button>
      </div>
    </div>
  );

  /* the poll rides with the queue — the room asked, the room answers.
     A room with no poll shows none — an empty question is a lie. */
  const pollCard = poll && poll.q ? (
    <div className="mb-4">
      <span className="kicker !text-[0.56rem]">POLL · OPEN TO THE ROOM</span>
      <p className="mt-3 text-[0.92rem] leading-[1.6] text-[var(--l-100)]">{poll.q}</p>
      <div className="mt-4 flex flex-col gap-2.5" role="group" aria-label="Poll options">
        {poll.options.map((opt, i) => {
          const votes = poll.votes[i] + (voted === i ? 1 : 0);
          const pct = Math.round((votes / (totalVotes + (voted !== null ? 1 : 0))) * 100);
          return (
            <button
              key={opt}
              onClick={() => { if (voted === null) { setVoted(i); setPoll((pl) => (pl ? { ...pl, votes: pl.votes.map((v, j) => (j === i ? v + 1 : v)) } : pl)); toast("Your vote joined the room", "ok"); } }}
              aria-pressed={voted === i}
              className="relative min-h-[48px] overflow-hidden rounded-[var(--r-sm)] px-4 py-3 text-left"
              style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
            >
              {voted !== null && (
                <motion.span initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 1, ease: EASE.rise }} className="absolute inset-y-0 left-0" style={{ background: "rgba(239,230,209,0.10)" }} />
              )}
              <span className="relative flex items-center justify-between">
                <span className="text-[0.86rem]" style={{ color: voted === i ? "var(--noor)" : "var(--l-60)" }}>{opt}</span>
                {voted !== null && <span className="mono text-[0.6rem] text-[var(--l-40)]">{pct}%</span>}
              </span>
            </button>
          );
        })}
      </div>
      {voted !== null && <p className="mono mt-4 text-[0.54rem] tracking-[0.14em] text-[var(--l-20)]">RESULTS CLOSE WHEN THE HOST LOCKS THE POLL</p>}
    </div>
  ) : (
    <div className="mb-4 flex flex-col items-center justify-center gap-3 py-6 text-center">
      <BarChart3 size={18} color="var(--l-20)" />
      <p className="mono text-[0.56rem] leading-[1.9] tracking-[0.14em] text-[var(--l-20)]">NO POLL IN THE ROOM.<br />THE HOST MAY ASK ONE FROM THE DRAWER.</p>
    </div>
  );

  const qaBody = (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto" style={{ scrollbarWidth: "none" }}>
      {pollCard}
      {/* the queue is the room's own: questions raised on the bus,
          votes counted from real presence, no seeded voices */}
      <RoomQA
        questions={busQA}
        myId={busRef.current?.id ?? ""}
        elapsedLabel={mmss}
        isHost={isHost}
        onAsk={(text) => busRef.current?.ask(text)}
        onVote={(qid) => busRef.current?.voteQA(qid)}
        onAnswer={(qid) => busRef.current?.answerQA(qid, "Answered in the room — the replay keeps the full reply.")}
        onToast={(t, tone) => toast(t, tone)}
      />
    </div>
  );

  const notesBody = (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* the room's own notes — nothing is seeded; every line is written
          by a real hand while the room meets */}
      <LiveNotes notes={[]} elapsed={elapsed} height="flex-1" onToast={(t, tone) => toast(t, tone)} onCount={onNotesCount} />
    </div>
  );

  const noorBody = (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Noor's keypoints are emitted by the live room itself — none
          are imagined on its behalf */}
      <LiveNoor points={[]} elapsed={elapsed} height="flex-1" onAsk={askNoor} />
    </div>
  );

  /* the people of the room — seats, your seat, the quiet listeners */
  const peopleBody = (compact: boolean) => (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className={`flex min-h-0 flex-1 flex-col ${compact ? "gap-2" : "gap-2.5"} overflow-y-auto`} style={{ scrollbarWidth: "none" }}>
        {seats.map((p) => (
          <div key={p.id} className="flex items-center gap-3.5 rounded-[var(--r-md)] px-4 py-3" style={p.spotlight
            ? { background: "rgba(239,230,209,0.07)", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.24)" }
            : { background: "rgba(255,255,255,0.05)" }}>
            <Avatar initials={p.id.toUpperCase()} size={36} tone={p.spotlight ? "noor" : "default"} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[0.85rem] text-[var(--l-100)]">{p.n}</p>
              <p className="mono text-[0.48rem] tracking-[0.14em] text-[var(--l-20)]">
                {p.spotlight ? "SPOTLIT" : "SEATED"}{p.cohost ? " · CO-HOST" : ""}
              </p>
            </div>
            {p.mic ? <Mic size={13} color="var(--ok)" aria-label="Mic on" /> : <MicOff size={13} color="var(--l-20)" aria-label="Muted" />}
          </div>
        ))}
        {/* your seat — honest light */}
        <div className="flex items-center gap-3.5 rounded-[var(--r-md)] px-4 py-3" style={cam
          ? { background: "rgba(239,230,209,0.06)", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.2)" }
          : { background: "rgba(255,255,255,0.05)" }}>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full">
            {cam ? <Avatar initials={user?.initials ?? "—"} size={36} tone="noor" /> : <VideoOff size={14} color="var(--l-20)" />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[0.85rem] text-[var(--l-100)]">{user?.name ?? "You"}<span className="mono ml-2 text-[0.5rem] tracking-[0.14em] text-[var(--noor-deep)]">YOU</span></p>
            <p className="mono text-[0.48rem] tracking-[0.14em] text-[var(--l-20)]">{mic ? "MIC ON" : "MUTED"} · {cam ? "CAMERA ON" : "CAMERA OFF"}</p>
          </div>
          {hand && <Hand size={13} color="var(--noor)" aria-label="Your hand is raised" />}
          {!mic && <MicOff size={13} color="var(--l-20)" aria-label="You are muted" />}
        </div>
        <p className="mono py-2 text-center text-[0.5rem] tracking-[0.16em] text-[var(--l-20)]">+{Math.max(0, audience - seats.length - 1)} QUIET LISTENERS</p>
      </div>
    </div>
  );

  const sheetBody = (k: PanelKey) => {
    if (k === "chat") return chatBody;
    if (k === "qa") return qaBody;
    if (k === "notes") return notesBody;
    if (k === "noor") return noorBody;
    return peopleBody(false);
  };

  const sheetHead = (label: string) => (
    <div className="flex shrink-0 items-center justify-between px-5 pb-3 pt-4" style={{ borderBottom: "1px solid var(--l-06)" }}>
      <span className="kicker !text-[0.56rem]">{label}</span>
      <button onClick={() => { setPanel(null); poke(); }} className="mono flex min-h-[40px] items-center gap-1.5 rounded-full px-3 text-[0.54rem] tracking-[0.16em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]" aria-label="Close panel">
        <X size={13} /> CLOSE
      </button>
    </div>
  );

  const SHEET_LABELS: Record<PanelKey, string> = {
    chat: "ROOM CHAT",
    qa: "THE QUEUE & THE POLL",
    notes: "YOUR NOTES · STAMPED",
    noor: "NOOR · LISTENING QUIETLY",
    people: `THE ROOM · ${audience} GATHERED`,
  };

  /* ---- the room's honest identity ------------------------------
     The bus's state is the truth of who stands on the stage: the
     host who opened the room, or the gathering this room keeps.
     A room with no bus state and no kept history carries its own
     session's teacher — never another session's gathering. */
  const stage = (() => {
    const st = roomState;
    if (st) {
      const mine = st.hostId === "me";
      const name = mine ? (user?.name ?? "The host") : st.host;
      const initials = mine
        ? (user?.initials ?? name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase())
        : name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
      return {
        name,
        initials,
        title: st.title,
        sub: mine ? `HOSTING · ${st.title.toUpperCase()}` : "TEACHING · IN THE OPEN HALL",
        pinned: st.pinned,
      };
    }
    /* the featured weekly halaqah is the room's kept history —
       its teacher, its title, its pinned word */
    if (featured) {
      const t = PEOPLE["mk"];
      return {
        name: t.name,
        initials: t.initials,
        title: session?.title ?? "Halaqah — Arabic Morphology",
        sub: `TEACHING · ${session ? session.when.toUpperCase() : "THE SCALES OF THE VERB"}`,
        pinned: { who: "Maryam K.", text: "The scale everyone asks about — تَفَاعَلَ — is pinned to your notes at 14:02." } as { who: string; text: string },
      };
    }
    /* this session's own teacher, or the quiet open hall */
    const t = teacher ?? null;
    return {
      name: t?.name ?? "The open hall",
      initials: t?.initials ?? "IB",
      title: session?.title ?? "The open hall",
      sub: t ? `TEACHING · ${session!.when.toUpperCase()}` : "WAITING FOR ITS HOST",
      pinned: null,
    };
  })();

  /* ---- the canvas — the lecture is the screen ---------------- */

  const canvas = (
    <div
      className={`absolute inset-0 overflow-hidden ${deskLeft && !presenting ? "lg:left-[232px]" : "left-0"} ${deskRight && !presenting ? "lg:right-[324px]" : "right-0"}`}
      /* geometry repositions instantly — layout properties are never
         animated on a container this large (the motion law) */
    >
      {/* the generative stage — same light as the laboratory */}
      <div aria-hidden className="absolute inset-0" style={{ background: "radial-gradient(52% 68% at 50% 26%, rgba(239,230,209,0.10), transparent 72%), radial-gradient(40% 50% at 82% 84%, rgba(183,169,216,0.08), transparent 70%), linear-gradient(180deg, var(--s-3), var(--s-void))" }} />
      <div aria-hidden className="grain absolute inset-0" />
      <div aria-hidden className="absolute left-[12%] top-[16%] h-[52%] w-[24%] rounded-t-full border border-[rgba(255,255,255,0.06)]" />

      {/* the teacher, centre stage — the bus's state is the truth:
          whoever opened the room stands here, and the featured
          gathering is the room's own kept history */}
      <div className="absolute left-1/2 top-[40%] -translate-x-1/2 -translate-y-1/2 text-center">
        <motion.span animate={{ opacity: [0.85, 1, 0.85] }} transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }} className="block">
          <span className="mx-auto flex h-[88px] w-[88px] items-center justify-center rounded-full text-[1.3rem] font-medium text-[var(--l-80)]"
            style={{ background: "linear-gradient(180deg, var(--s-4), var(--s-2))", boxShadow: "0 0 0 1px rgba(239,230,209,0.28), 0 0 60px -8px rgba(239,230,209,0.4)" }}
            aria-hidden>
            {stage.initials}
          </span>
        </motion.span>
        <p className="serif mt-5 text-[1.35rem] text-[var(--l-100)]">{stage.name}</p>
        <p className="mono mt-2 text-[0.54rem] tracking-[0.24em] text-[var(--l-40)]">{stage.sub}</p>
        {share && <p className="mono mt-3 text-[0.56rem] tracking-[0.16em] text-[var(--warn)]">YOUR SCREEN IS SHARED WITH THE ROOM</p>}
      </div>

      {/* the room's words rising through the stage */}
      <ReactionLayer pulse={pulse} />

      {/* rec — the one permanent lamp, honest to the room's state:
          red only when the room truly breathes; amber for the kept
          history of the featured gathering; a quiet lamp otherwise */}
      <span className="absolute left-4 top-4 z-10 flex items-center gap-2.5 rounded-full px-3.5 py-2.5 lg:left-5 lg:top-5" style={{ background: "rgba(0,0,0,0.4)", backdropFilter: "blur(10px)" }}>
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{
            background: roomOpen ? "var(--live)" : "var(--l-40)",
            boxShadow: roomOpen ? "0 0 8px var(--live)" : "none",
            animation: roomOpen ? "breathe 2.4s ease-in-out infinite" : "none",
          }}
          aria-hidden
        />
        <span className="mono text-[0.54rem] tracking-[0.16em]" style={{ color: roomOpen ? "var(--live)" : "var(--l-40)", letterSpacing: "0.16em" }}>
          {roomOpen ? `LIVE · ${mmss}` : featured ? `KEPT · ${mmss}` : "QUIET ROOM"}
        </span>
      </span>

      {/* presentation mode — the quiet label */}
      <AnimatePresence>
        {presenting && chrome && (
          <motion.p {...chromeMotion(true)} className="mono absolute bottom-24 left-1/2 z-10 -translate-x-1/2 rounded-full px-4 py-2 text-[0.5rem] tracking-[0.2em] text-[var(--l-20)]" style={{ background: "rgba(0,0,0,0.35)" }}>
            PRESENTATION · MOVE TO RESTORE THE DESK
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );

  /* ---- the title — part of the chrome, honest to readers -----
     It sits beneath the permanent rec lamp, never over it. */

  const titleBar = (
    <motion.div {...chromeMotion(chrome)} className="absolute left-4 top-[62px] z-10 flex min-w-0 items-center gap-3 lg:left-5 lg:top-[66px]">
      <h1 className="serif max-w-[60vw] truncate text-[1.05rem] text-[var(--l-100)] lg:max-w-[34ch]">{stage.title}</h1>
    </motion.div>
  );

  return (
    <div
      className={`relative h-[calc(100dvh-4rem)] w-full overflow-hidden bg-[var(--s-void)] rounded-none lg:h-[calc(100vh-7rem)] lg:rounded-[var(--r-lg)]`}
      style={{ boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.07), 0 40px 90px -50px rgba(0,0,0,0.9)" }}
      onPointerMove={() => { if (presenting) { setPresenting(false); poke(); } }}
      onClick={(e) => {
        const t = e.target as HTMLElement;
        if (t.closest("button, input, [role=dialog], [role=tab]")) return;
        poke();
      }}
      role="application"
      aria-label="Live classroom — the gathering, held in light"
    >
      {canvas}
      {titleBar}

      {/* ============ top-right chrome — state, link, leave ======== */}
      <motion.div {...chromeMotion(chrome)} className="absolute right-4 top-4 z-20 flex items-center gap-2 lg:right-5 lg:top-5">
        {hand && (
          <span className="mono flex items-center gap-1.5 rounded-full px-3 py-2.5 text-[0.5rem] tracking-[0.14em]" style={{ background: "rgba(0,0,0,0.4)", color: "var(--noor)", backdropFilter: "blur(10px)" }}>
            <Hand size={11} /> YOUR HAND
          </span>
        )}
        {share && (
          <span className="mono hidden items-center gap-1.5 rounded-full px-3 py-2.5 text-[0.5rem] tracking-[0.14em] sm:flex" style={{ background: "rgba(0,0,0,0.4)", color: "var(--warn)", backdropFilter: "blur(10px)" }}>
            <MonitorUp size={11} /> SHARING
          </span>
        )}
        <span className="mono flex items-center gap-1.5 rounded-full px-3 py-2.5 text-[0.5rem] tracking-[0.14em] text-[var(--l-40)]" style={{ background: "rgba(0,0,0,0.4)", backdropFilter: "blur(10px)" }}>
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: link === "steady" ? "var(--ok)" : "var(--warn)" }} aria-hidden /> {audience} GATHERED
        </span>
        {/* the word palette — opens downward from the top edge */}
        <div className="hidden lg:block">
          <LiveReactButton direction="down" onReact={fire} />
        </div>
        <button
          onClick={leave}
          className="mono flex h-11 items-center gap-2 rounded-full px-4 text-[0.56rem] tracking-[0.16em] text-[var(--live)] transition-all duration-300 hover:bg-[rgba(226,138,118,0.08)] active:scale-[0.97]"
          style={{ background: "rgba(0,0,0,0.4)", boxShadow: "inset 0 0 0 1px rgba(226,138,118,0.3)", backdropFilter: "blur(10px)" }}
          aria-label="Leave the room"
        >
          <Radio size={13} /> LEAVE
        </button>
      </motion.div>

      {/* ============ the host admits — floating, chrome-bound ===== */}
      {isHost && waitCount > 0 && (
        <motion.div {...chromeMotion(chrome, -8)} className="absolute inset-x-4 bottom-[186px] z-10 lg:inset-x-auto lg:bottom-[168px] lg:left-1/2 lg:w-[min(560px,80%)] lg:-translate-x-1/2">
          <div className="glass glass--prism flex flex-wrap items-center justify-between gap-3 rounded-[var(--r-md)] px-4 py-3">
            <span className="mono text-[0.58rem] tracking-[0.16em] text-[var(--l-60)]">{waitCount} WAITING AT THE DOOR</span>
            <button onClick={() => { setWaitCount(0); toast("All waiting students admitted", "noor"); }} className="mono rounded-full px-4 py-2 text-[0.58rem] tracking-[0.14em] text-[var(--noor)] transition-colors hover:bg-[rgba(239,230,209,0.08)]" style={{ boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.3)" }}>
              ADMIT ALL
            </button>
          </div>
        </motion.div>
      )}

      {/* ============ pinned — floats above the controls ========== */}
      <motion.div {...chromeMotion(chrome && !presenting, -8)} className="absolute inset-x-4 bottom-[126px] z-10 lg:inset-x-auto lg:bottom-[92px] lg:left-1/2 lg:-translate-x-1/2">
        {stage.pinned && <PinnedMessage by={stage.pinned.who} text={stage.pinned.text} />}
      </motion.div>

      {/* ============ MOBILE — the one pill, the sheets ============ */}
      <motion.div {...chromeMotion(chrome, 10)} className="absolute inset-x-0 bottom-5 z-10 flex justify-center px-4 lg:hidden">
        <div className="glass glass--prism flex items-center gap-0.5 rounded-full px-2 py-2" style={{ boxShadow: "0 24px 50px -20px rgba(0,0,0,0.85), inset 0 0 0 1px rgba(255,255,255,0.09)" }}>
          <PillButton label="Room chat" icon={Send} active={panel === "chat"} onClick={() => openPanel("chat")} />
          <PillButton label="Questions and poll" icon={Hand} active={panel === "qa"} onClick={() => openPanel("qa")} />
          <PillButton
            label={mic ? "Mute microphone" : "Unmute microphone"}
            icon={mic ? Mic : MicOff}
            active={mic}
            onClick={() => { const next = !mic; setMic(next); playSound(next ? "live.mic" : "live.mic.off"); toast(next ? "Your mic is live" : "Your mic rests — the room still hears the teacher", "ok"); poke(); }}
          />
          <PillButton label="Raise your hand" icon={Hand} active={hand} onClick={() => {
            const next = !hand;
            setHand(next);
            playSound(next ? "live.hand" : "live.mic.off");
            if (next) busRef.current?.raiseHand("A question for the teacher");
            toast(next ? "Your hand is raised — the teacher sees" : "Hand lowered", "noor");
            poke();
          }} />
          <PillButton label="Your notes" icon={FileText} active={panel === "notes"} onClick={() => openPanel("notes")} />
          <PillButton label="Ask Noor" icon={Sparkles} active={panel === "noor"} onClick={() => openPanel("noor")} accent />
          <PillButton label="Participants" icon={Users} active={panel === "people"} onClick={() => openPanel("people")} />
          {isHost && <PillButton label="Host tools" icon={Shield} active={hostOpen} onClick={() => { setHostOpen(true); poke(); }} />}
          {isHost && <PillButton label={recording ? "Recording — every second kept" : "Record the session for the replay"} icon={Radio} active={recording} onClick={() => { toggleRecording(); poke(); }} />}
          {isHost && recording && (
            <PillButton
              label={recPaused ? "Resume the recording" : "Rest the recording"}
              icon={recPaused ? Play : Pause}
              active={false}
              onClick={() => {
                if (!recRef.current) return;
                if (recPaused) { recRef.current.resume(); setRecPaused(false); toast("The recording resumes — kept from here", "noor"); }
                else { recRef.current.pause(); setRecPaused(true); toast("The recording rests — the session continues", "ok"); }
                poke();
              }}
            />
          )}
        </div>
      </motion.div>

      {/* the panels — arrive from below, leave when dismissed */}
      <ImmersiveSheet open={panel !== null} onClose={() => { setPanel(null); poke(); }} label="Classroom panel">
        {panel && (
          <div className="flex max-h-full min-h-0 flex-col">
            {sheetHead(SHEET_LABELS[panel])}
            <div className="min-h-0 flex-1 overflow-hidden px-5 pb-4 pt-3">{sheetBody(panel)}</div>
          </div>
        )}
      </ImmersiveSheet>

      {/* ============ DESKTOP — the lecture workspace ============== */}
      {/* left — the room, optional */}
      <AnimatePresence initial={false}>
        {deskLeft && !presenting && (
          <motion.aside
            key="left"
            initial={{ opacity: 0, x: -34, filter: "blur(8px)" }}
            animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, x: -26, filter: "blur(6px)", transition: { duration: 0.2 } }}
            transition={{ duration: DUR.glide, ease: EASE.rise }}
            className="absolute inset-y-0 left-0 z-20 hidden w-[232px] flex-col border-r border-[rgba(255,255,255,0.06)] bg-[rgba(2,2,3,0.82)] lg:flex"
            style={{ backdropFilter: "blur(18px)" }}
            aria-label="Participants panel"
          >
            <div className="flex items-center justify-between px-4 pb-2 pt-4">
              <span className="kicker !text-[0.54rem]">THE ROOM · {audience}</span>
              <button onClick={() => { setDeskLeft(false); poke(); }} className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--l-40)] transition-colors hover:bg-[rgba(255,255,255,0.07)] hover:text-[var(--l-100)]" aria-label="Collapse participants">
                <ChevronLeft size={15} />
              </button>
            </div>
            <div className="min-h-0 flex-1 px-3 pb-4">{peopleBody(true)}</div>
          </motion.aside>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {!deskLeft && chrome && !presenting && (
          <motion.button
            {...chromeMotion(true)}
            onClick={() => { setDeskLeft(true); poke(); }}
            className="mono absolute left-0 top-4 z-10 hidden h-11 items-center gap-2 rounded-r-full bg-[rgba(0,0,0,0.4)] px-3 text-[0.52rem] tracking-[0.16em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)] lg:flex"
            style={{ backdropFilter: "blur(10px)" }}
            aria-label="Show participants"
          >
            <Users size={13} /> <ChevronRight size={12} />
          </motion.button>
        )}
      </AnimatePresence>

      {/* right — the companion */}
      <AnimatePresence initial={false}>
        {deskRight && !presenting && (
          <motion.aside
            key="right"
            initial={{ opacity: 0, x: 40, filter: "blur(8px)" }}
            animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, x: 30, filter: "blur(6px)", transition: { duration: 0.2 } }}
            transition={{ duration: DUR.glide, ease: EASE.rise }}
            className="absolute inset-y-0 right-0 z-20 hidden w-[324px] flex-col border-l border-[rgba(255,255,255,0.06)] bg-[rgba(2,2,3,0.82)] lg:flex"
            style={{ backdropFilter: "blur(18px)" }}
            aria-label="Chat, queue, notes and Noor"
          >
            <div className="flex items-center justify-between px-4 pb-1 pt-4">
              <div className="flex items-center gap-1" role="tablist" aria-label="Companion panels">
                {([
                  { k: "chat", l: "CHAT" },
                  { k: "qa", l: "QUEUE" },
                  { k: "notes", l: "NOTES" },
                  { k: "noor", l: "NOOR" },
                ] as const).map((t) => (
                  <button
                    key={t.k}
                    role="tab"
                    aria-selected={deskTab === t.k}
                    onClick={() => { setDeskTab(t.k); poke(); }}
                    className={`mono rounded-full px-3 py-2 text-[0.54rem] tracking-[0.16em] transition-all duration-300 ${deskTab === t.k ? "text-[var(--noor)]" : "text-[var(--l-40)] hover:text-[var(--l-80)]"}`}
                    style={deskTab === t.k ? { background: "rgba(239,230,209,0.08)", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.25)" } : {}}
                  >
                    {t.l}
                  </button>
                ))}
              </div>
              <button onClick={() => { setDeskRight(false); poke(); }} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--l-40)] transition-colors hover:bg-[rgba(255,255,255,0.07)] hover:text-[var(--l-100)]" aria-label="Collapse companion panel">
                <ChevronRight size={15} />
              </button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col px-4 pb-4 pt-2">
              {deskTab === "chat" && chatBody}
              {deskTab === "qa" && qaBody}
              {deskTab === "notes" && notesBody}
              {deskTab === "noor" && noorBody}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {!deskRight && chrome && !presenting && (
          <motion.button
            {...chromeMotion(true)}
            onClick={() => { setDeskRight(true); poke(); }}
            className="mono absolute right-0 top-4 z-10 hidden h-11 items-center gap-2 rounded-l-full bg-[rgba(0,0,0,0.4)] px-3 text-[0.52rem] tracking-[0.16em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)] lg:flex"
            style={{ backdropFilter: "blur(10px)" }}
            aria-label="Show chat, queue, notes and Noor"
          >
            <Sparkles size={13} /> <ChevronLeft size={12} />
          </motion.button>
        )}
      </AnimatePresence>

      {/* resources — the teacher's table, on request */}
      <AnimatePresence>
        {resources && !presenting && (
          <ImmersiveSheet open onClose={() => setResources(false)} label="The teacher's table" side="right">
            <div className="flex max-h-full min-h-0 flex-col">
              <div className="flex shrink-0 items-center justify-between px-5 pb-3 pt-4" style={{ borderBottom: "1px solid var(--l-06)" }}>
                <span className="kicker !text-[0.56rem]">TEACHER&apos;S TABLE · TONIGHT&apos;S MATERIALS</span>
                <button onClick={() => setResources(false)} aria-label="Close resources" className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--l-40)] hover:bg-[rgba(255,255,255,0.06)]"><X size={13} /></button>
              </div>
              <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-5 py-4">
                {[
                  { t: "Scales Reference Deck — Forms V & VI", k: "PDF · 8 pages" },
                  { t: "Tonight's whiteboard (kept live)", k: "BOARD · updating" },
                  { t: "Session 14 — Noor's running summary", k: "NOTES · auto-generated" },
                ].map((r) => (
                  <button key={r.t} onClick={() => toast("Opened beside the class — nothing interrupted", "noor")} className="rounded-[var(--r-sm)] px-4 py-3.5 text-left transition-colors hover:bg-[rgba(255,255,255,0.05)]" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
                    <p className="text-[0.82rem] leading-[1.5] text-[var(--l-80)]">{r.t}</p>
                    <p className="mono mt-1.5 text-[0.5rem] tracking-[0.16em] text-[var(--noor-deep)]">{r.k.toUpperCase()}</p>
                  </button>
                ))}
              </div>
            </div>
          </ImmersiveSheet>
        )}
      </AnimatePresence>

      {/* bottom — the floating desk */}
      <motion.div {...chromeMotion(chrome && !presenting, 12)} className="absolute bottom-5 left-1/2 z-30 hidden -translate-x-1/2 lg:block">
        <div className="glass glass--prism flex items-center gap-1 rounded-full px-2.5 py-2.5" style={{ boxShadow: "0 30px 60px -24px rgba(0,0,0,0.9), inset 0 0 0 1px rgba(255,255,255,0.1)" }}>
          <DeskButton label={mic ? "Mute microphone" : "Unmute microphone"} active={mic} onClick={() => { const next = !mic; setMic(next); playSound(next ? "live.mic" : "live.mic.off"); poke(); }}>
            {mic ? <Mic size={16} strokeWidth={1.7} /> : <MicOff size={16} strokeWidth={1.7} />}
          </DeskButton>
          <DeskButton label={cam ? "Camera rests" : "Camera on"} active={cam} onClick={() => { setCam((c) => !c); toast(cam ? "Camera rests — your seat stays" : "Camera on — the room can see you", "ok"); poke(); }}>
            {cam ? <Camera size={16} strokeWidth={1.7} /> : <VideoOff size={16} strokeWidth={1.7} />}
          </DeskButton>
          <DeskButton label="Raise your hand" active={hand} onClick={() => { const next = !hand; setHand(next); playSound(next ? "live.hand" : "live.mic.off"); toast(next ? "Your hand is raised — the teacher sees" : "Hand lowered", "noor"); poke(); }}>
            <Hand size={16} strokeWidth={1.7} />
          </DeskButton>
          <DeskButton label={share ? "Stop sharing your screen" : "Share your screen"} active={share} onClick={() => { setShare((s) => !s); toast(share ? "Screen sharing ended" : "Your screen is shared with the room", "noor"); poke(); }}>
            <MonitorUp size={16} strokeWidth={1.7} />
          </DeskButton>
          <span className="mx-1 h-6 w-px bg-[var(--l-06)]" aria-hidden />
          <DeskButton label="Show participants" active={deskLeft} onClick={() => { setDeskLeft((o) => !o); poke(); }}>
            <Users size={16} strokeWidth={1.7} />
          </DeskButton>
          <DeskButton label="Room chat" active={deskRight && deskTab === "chat"} onClick={() => openDesk("chat")}>
            <Send size={16} strokeWidth={1.7} />
          </DeskButton>
          <DeskButton label="Your notes" active={deskRight && deskTab === "notes"} onClick={() => openDesk("notes")}>
            <FileText size={16} strokeWidth={1.7} />
          </DeskButton>
          <DeskButton label="The teacher's table" active={resources} onClick={() => { setResources((r) => !r); poke(); }}>
            <LayoutPanelLeft size={16} strokeWidth={1.7} />
          </DeskButton>
          {isHost && (
            <>
              <DeskButton label="Host tools" active={hostOpen} onClick={() => { setHostOpen(true); poke(); }}>
                <Shield size={16} strokeWidth={1.7} />
              </DeskButton>
              <DeskButton label={recording ? "Recording — every second kept" : "Record the session for the replay"} active={recording} onClick={() => { toggleRecording(); poke(); }}>
                <span className="relative flex items-center justify-center">
                  {recording && !recPaused && <span className="absolute h-6 w-6 rounded-full anim-glow-pulse" style={{ background: "rgba(226,138,118,0.4)" }} />}
                  <Radio size={16} strokeWidth={1.7} className="relative" />
                </span>
              </DeskButton>
              {recording && (
                <DeskButton
                  label={recPaused ? "Resume the recording" : "Rest the recording"}
                  active={recPaused}
                  onClick={() => {
                    if (!recRef.current) return;
                    if (recPaused) { recRef.current.resume(); setRecPaused(false); toast("The recording resumes — kept from here", "noor"); }
                    else { recRef.current.pause(); setRecPaused(true); toast("The recording rests — the session continues", "ok"); }
                    poke();
                  }}
                >
                  {recPaused ? <Play size={16} strokeWidth={1.7} /> : <Pause size={16} strokeWidth={1.7} />}
                </DeskButton>
              )}
            </>
          )}
          <span className="mx-1 h-6 w-px bg-[var(--l-06)]" aria-hidden />
          <DeskButton label="Presentation mode — clear the desk" active={presenting} onClick={() => { setPresenting(true); poke(); }}>
            <MonitorPlay size={16} strokeWidth={1.7} />
          </DeskButton>
        </div>
      </motion.div>

      {/* the ending — the circle closes */}
      <LiveEnding
        open={ending}
        onClose={() => { setEnding(false); go("live"); }}
        title={roomState?.title ?? session?.title ?? "The gathering"}
        minutes={Math.round(elapsed / 60)}
        points={firesRef.current}
        notes={notesCountRef.current}
        onReplay={() => { setEnding(false); go("live/replay"); }}
        onToast={(t, tone) => toast(t, tone)}
      />

      {/* the host's drawer — the room's authority, softly held */}
      {isHost && (
        <HostTools
          open={hostOpen}
          onClose={() => setHostOpen(false)}
          audience={audience}
          waiting={waitCount}
          hands={[...hands, ...busHands.filter((h) => h.state === "raised").map((h) => ({ id: h.id, n: h.name, note: h.note, min: Math.round(elapsed / 60) }))]}
          stage={seats}
          chat={allChat.map((c) => ({ id: c.id, who: c.who, text: c.text }))}
          slowMode={slowMode}
          poll={poll}
          onToast={(t, tone) => toast(t, tone)}
          onAdmitHand={(id) => {
            const h = hands.find((x) => x.id === id);
            setHands((hs) => hs.filter((x) => x.id !== id));
            if (h && !seats.some((x) => x.id === id)) setSeats((ss) => [...ss, { id: h.id, n: h.n, mic: false }]);
            busRef.current?.setHandState(id, "admitted");
            toast(`${h?.n ?? "They"} stepped onto the stage — mic held closed until you open it`, "noor");
          }}
          onLowerHand={(id) => {
            setHands((hs) => hs.filter((x) => x.id !== id));
            busRef.current?.setHandState(id, "lowered");
          }}
          onSpotlight={(id) => {
            setSeats((ss) => ss.map((x) => ({ ...x, spotlight: x.id === id ? !x.spotlight : false })));
            toast("The stage holds one light high", "noor");
          }}
          onPromote={(id) => {
            setSeats((ss) => ss.map((x) => (x.id === id ? { ...x, cohost: !x.cohost } : x)));
            toast("They keep the door with you now", "noor");
          }}
          onMuteStage={(id) => {
            setSeats((ss) => ss.map((x) => (x.id === id ? { ...x, mic: !x.mic } : x)));
            toast("Their mic answered you", "noor");
          }}
          onRemoveStage={(id) => {
            setSeats((ss) => ss.filter((x) => x.id !== id));
            toast("Brought back to the seats — with salaam", "noor");
          }}
          onDeleteMsg={(id) => {
            setChat((cs) => cs.filter((c) => c.id !== id));
            busRef.current?.deleteChat(id); // removed in every room at once
          }}
          onMuteAuthor={(who) => toast(`${who.toUpperCase()} may listen again in ten minutes`, "noor")}
          onSlowMode={(v) => {
            setSlowMode(v);
            busRef.current?.patchState({ slowMode: v }); // the room's switch, not a toast
            toast(v ? "The room speaks one word at a time" : "The room speaks freely again", "noor");
          }}
          onLaunchPoll={(np) => {
            setPoll({ ...np, votes: np.options.map(() => 0), open: true });
            busRef.current?.patchState({ poll: { q: np.q, options: np.options, open: true } });
            toast("The room was asked", "noor");
          }}
          onClosePoll={() => {
            setPoll(null);
            busRef.current?.patchState({ poll: null });
          }}
        />
      )}
    </div>
  );
}

/* ---- the mobile pill button — 44px, a thumb's reach ---------- */

function PillButton({
  label, icon: Icon, onClick, active, accent,
}: {
  label: string; icon: typeof Mic; onClick: () => void; active?: boolean; accent?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      className="flex h-11 w-11 items-center justify-center rounded-full transition-all duration-300 hover:bg-[rgba(255,255,255,0.08)] active:scale-[0.94]"
      style={active ? { background: "rgba(239,230,209,0.1)", color: "var(--noor)", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.3)" } : accent ? { color: "var(--noor-deep)" } : { color: "var(--l-60)" }}
    >
      <Icon size={16} strokeWidth={1.7} aria-hidden />
    </button>
  );
}

/* ---- the desk button — 44px, the desktop control ------------- */

function DeskButton({
  label, onClick, active, children,
}: {
  label: string; onClick: () => void; active?: boolean; children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      className="flex h-11 w-11 items-center justify-center rounded-full transition-all duration-300 hover:bg-[rgba(255,255,255,0.08)] active:scale-[0.94]"
      style={active ? { background: "rgba(239,230,209,0.1)", color: "var(--noor)", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.3)" } : { color: "var(--l-60)" }}
    >
      {children}
    </button>
  );
}

/* ---- the room's question queue — real hands, raised on the bus.
   Every question arrived from a person actually in the room; the
   vote count is the number of real presence ids behind it; the
   host settles them in order of need. When the room is quiet,
   the queue says so instead of inventing voices. ---- */

function RoomQA({
  questions, myId, elapsedLabel, isHost, onAsk, onVote, onAnswer, onToast,
}: {
  questions: BusQA[];
  myId: string;
  elapsedLabel?: string;
  isHost: boolean;
  onAsk: (text: string) => void;
  onVote: (id: string) => void;
  onAnswer: (id: string) => void;
  onToast?: (text: string, tone?: "ok" | "noor" | "live") => void;
}) {
  const [draft, setDraft] = useState("");
  const [focus, setFocus] = useState(false);

  const open = useMemo(
    () => questions.filter((q) => !q.answer).sort((a, b) => b.votes.length - a.votes.length),
    [questions]
  );
  const settled = useMemo(() => questions.filter((q) => q.answer), [questions]);

  const submit = () => {
    const t = draft.trim();
    if (!t) return;
    onAsk(t);
    setDraft("");
    onToast?.("Your question joined the queue", "noor");
  };

  return (
    <div className="flex min-h-0 flex-col">
      {/* composer */}
      <div
        className="rounded-[var(--r-md)] px-4 pt-3.5 pb-3 transition-all duration-300"
        style={{ boxShadow: focus ? "inset 0 0 0 1px rgba(239,230,209,0.35), 0 0 26px -10px rgba(239,230,209,0.25)" : "inset 0 0 0 1px var(--l-06)" }}
      >
        <div className="flex items-center gap-2.5">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onFocus={() => setFocus(true)}
            onBlur={() => setFocus(false)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) submit(); }}
            placeholder="Ask the room…"
            aria-label="Ask a question"
            className="min-w-0 flex-1 bg-transparent text-[0.92rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
          />
          <button
            onClick={submit}
            disabled={!draft.trim()}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all disabled:opacity-30"
            style={{ background: draft.trim() ? "var(--noor)" : "transparent" }}
            aria-label="Send question"
          >
            <Send size={14} color={draft.trim() ? "var(--s-2)" : "var(--l-20)"} />
          </button>
        </div>
        {elapsedLabel && <p className="mono mt-2 text-[0.52rem] tracking-[0.14em] text-[var(--l-20)]">STAMPED {elapsedLabel}</p>}
      </div>

      {/* queue — ordered by need, counted from real presence */}
      <div className="mt-4 flex flex-col gap-2.5">
        <span className="kicker !text-[0.56rem]">THE QUEUE · BY NEED, NOT NOISE</span>
        <AnimatePresence initial={false}>
          {open.map((q) => {
            const mine = !!myId && q.votes.includes(myId);
            return (
              <motion.div
                key={q.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.2 } }}
                transition={{ duration: DUR.glide, ease: EASE.rise }}
                className="flex items-start gap-3 rounded-[var(--r-md)] px-4 py-3.5"
                style={{ boxShadow: "inset 0 0 0 1px var(--l-06)", background: mine ? "rgba(239,230,209,0.04)" : undefined }}
              >
                <button
                  onClick={() => onVote(q.id)}
                  aria-label={mine ? "Remove your vote" : "I need this answered too"}
                  aria-pressed={mine}
                  className="flex w-10 shrink-0 flex-col items-center gap-0.5 rounded-[var(--r-sm)] py-1.5 transition-all active:scale-90"
                  style={{ background: mine ? "rgba(239,230,209,0.10)" : "rgba(255,255,255,0.03)", boxShadow: mine ? "inset 0 0 0 1px rgba(239,230,209,0.3)" : "inset 0 0 0 1px rgba(255,255,255,0.05)" }}
                >
                  <motion.span animate={mine ? { y: [-3, 0] } : { y: 0 }} transition={{ duration: 0.3, ease: EASE.rise }}>
                    <ArrowUp size={13} color={mine ? "var(--noor)" : "var(--l-40)"} />
                  </motion.span>
                  <span className="mono text-[0.6rem]" style={{ color: mine ? "var(--noor)" : "var(--l-40)" }}>{q.votes.length}</span>
                </button>
                <div className="min-w-0 flex-1">
                  <p className="mono text-[0.52rem] tracking-[0.14em] text-[var(--l-20)]">{q.name.toUpperCase()}</p>
                  <p className="mt-1.5 text-[0.86rem] leading-[1.65] text-[var(--l-80)]">{q.text}</p>
                  {isHost && (
                    <button
                      onClick={() => onAnswer(q.id)}
                      className="mono mt-2.5 flex min-h-[30px] items-center gap-1.5 text-[0.54rem] tracking-[0.16em] text-[var(--ok)] transition-opacity hover:opacity-80"
                    >
                      <CheckCircle2 size={12} /> MARK ANSWERED
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        {open.length === 0 && (
          <p className="py-6 text-center text-[0.84rem] leading-[1.7] text-[var(--l-40)]">
            Questions gather here as the room raises them.
          </p>
        )}
      </div>

      {/* settled — the host's answers, kept */}
      {settled.length > 0 && (
        <div className="mt-5 flex flex-col gap-2.5">
          <span className="kicker !text-[0.56rem]">SETTLED</span>
          {settled.map((q) => (
            <div key={q.id} className="rounded-[var(--r-md)] px-4 py-3.5" style={{ boxShadow: "inset 0 0 0 1px var(--l-03)", opacity: 0.75 }}>
              <p className="text-[0.82rem] leading-[1.6] text-[var(--l-40)] line-through decoration-[rgba(255,255,255,0.15)]">{q.text}</p>
              <p className="mt-2 text-[0.8rem] leading-[1.6] text-[var(--l-60)]">
                <span className="mono text-[0.52rem] tracking-[0.14em] text-[var(--noor-deep)]">{(q.answeredBy ?? "The host").toUpperCase()} · </span>
                {q.answer}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
