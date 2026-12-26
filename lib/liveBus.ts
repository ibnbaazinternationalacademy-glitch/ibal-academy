"use client";

/* ============================================================
   THE LIVE BUS — a real transport for real rooms, on two legs.

   Leg 1 — BroadcastChannel: tabs on the same device are
   genuinely two hands in one room, with zero infrastructure.
   Leg 2 — Supabase Realtime Broadcast (verified live on this
   project): the same events also cross devices, so a room is
   one room wherever a hand opens it from. Every event is
   stamped with a unique id; a receiver that sees the same id
   twice (once per leg) drops the duplicate — no double words,
   no double presence.

   THE AUTHORITY LAW (P0-1 fix — see lib/liveRoom.ts):
   the room's state, moderation and the host's signaling now
   carry a signed envelope (ECDSA P-256, key published in the
   `live_rooms` ledger row). Receivers verify every envelope
   against the database's own truth before it may move a room.
   A room the ledger does not know cannot speak with authority.
   Without the cloud leg the room degrades honestly to
   same-device transport only — the previous local posture,
   stated and unchanged.
   ============================================================ */

import type { Envelope, HostAuthority, VerifyContext, LedgerAnswer } from "@/lib/liveRoom";
import { askLedger, beatRoom, patchRoomSeq, endRoomOnLedger, modRoom, canonicalEnvelope, verifyEnvelope } from "@/lib/liveRoom";

export type RoomState = {
  room: string;
  title: string;
  host: string;
  hostId: string;        // the host's presence id on the bus
  hostUserId?: string;   // the host's real auth uid — the ledger's own name for them
  seq?: number;         // the ledger's sequence — rides only inside signed envelopes
  status: "open" | "ended";
  startedAt: number;
  endedAt?: number;
  /* THE STREAM'S OWN NAME — `IBAL-XXXXXX`, minted when the hall
     opens, riding the state to every viewer, the share link and
     the replay that is kept after. Two evenings never share one. */
  streamId?: string;
  /* the platform's own row for this evening (live_sessions.id) — the
     host patches it in once the ledger opens it, so every viewer's
     attendance and the shelved replay point at the same truth */
  liveSessionId?: string;
  slowMode: boolean;
  streaming: boolean;   // the host is publishing camera/mic — a real stream exists
  pinned: { who: string; text: string } | null;
  poll: { q: string; options: string[]; open: boolean } | null;
  /* THE STAGE — the hands the host seated, carried in the room's
     own state so every device holds the same truth: who stands,
     who holds the one light, who keeps the door with the host.
     No seat claims an audio path — this room's stage is a place in
     the room's record, not a second microphone. */
  stage?: { id: string; n: string; spotlight?: boolean; cohost?: boolean }[];
};

/* THE STREAM ID — the mint. Unambiguous letters and figures only
   (no I/L/O/0/1): the id is spoken aloud, copied by hand, and
   written into the replay's name — a person must carry it
   accurately across a room. */
const STREAM_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export function makeStreamId(): string {
  let s = "";
  try {
    const bytes = new Uint8Array(6);
    crypto.getRandomValues(bytes);
    for (const b of bytes) s += STREAM_ALPHABET[b % STREAM_ALPHABET.length];
  } catch {
    for (let i = 0; i < 6; i++) s += STREAM_ALPHABET[Math.floor(Math.random() * STREAM_ALPHABET.length)];
  }
  return `IBAL-${s}`;
}

export type BusCaption = {
  id: string;
  room: string;
  name: string;
  text: string;
  lang: string;
  ar?: string;         // the Arabic line, when a translation engine answers
  at: number;
};

export type BusChat = {
  id: string;
  room: string;
  who: string;        // presence id
  name: string;
  text: string;
  at: number;
  deleted?: boolean;
  byHost?: boolean;
  /* the speaker's own photograph — the light they chose to wear in
     this room; carried only with their own words */
  avatar?: string | null;
  initials?: string;
  /* the speaker's own two letters, if they said where they gather
     from — shown beside their name in the hall, never inferred */
  cc?: string | null;
};

export type BusQA = {
  id: string;
  room: string;
  name: string;
  text: string;
  votes: string[];    // presence ids
  answer?: string;
  answeredBy?: string;
};

export type BusHand = {
  id: string;
  room: string;
  name: string;
  note: string;
  state: "raised" | "admitted" | "lowered";
  /* the raiser's own bus id — the host's answer (admit, lower) can
     then reach the hand that raised it, on the device that raised it */
  who?: string;
};

export type BusReaction = { id: string; room: string; key: string };

export type BusReport = {
  room: string;
  from: string;        // presence id
  name: string;
  kind: "chat" | "stream";
  text: string;
  at: number;
};

export type BusMute = { room: string; target: string; until: number; by: string };

type BusEvent =
  | { t: "state"; state: RoomState; env?: Envelope }
  | { t: "chat"; msg: BusChat }
  | { t: "chat-delete"; room: string; id: string }
  | { t: "presence"; id: string; name: string; role: "host" | "audience"; at: number; cc?: string | null; av?: string | null }
  | { t: "presence-bye"; id: string }
  | { t: "reaction"; r: BusReaction }
  | { t: "qa"; q: BusQA }
  | { t: "caption"; c: BusCaption }
  | { t: "qa-vote"; room: string; id: string; voter: string }
  | { t: "qa-answer"; room: string; id: string; answer: string; by: string }
  | { t: "hand"; h: BusHand }
  | { t: "hand-state"; room: string; id: string; state: BusHand["state"] }
  | { t: "poll-vote"; room: string; idx: number; voter: string }
  | { t: "ping"; from: string; at: number }
  | { t: "pong"; to: string; at: number }
  /* WebRTC signaling — the stream's offer/answer/ICE travel the same
     two legs as every other word in the room */
  | { t: "sig-hello"; room: string; from: string }
  | { t: "sig-offer"; room: string; to: string; from: string; sdp: string; env?: Envelope }
  | { t: "sig-answer"; room: string; to: string; from: string; sdp: string; env?: Envelope }
  | { t: "sig-ice"; room: string; to: string; from: string; cand: unknown; env?: Envelope }
  /* moderation — the host's authority, applied room-wide */
  | { t: "mod-mute"; room: string; target: string; until: number; by: string; env?: Envelope }
  | { t: "mod-block"; room: string; target: string; by: string; env?: Envelope }
  | { t: "mod-unblock"; room: string; target: string; by: string; env?: Envelope }
  | { t: "report"; report: BusReport };

export type SignalEvent =
  | { t: "sig-hello"; room: string; from: string }
  | { t: "sig-offer"; room: string; to: string; from: string; sdp: string }
  | { t: "sig-answer"; room: string; to: string; from: string; sdp: string }
  | { t: "sig-ice"; room: string; to: string; from: string; cand: unknown };

export type LiveHandle = {
  id: string;
  /* speak — the room's own law: a muted hand's word is not carried,
     and the sender is told so by the return (never a silent drop) */
  send: (text: string) => boolean;
  react: (key: string) => void;
  caption: (text: string, lang: string, ar?: string) => void;
  ask: (text: string) => void;
  voteQA: (id: string) => void;
  answerQA: (id: string, answer: string) => void;
  raiseHand: (note: string) => void;
  setHandState: (id: string, state: BusHand["state"]) => void;
  votePoll: (idx: number) => void;
  deleteChat: (id: string) => void;
  patchState: (patch: Partial<RoomState>) => void;
  /* WebRTC and moderation events — the host mutes and blocks by
     name; viewers report; the signaling carries the stream */
  signal: (ev: SignalEvent) => void;
  mute: (target: string, minutes: number) => void;
  block: (target: string) => void;
  unblock: (target: string) => void;
  report: (kind: "chat" | "stream", text: string) => void;
  /* the host opens the room after arriving — the room's truth is
     created, announced, and the host's own id becomes its hostId */
  open: (init: Omit<RoomState, "room" | "startedAt" | "status">) => void;
  /* ARMING THE HOST — the screen mints the room's signing key at GO
     LIVE and opens the ledger row (openRoomOnLedger); the starting
     sequence the ledger returned is installed here and every state,
     moderation and signaling envelope from this hand is signed from
     this moment on. Called once, after the ledger opened the room. */
  armHost: (auth: HostAuthority, authUid: string, startSeq: number) => void;
  end: () => void;
  ping: () => void;
  leave: () => void;
  /* the hand's presence facts may change while the room lives — a
     photograph that resolved late, a name corrected, a country said.
     The next heartbeat carries the new truth; nothing re-joins. */
  updateMe: (patch: { name?: string; cc?: string | null; avatar?: string | null; initials?: string }) => void;
};

export type LiveHandlers = {
  onState?: (s: RoomState | null) => void;
  onChat?: (msg: BusChat, deleted?: { id: string }) => void;
  onPresence?: (peers: { id: string; name: string; role: "host" | "audience"; cc?: string | null; avatar?: string | null }[]) => void;
  onReaction?: (r: BusReaction) => void;
  onCaption?: (c: BusCaption) => void;
  onQA?: (questions: BusQA[]) => void;
  onHand?: (hands: BusHand[]) => void;
  onPollVote?: (idx: number) => void;
  onRTT?: (ms: number) => void;
  onSignal?: (ev: SignalEvent) => void;
  onMute?: (m: { target: string; until: number }) => void;
  onBlock?: (target: string) => void;
  onReport?: (r: BusReport) => void;
  onEnded?: () => void;
  /* the host's heartbeat stopped — the room was open and now no
     announce has crossed STALE_MS: the honest answer is silence,
     never an eternal CONNECTING */
  onStale?: () => void;
};

const CH = "ibal-live";
const HEARTBEAT_MS = 2200;
const STALE_MS = 6500;

const isBrowser = () => typeof window !== "undefined" && typeof BroadcastChannel !== "undefined";

function uid(): string {
  try { return crypto.randomUUID?.() ?? `b-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`; }
  catch { return `b-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`; }
}

/* the wire form — every event carries a unique id so the same
   event arriving on both legs is counted once */
type BusWire = BusEvent & { _eid?: string };
const seenEids = new Map<string, number>();
const SEEN_MAX = 4000;
function seenBefore(eid: string | undefined): boolean {
  if (!eid) return false;
  if (seenEids.has(eid)) return true;
  seenEids.set(eid, Date.now());
  if (seenEids.size > SEEN_MAX) {
    const cutoff = Date.now() - 120000;
    for (const [k, ts] of seenEids) { if (ts < cutoff) seenEids.delete(k); else break; }
  }
  return false;
}

/* ---- passive listen — the rail's LIVE lamp ----------------------
   Watches a room's state without joining it: no presence, no
   heartbeats, no chat — the viewer count stays honest. Used by
   the shell to light the seminar lamp when the hall is open. */
export function listenRoom(room: string, onState: (s: RoomState | null) => void): () => void {
  if (!isBrowser()) return () => {};
  const ch = new BroadcastChannel(CH);
  let off: (() => void) | null = null;
  /* the newest truth this listener holds — older epochs never
     overwrite it (the epoch law, same as a joined room) */
  let last: RoomState | null = null;
  /* THE PLATFORM'S OWN WORD — the lamp answers to the ledger too: a
     room the platform never opened cannot light it. The ask is
     throttled (the announce repeats every few seconds; one question
     per window is plenty). While the verdict is unknown the lamp
     follows the wire, as before. */
  let verdict: "unknown" | "row" | "no-row" | "degrade" = "unknown";
  let verdictAt = 0;
  const askTruth = () => {
    if (verdict === "row" || verdict === "degrade") return;
    if (Date.now() - verdictAt < 10000) return;
    verdictAt = Date.now();
    void (async () => {
      try {
        const { askLedger } = await import("@/lib/liveRoom");
        const a = await askLedger(room);
        verdict = a.kind === "row" ? "row" : a.kind === "no-row" ? "no-row" : "degrade";
        if (verdict === "no-row" && last) { last = null; onState(null); }
      } catch { verdict = "degrade"; }
    })();
  };
  /* THE STALENESS LAW — an open hall exists only while its host's
     heartbeat carries it (every 2.2s the state re-announces). A
     state that stops arriving is a host whose browser died: the
     lamp goes dark, the door stops walking strangers into a
     room nobody is broadcasting. */
  let lastAt = 0;
  const watchdog = setInterval(() => {
    if (last && Date.now() - lastAt > STALE_MS) {
      last = null;
      lastAt = 0;
      onState(null);
    }
  }, HEARTBEAT_MS);
  const newer = (s: RoomState) => {
    askTruth();
    if (verdict === "no-row") return; /* the platform says no such room */
    if (last && s.startedAt < last.startedAt) return;
    /* THE ZOMBIE LAW — a close from long before this hand looked is
       history, not a live truth: a stale re-announcer may not hold
       the door in a room that ended before this listener came */
    if (s.status === "ended" && Date.now() - (s.endedAt ?? 0) > 120000) return;
    last = s;
    lastAt = Date.now();
    onState(s);
  };
  ch.onmessage = (e: MessageEvent) => {
    const w = e.data as BusWire;
    if (!w || w.t !== "state" || w.state.room !== room) return;
    newer(w.state);
  };
  (async () => {
    try {
      const { isCloudConfigured, supabase } = await import("@/lib/supabase");
      if (!isCloudConfigured()) return;
      const db = await supabase();
      if (!db) return;
      const rch = db.channel(`ibal-live-room:${room}`);
      await new Promise<void>((resolve) => {
        const t = setTimeout(resolve, 4000);
        rch
          .on("broadcast", { event: "ev" }, ({ payload }: { payload: BusWire }) => {
            if (!payload || payload.t !== "state" || payload.state.room !== room) return;
            newer(payload.state);
          })
          .subscribe((status: string) => {
            if (status === "SUBSCRIBED") { clearTimeout(t); resolve(); }
            else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") { clearTimeout(t); resolve(); }
          });
      });
      off = () => { try { db.removeChannel(rch); } catch { /* already gone */ } };
    } catch { /* the local leg alone still lights the lamp on this device */ }
  })();
  return () => {
    clearInterval(watchdog);
    off?.();
    try { ch.close(); } catch { /* already closed */ }
  };
}

/* join a room. `openState` — pass it only as the host opening a room;
   joiners pass nothing and receive the state from the bus.
   `me.authority` — the host's signing authority (created by the screen
   after the ledger opened the room); `me.authUid` — the host's real
   auth uid that rides every signed envelope. */
export function joinLive(
  room: string,
  meIn: { name: string; isHost: boolean; authUid?: string | null; authority?: HostAuthority | null; cc?: string | null; avatar?: string | null; initials?: string },
  openState: Omit<RoomState, "room" | "startedAt" | "status"> | null,
  h: LiveHandlers,
): LiveHandle | null {
  if (!isBrowser()) return null;
  const id = uid();
  const ch = new BroadcastChannel(CH);
  /* the hand's own presence facts — kept mutable so a photograph that
     resolves after the join (a signed vault URL) can be worn without
     re-opening the room; the heartbeat and the words read this truth.
     The parameter stays untouched; the room speaks the mirror. */
  const me: { name: string; isHost: boolean; authUid?: string | null; authority?: HostAuthority | null; cc?: string | null; avatar?: string | null; initials?: string } = { ...meIn };
  /* the host's signing authority — installed at join when the screen
     already holds it, or armed later at GO LIVE once the ledger opened
     the room (the only moment the starting sequence becomes known) */
  let authority: { auth: HostAuthority; hostUid: string; seq: number } | null =
    me.isHost && me.authority ? { auth: me.authority, hostUid: me.authUid ?? "", seq: 1 } : null;
  /* THE ROOM'S OWN VERDICT — asked of the platform's ledger, throttled:
     - "row"     — the room is the platform's: every authority-bearing
                   event must carry a signature the ledger's own key
                   verifies (the `verify` context below).
     - "no-row"  — the ledger ANSWERED and knows no such room: on a
                   configured platform that word is final, and the room
                   carries no words at all — no state, no moderation, no
                   chat. (The verdict is re-asked, throttled, so a room
                   still in its opening second is met when its row lands.)
     - "degrade" — no ledger configured, or the ledger could not be
                   asked: the honest same-device posture, as before.
     - "unknown" — the first ask is still in flight: non-authority
                   events flow (the opening gap is real), authority is
                   gated behind the ask (awaited, with a slow-network
                   escape). */
  let verdict: "unknown" | "row" | "no-row" | "degrade" = "unknown";
  let verify: VerifyContext | null = null;
  let verdictAt = 0;
  let verdictAsk: Promise<void> | null = null;
  const applyVerdict = (a: LedgerAnswer) => {
    const next: typeof verdict = a.kind === "row" ? "row" : a.kind === "no-row" ? "no-row" : "degrade";
    if (a.kind === "row") verify = a.ctx;
    if (next !== verdict) {
      verdict = next;
      /* a verdict change re-anchors the room: any state that arrived
         while the verdict was unknown is unproven and is withdrawn —
         except the host's own locally minted room, which is theirs.
         The room's next signed announce re-establishes the truth. */
      if (state && !(me.isHost && state.hostId === id)) {
        state = null;
        h.onState?.(null);
      }
    }
  };
  const ensureRoomVerdict = (): Promise<void> => {
    if (verdict === "row" || verdict === "degrade") return Promise.resolve();
    if (verdict === "no-row" && Date.now() - verdictAt < 2500) return Promise.resolve();
    if (verdictAsk) return verdictAsk;
    verdictAt = Date.now();
    verdictAsk = askLedger(room).then((a: LedgerAnswer) => {
      applyVerdict(a);
      verdictAsk = null;
    }).catch(() => {
      if (verdict === "unknown") verdict = "degrade";
      verdictAsk = null;
    });
    return verdictAsk;
  };
  let state: RoomState | null = null;
  const peers = new Map<string, { name: string; role: "host" | "audience"; at: number; cc?: string | null; av?: string | null }>();
  const chatLog = new Map<string, BusChat>();
  const qaLog = new Map<string, BusQA>();
  const handLog = new Map<string, BusHand>();
  const pollVotes = new Map<number, Set<string>>();
  /* moderation — mutes and blocks issued by the room's host. The
     host's identity is the state's hostId, so a random hand cannot
     silence another hand: only the id that opened the room (or the
     id it named) carries this authority on the bus. Cooperative
     enforcement — the host's own client also deletes what arrives. */
  const mutedUntil = new Map<string, number>();
  const blocked = new Set<string>();
  const isAuthority = (by: string) => !!state && state.hostId === by;
  let heart: ReturnType<typeof setInterval> | null = null;
  /* THE STALENESS WATCHDOG — the room's state rides the host's own
     heartbeat (re-announced every 2.2s). When an open hall stops
     announcing, its host's connection died: after a grace window the
     room tells the truth (onStale) instead of promising a stream
     nobody is sending — an eternal CONNECTING is a lie. */
  let lastStateAt = 0;
  let staleFired = false;
  let endedEpoch = -1;
  const staleWatch = setInterval(() => {
    if (state?.status === "open" && lastStateAt > 0 && Date.now() - lastStateAt > STALE_MS + 2000) {
      if (!staleFired) { staleFired = true; h.onStale?.(); }
    }
  }, HEARTBEAT_MS);
  let eidSeq = 0;

  const emitPresence = () => {
    const now = Date.now();
    for (const [pid, p] of peers) {
      if (now - p.at > STALE_MS) peers.delete(pid);
    }
    h.onPresence?.([...peers.entries()].map(([pid, p]) => ({ id: pid, name: p.name, role: p.role, cc: p.cc ?? null, avatar: p.av ?? null })));
  };

  const emitQA = () => h.onQA?.([...qaLog.values()]);
  const emitHands = () => h.onHand?.([...handLog.values()]);

  /* ---- the authority gate ---------------------------------------
     State, moderation and host-originated signaling may only move a
     room when they carry a valid signed envelope — the ledger's key,
     the ledger's host, the ledger's sequence. When the ledger does
     not know the room (same-device mode) the event passes as before:
     there is no cross-device surface to defend. An event that CLAIMS
     authority but fails verification is dropped, and the truth is
     re-fetched so the context self-heals. */
  const isAuthorityEvent = (t: string) =>
    t === "state" || t === "mod-mute" || t === "mod-block" || t === "mod-unblock";
  /* the last self-heal fetch — throttled, so a flood of forged
     authority events cannot become a flood of ledger reads */
  let healTriedAt = 0;
  const gate = async (t: string, env: Envelope | undefined, payload: unknown, from: string): Promise<boolean> => {
    if (!isAuthorityEvent(t) && t !== "sig-offer" && t !== "sig-ice" && t !== "sig-answer") return true;
    /* AN OFFER MAY ONLY COME FROM THE ROOM'S OWN HOST — and it must
     carry that host's signature. An offer from any other hand is a
     spoofed stream: it is dropped before the subscriber ever sees it
     (the second half of P0-1 — identity, not just integrity). */
    if (t === "sig-offer" && (!state || from !== state.hostId)) return false;
    /* ICE and answers FROM the host must be signed; a viewer's own
     answers and ICE toward the host are not authority — the host gates
     them by its own connection table */
    const isHostOriginated = t.startsWith("sig-") ? !!state && from === state.hostId : true;
    if (!isHostOriginated) return true;
    /* THE PLATFORM'S OWN WORD — a room the ledger answered "no such
       room" for has no authority to verify against; an unreachable
       ledger keeps the same-device posture; an unanswered ask is
       awaited here (with a slow-network escape) so a forged state
       cannot slip through the opening gap. */
    if (verdict === "unknown") {
      const slow = await Promise.race([
        ensureRoomVerdict().then(() => false),
        new Promise<boolean>((r) => { setTimeout(() => r(true), 1200); }),
      ]);
      if (slow) return true; /* the ledger is too slow to vouch — the previous posture holds this once */
    }
    if (verdict === "degrade") return true;
    if (verdict === "no-row") return false;
    /* the room is the platform's: only a signed envelope may move it */
    if (!verify || !env) return false;
    if (await verifyEnvelope(verify, env, payload)) return true;
    /* SELF-HEAL — the signature failed. The truth may have been
       re-minted: a re-opened room publishes a new key and a higher seq,
       and the context this hand holds is the last evening's. The
       ledger's own word is fetched — throttled — and the envelope
       asked once more. A signature that still fails is a forgery. */
    const now = Date.now();
    if (now - healTriedAt < 2500) return false;
    healTriedAt = now;
    const a = await askLedger(room);
    applyVerdict(a);
    if (a.kind !== "row" || !verify) return false;
    if (a.ctx.keyB64 === verify.keyB64) return false;
    verify = a.ctx;
    return verifyEnvelope(verify, env, payload);
  };

  /* ---- the two legs ------------------------------------------------
     Every event is stamped with a unique id and posted to both:
     the local channel (same-device) and the Supabase Realtime
     broadcast channel (cross-device). The receiver dedups by id. */

  /* the room a wire event belongs to — null for the room-less events
     (presence, ping/pong), which the shared local channel carries for
     every room on the device */
  const roomOf = (w: BusWire): string | null => {
    switch (w.t) {
      case "state": return w.state?.room ?? null;
      case "chat": return w.msg?.room ?? null;
      case "chat-delete": return w.room;
      case "reaction": return w.r?.room ?? null;
      case "caption": return w.c?.room ?? null;
      case "qa": return w.q?.room ?? null;
      case "hand": return w.h?.room ?? null;
      case "report": return w.report?.room ?? null;
      case "qa-vote": case "qa-answer": case "hand-state": case "poll-vote":
      case "sig-hello": case "sig-offer": case "sig-answer": case "sig-ice":
      case "mod-mute": case "mod-block": case "mod-unblock": return w.room;
      default: return null;
    }
  };

  const dispatch = (ev: BusWire) => {
    if (!ev || typeof ev.t !== "string") return;
    if (seenBefore(ev._eid)) return;
    const r = roomOf(ev);
    if (r !== null && r !== room) return; /* one bus per room — another room's words are not ours */
    if (r !== null) {
      /* THE PLATFORM'S OWN WORD — a room the ledger answered "no such
         room" for carries no words at all: not its state, not its
         moderation, not its chat. The ask is fire-and-forget here
         (words may not wait); authority events are awaited in the gate. */
      void ensureRoomVerdict();
      if (verdict === "no-row") return;
    }
    switch (ev.t) {
      case "state": {
        if (ev.state.room !== room) return;
        /* THE AUTHORITY GATE — a state that fails the ledger's signature
           never moves this room, no matter its epoch or timestamp. The
           gate is async (WebCrypto); the state logic runs in its wake. */
        void (async () => {
          if (!(await gate("state", ev.env, ev.state, ev.state.hostId))) return;
          /* THE ZOMBIE LAW — an end from long before this hand arrived
             is history, not a room to walk into: a stale re-announcer
             may not trap a late arrival in a room that already
             closed before they came */
          if (ev.state.status === "ended" && Date.now() - (ev.state.endedAt ?? 0) > 120000) return;
          /* the epoch law — every open of the hall begins a new epoch
             (its startedAt); a state from an older epoch is the last
             gathering's closing words, re-echoed by a hand that has
             not yet heard the news, and must never overwrite the
             newer truth — or a re-opened room is silenced by its own
             history within one heartbeat */
          if (state && ev.state.startedAt < state.startedAt) return;
          /* the sequence law — the ledger's seq only ever rises; a
             replayed older envelope (even honestly signed) is history */
          if (state && typeof ev.state.seq === "number" && typeof state.seq === "number"
              && ev.state.seq < state.seq) return;
          state = ev.state;
          lastStateAt = Date.now();
          if (state.status === "open") staleFired = false;
          h.onState?.(state);
          if (state.status === "ended" && endedEpoch !== state.startedAt) {
            endedEpoch = state.startedAt;
            h.onEnded?.();
          }
        })();
        return;
      }
      case "presence":
        if (!ev.id || ev.id === id) return;
        peers.set(ev.id, { name: ev.name, role: ev.role, at: ev.at, cc: ev.cc ?? null, av: ev.av ?? null });
        emitPresence();
        return;
      case "presence-bye":
        peers.delete(ev.id);
        emitPresence();
        return;
      case "chat":
        if (ev.msg.room !== room) return;
        if (blocked.has(ev.msg.who)) return;      /* a blocked hand is not heard */
        if ((mutedUntil.get(ev.msg.who) ?? 0) > ev.msg.at) return; /* a muted hand waits */
        chatLog.set(ev.msg.id, ev.msg);
        h.onChat?.(ev.msg);
        return;
      case "chat-delete":
        if (ev.room !== room) return;
        chatLog.delete(ev.id);
        h.onChat?.({ id: ev.id, room, who: "", name: "", text: "", at: 0, deleted: true }, { id: ev.id });
        return;
      case "reaction":
        if (ev.r.room !== room) return;
        h.onReaction?.(ev.r);
        return;
      case "caption":
        if (ev.c.room !== room) return;
        h.onCaption?.(ev.c);
        return;
      case "qa":
        if (ev.q.room !== room) return;
        qaLog.set(ev.q.id, ev.q);
        emitQA();
        return;
      case "qa-vote":
        if (ev.room !== room || ev.voter === id) return;
        {
          const q = qaLog.get(ev.id);
          if (q && !q.votes.includes(ev.voter)) { q.votes.push(ev.voter); emitQA(); }
        }
        return;
      case "qa-answer":
        if (ev.room !== room) return;
        {
          const q = qaLog.get(ev.id);
          if (q) { q.answer = ev.answer; q.answeredBy = ev.by; emitQA(); }
        }
        return;
      case "hand":
        if (ev.h.room !== room) return;
        handLog.set(ev.h.id, ev.h);
        emitHands();
        return;
      case "hand-state":
        if (ev.room !== room) return;
        {
          const hand = handLog.get(ev.id);
          if (hand) { hand.state = ev.state; emitHands(); }
        }
        return;
      case "poll-vote":
        if (ev.room !== room || ev.voter === id) return;
        {
          const set = pollVotes.get(ev.idx) ?? new Set<string>();
          set.add(ev.voter);
          pollVotes.set(ev.idx, set);
          h.onPollVote?.(ev.idx);
        }
        return;
      case "ping":
        if (ev.from !== id) post({ t: "pong", to: ev.from, at: ev.at } satisfies BusEvent);
        return;
      case "pong":
        if (ev.to === id) h.onRTT?.(Date.now() - ev.at);
        return;
      /* ---- the stream's signaling — routed to the WebRTC layer ---- */
      case "sig-hello":
        if (ev.room !== room || ev.from === id) return;
        h.onSignal?.({ t: "sig-hello", room, from: ev.from });
        return;
      case "sig-offer":
        if (ev.room !== room || ev.to !== id) return;
        void (async () => {
          if (!(await gate("sig-offer", ev.env, { room, to: id, from: ev.from, sdp: ev.sdp }, ev.from))) return;
          h.onSignal?.({ t: "sig-offer", room, to: id, from: ev.from, sdp: ev.sdp });
        })();
        return;
      case "sig-answer":
        if (ev.room !== room || ev.to !== id) return;
        void (async () => {
          if (!(await gate("sig-answer", ev.env, { room, to: id, from: ev.from, sdp: ev.sdp }, ev.from))) return;
          h.onSignal?.({ t: "sig-answer", room, to: id, from: ev.from, sdp: ev.sdp });
        })();
        return;
      case "sig-ice":
        if (ev.room !== room || ev.to !== id) return;
        void (async () => {
          if (!(await gate("sig-ice", ev.env, { room, to: id, from: ev.from, cand: ev.cand }, ev.from))) return;
          h.onSignal?.({ t: "sig-ice", room, to: id, from: ev.from, cand: ev.cand });
        })();
        return;
      /* ---- moderation — the host's authority, verified twice: the
         ledger's signature first, the hostId second ---------------- */
      case "mod-mute":
        if (ev.room !== room || !isAuthority(ev.by)) return;
        void (async () => {
          if (!(await gate("mod-mute", ev.env, { room, target: ev.target, until: ev.until, by: ev.by }, ev.by))) return;
          mutedUntil.set(ev.target, ev.until);
          h.onMute?.({ target: ev.target, until: ev.until });
        })();
        return;
      case "mod-block":
        if (ev.room !== room || !isAuthority(ev.by)) return;
        void (async () => {
          if (!(await gate("mod-block", ev.env, { room, target: ev.target, by: ev.by }, ev.by))) return;
          blocked.add(ev.target);
          peers.delete(ev.target);
          emitPresence();
          h.onBlock?.(ev.target);
        })();
        return;
      case "mod-unblock":
        if (ev.room !== room || !isAuthority(ev.by)) return;
        void (async () => {
          if (!(await gate("mod-unblock", ev.env, { room, target: ev.target, by: ev.by }, ev.by))) return;
          blocked.delete(ev.target);
        })();
        return;
      case "report":
        if (ev.report.room !== room) return;
        h.onReport?.(ev.report);
        return;
    }
  };

  ch.onmessage = (e: MessageEvent) => dispatch(e.data as BusWire);

  /* the cloud leg — real cross-device transport on the project's
     own realtime broadcast (anon-key public channel, verified
     live). Best effort: without it the room still works on the
     same device, honestly. */
  type CloudLeg = { send: (w: BusWire) => Promise<void>; close: () => void } | null;
  let cloud: CloudLeg = null;
  (async () => {
    try {
      const { isCloudConfigured, supabase } = await import("@/lib/supabase");
      if (!isCloudConfigured()) return;
      const db = await supabase();
      if (!db) return;
      const topic = `ibal-live-room:${room}`;
      const rch = db.channel(topic, { config: { broadcast: { self: false } } });
      let joined = false;
      await new Promise<void>((resolve) => {
        const t = setTimeout(resolve, 4000);
        rch
          .on("broadcast", { event: "ev" }, ({ payload }: { payload: BusWire }) => {
            /* another device's word — the same law as a local one;
               relayed to this device's own tabs too (same event id,
               so a tab that also holds the cloud leg counts it once) */
            dispatch(payload);
            try { ch.postMessage(payload); } catch { /* channel closed */ }
          })
          .subscribe((status: string) => {
            if (status === "SUBSCRIBED") { joined = true; clearTimeout(t); resolve(); }
            else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") { clearTimeout(t); resolve(); }
          });
      });
      cloud = {
        send: async (w) => {
          if (!joined) return;
          try { await rch.send({ type: "broadcast", event: "ev", payload: w }); } catch { /* the leg rests; the local leg carries it */ }
        },
        close: () => { try { db.removeChannel(rch); } catch { /* already gone */ } },
      };
    } catch { /* no cloud leg — same-device transport only */ }
  })();

  /* ---- the host's ledger heartbeat — keeps the room officially
     alive and the seq fresh. When the ledger's sequence rises past
     the cached envelope (a sweep ended and re-opened the room, or
     another leg of this host patched it), the current state is
     re-signed with the fresh authority and re-announced — a viewer
     whose floor rose never waits on a stale signature. --------------- */
  let lastStateEnv: Envelope | null = null;
  const signPayload = async (payload: unknown): Promise<Envelope | null> => {
    if (!authority) return null;
    try {
      const sig = await authority.auth.sign(canonicalEnvelope(authority.seq, authority.hostUid, payload));
      return { seq: authority.seq, host: authority.hostUid, sig };
    } catch {
      return null;
    }
  };
  let ledgerBeat: ReturnType<typeof setInterval> | null = null;
  let beatInFlight: Promise<number | null> | null = null;
  const startLedgerBeat = () => {
    if (ledgerBeat || !authority) return;
    ledgerBeat = setInterval(() => {
      if (beatInFlight) return; /* never stack beats — one honest beat at a time */
      const p = beatRoom(room).finally(() => { if (beatInFlight === p) beatInFlight = null; });
      beatInFlight = p;
      void p.then((seq) => {
        if (seq === null || !authority) return;
        if (seq > authority.seq) {
          authority.seq = seq;
          void (async () => {
            if (!state) return;
            state = { ...state, seq };
            lastStateEnv = await signPayload(state);
            post({ t: "state", state, env: lastStateEnv ?? undefined });
          })();
        }
      });
    }, 5000);
  };
  if (me.isHost && authority) startLedgerBeat();

  const post = (ev: BusEvent) => {
    const w: BusWire = { ...ev, _eid: `${id}:${++eidSeq}` };
    try { ch.postMessage(w); } catch { /* channel closed */ }
    cloud?.send(w);
  };

  /* presence heartbeat — the honest count of real hands */
  heart = setInterval(() => {
    if (document.hidden) return;
    post({ t: "presence", id, name: me.name, role: me.isHost ? "host" : "audience", at: Date.now(), cc: me.cc ?? null, av: me.avatar ?? null } satisfies BusEvent);
    emitPresence();
  }, HEARTBEAT_MS);
  post({ t: "presence", id, name: me.name, role: me.isHost ? "host" : "audience", at: Date.now(), cc: me.cc ?? null, av: me.avatar ?? null } satisfies BusEvent);

  /* the room's state is re-announced on the host's own heartbeat — and
     ONLY the room's own host's (ARCH-1: no other hand — not even one
     that holds the host capability — may keep a dead-host room alive).
     A late hand receives the open state within one beat from the host,
     or the ledger's own sweep ends it. */
  const announce = setInterval(() => {
    if (!state || state.hostId !== id) return;
    /* the room's truth rides every heartbeat — open AND ended: a late
       or briefly-deaf hand converges on the truth within one beat,
       never on a lucky one-shot delivery. BUT A CLOSE IS NOT A ZOMBIE:
       an ended room rides only for the hands that were there (a
       bounded window of several beats) — after that it rests, so a
       hand arriving later meets the hall's honest quiet instead of a
       closed room that ended before they came. */
    if (state.status === "ended" && Date.now() - (state.endedAt ?? 0) > 20000) return;
    post({ t: "state", state, env: lastStateEnv ?? undefined } satisfies BusEvent);
  }, HEARTBEAT_MS);
  (ch as unknown as { stopAnnounce?: () => void }).stopAnnounce = () => clearInterval(announce);

  if (openState) {
    state = { ...openState, hostId: me.isHost ? id : "", hostUserId: me.authUid ?? undefined, room, startedAt: Date.now(), status: "open" };
    if (authority) {
      /* the opening state is signed before it travels — viewers verify
         it against the ledger row this authority was minted from */
      void (async () => {
        lastStateEnv = await signPayload(state);
        post({ t: "state", state, env: lastStateEnv ?? undefined } satisfies BusEvent);
        h.onState?.(state);
      })();
    } else {
      post({ t: "state", state } satisfies BusEvent);
      h.onState?.(state);
    }
  }

  const handle: LiveHandle = {
    id,
    send: (text) => {
      if ((mutedUntil.get(id) ?? 0) > Date.now()) return false; /* the host rested this voice — the room does not carry it */
      const msg: BusChat = { id: uid(), room, who: id, name: me.name, text, at: Date.now(), byHost: me.isHost || undefined, avatar: me.avatar ?? null, initials: me.initials, cc: me.cc ?? null };
      chatLog.set(msg.id, msg);
      post({ t: "chat", msg } satisfies BusEvent);
      return true;
    },
    react: (key) => post({ t: "reaction", r: { id: uid(), room, key } } satisfies BusEvent),
    caption: (text, lang, ar) => {
      const c: BusCaption = { id: uid(), room, name: me.name, text, lang, ar, at: Date.now() };
      post({ t: "caption", c } satisfies BusEvent);
      h.onCaption?.(c);
    },
    ask: (text) => {
      const q: BusQA = { id: uid(), room, name: me.name, text, votes: [id] };
      qaLog.set(q.id, q);
      post({ t: "qa", q } satisfies BusEvent);
      emitQA();
    },
    voteQA: (qid) => {
      const q = qaLog.get(qid);
      if (q && !q.votes.includes(id)) q.votes.push(id);
      post({ t: "qa-vote", room, id: qid, voter: id } satisfies BusEvent);
      emitQA();
    },
    answerQA: (qid, answer) => {
      const q = qaLog.get(qid);
      if (q) { q.answer = answer; q.answeredBy = me.name; }
      post({ t: "qa-answer", room, id: qid, answer, by: me.name } satisfies BusEvent);
      emitQA();
    },
    raiseHand: (note) => {
      const hand: BusHand = { id: uid(), room, name: me.name, note, state: "raised", who: id };
      handLog.set(hand.id, hand);
      post({ t: "hand", h: hand } satisfies BusEvent);
      emitHands();
    },
    setHandState: (hid, hstate) => {
      const hand = handLog.get(hid);
      if (hand) hand.state = hstate;
      post({ t: "hand-state", room, id: hid, state: hstate } satisfies BusEvent);
      emitHands();
    },
    votePoll: (idx) => post({ t: "poll-vote", room, idx, voter: id } satisfies BusEvent),
    deleteChat: (cid) => {
      chatLog.delete(cid);
      post({ t: "chat-delete", room, id: cid } satisfies BusEvent);
    },
    /* signaling carries the room the handle lives in AND the sender's own
       bus id — the wire form always names its room and its hand, so the
       offer/answer routing is truthful on both legs. The HOST's signaling
       is signed: a viewer only accepts an offer that carries the
       ledger's own signature (P0-1, S-11). */
    signal: (ev) => {
      const wire = { ...ev, room, from: id } as SignalEvent as BusEvent;
      if (!authority) { post(wire); return; }
      void (async () => {
        const payload = ev.t === "sig-offer" || ev.t === "sig-answer"
          ? { room, to: ev.to, from: id, sdp: ev.sdp }
          : ev.t === "sig-ice"
            ? { room, to: ev.to, from: id, cand: ev.cand }
            : null;
        const env = payload ? await signPayload(payload) : null;
        if (payload && !env) return; /* never send an unsigned host signal */
        post({ ...wire, env: env ?? undefined } as BusEvent);
      })();
    },
    mute: (target, minutes) => {
      const until = Date.now() + minutes * 60000;
      mutedUntil.set(target, until);
      h.onMute?.({ target, until });
      if (!authority) { post({ t: "mod-mute", room, target, until, by: id } satisfies BusEvent); return; }
      void (async () => {
        await modRoom(room, "mute", target, minutes); /* the ledger first */
        const payload = { room, target, until, by: id };
        const env = await signPayload(payload);
        if (!env) return;
        post({ t: "mod-mute", ...payload, env } satisfies BusEvent);
      })();
    },
    block: (target) => {
      blocked.add(target);
      peers.delete(target);
      emitPresence();
      h.onBlock?.(target);
      if (!authority) { post({ t: "mod-block", room, target, by: id } satisfies BusEvent); return; }
      void (async () => {
        await modRoom(room, "block", target);
        const payload = { room, target, by: id };
        const env = await signPayload(payload);
        if (!env) return;
        post({ t: "mod-block", ...payload, env } satisfies BusEvent);
      })();
    },
    unblock: (target) => {
      blocked.delete(target);
      if (!authority) { post({ t: "mod-unblock", room, target, by: id } satisfies BusEvent); return; }
      void (async () => {
        await modRoom(room, "unblock", target);
        const payload = { room, target, by: id };
        const env = await signPayload(payload);
        if (!env) return;
        post({ t: "mod-unblock", ...payload, env } satisfies BusEvent);
      })();
    },
    report: (kind, text) => {
      const report: BusReport = { room, from: id, name: me.name, kind, text, at: Date.now() };
      post({ t: "report", report } satisfies BusEvent);
    },
    open: (init) => {
      state = { ...init, hostId: me.isHost ? id : "", hostUserId: me.authUid ?? undefined, seq: authority ? authority.seq : undefined, room, startedAt: Date.now(), status: "open" };
      if (!authority) {
        post({ t: "state", state } satisfies BusEvent);
        h.onState?.(state);
        return;
      }
      /* GO LIVE's real order: the ledger already opened this room (the
         screen called openRoomOnLedger before joining); the first state
         is signed with that same sequence and only then travels */
      void (async () => {
        lastStateEnv = await signPayload(state);
        post({ t: "state", state, env: lastStateEnv ?? undefined } satisfies BusEvent);
        h.onState?.(state);
      })();
    },
    patchState: (patch) => {
      if (!state) return;
      state = { ...state, ...patch };
      h.onState?.(state);
      if (!authority) { post({ t: "state", state } satisfies BusEvent); return; }
      /* a mutation mints a fresh server sequence, then travels signed */
      void (async () => {
        const seq = await patchRoomSeq(room);
        if (seq !== null && seq > authority.seq) authority.seq = seq;
        state = state ? { ...state, seq: authority.seq } : state;
        lastStateEnv = await signPayload(state);
        post({ t: "state", state, env: lastStateEnv ?? undefined } satisfies BusEvent);
      })();
    },
    end: () => {
      if (!state) return;
      state = { ...state, status: "ended", endedAt: Date.now() };
      h.onState?.(state);
      /* the clock stops FIRST — a beat racing the tombstone lands after
         the room ended and answers 4xx into every console (found by the
         zero-tolerance stream probe against the migrated cloud) */
      if (ledgerBeat) { clearInterval(ledgerBeat); ledgerBeat = null; }
      if (!authority) { post({ t: "state", state } satisfies BusEvent); return; }
      void (async () => {
        /* an in-flight beat started before this end; its response came
           back before this line, so the server processed it first —
           awaiting it guarantees no beat lands after the tombstone */
        if (beatInFlight) await beatInFlight.catch(() => null);
        const seq = await endRoomOnLedger(room);
        if (seq !== null && seq > authority.seq) authority.seq = seq;
        state = state ? { ...state, seq: authority.seq } : state;
        lastStateEnv = await signPayload(state);
        post({ t: "state", state, env: lastStateEnv ?? undefined } satisfies BusEvent);
      })();
    },
    armHost: (auth, authUid, startSeq) => {
      /* only the hand the room already trusts as host may arm it */
      if (!me.isHost || !state || state.hostId !== id) return;
      authority = { auth, hostUid: authUid, seq: startSeq };
      startLedgerBeat();
      /* the room's current truth is re-signed with the fresh authority
         and re-announced — the unsigned opening window closes here */
      void (async () => {
        state = { ...state!, seq: startSeq, hostUserId: authUid };
        lastStateEnv = await signPayload(state);
        post({ t: "state", state, env: lastStateEnv ?? undefined } satisfies BusEvent);
        h.onState?.(state);
      })();
    },
    ping: () => post({ t: "ping", from: id, at: Date.now() } satisfies BusEvent),
    leave: () => {
      if (heart) clearInterval(heart);
      clearInterval(staleWatch);
      if (ledgerBeat) clearInterval(ledgerBeat);
      (ch as unknown as { stopAnnounce?: () => void }).stopAnnounce?.();
      post({ t: "presence-bye", id } satisfies BusEvent);
      cloud?.close();
      ch.close();
    },
    updateMe: (patch: { name?: string; cc?: string | null; avatar?: string | null; initials?: string }) => {
      if (patch.name !== undefined) me.name = patch.name;
      if (patch.cc !== undefined) me.cc = patch.cc;
      if (patch.avatar !== undefined) me.avatar = patch.avatar;
      if (patch.initials !== undefined) me.initials = patch.initials;
      post({ t: "presence", id, name: me.name, role: me.isHost ? "host" : "audience", at: Date.now(), cc: me.cc ?? null, av: me.avatar ?? null } satisfies BusEvent);
    },
  };
  return handle;
}

/* ---- recording — a real capture leg for the host --------------
   getUserMedia carries the host's camera and voice into a
   MediaRecorder; the blob lands in the vault under a stable
   key the replay and reels can find. The recorder can rest
   (pause) and resume without closing the session, and on stop
   a real thumbnail frame is drawn from the last live frame.
   Failures are honest. */

export type RecSession = {
  stop: () => Promise<{ key: string; dur: number; size: number; thumbKey?: string } | null>;
  cancel: () => void;
  pause: () => boolean;
  resume: () => boolean;
  paused: () => boolean;
};

export async function startRecording(name: string, existing?: MediaStream): Promise<RecSession | null> {
  try {
    /* a stream already live (the broadcast rig) is recorded as-is —
       never a second getUserMedia, which mobile browsers refuse or
       which kills the camera the room is already holding */
    const stream = existing ?? await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 }, audio: true });
    const ownsStream = !existing; /* the rig's tracks belong to the rig */
    const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus") ? "video/webm;codecs=vp9,opus" : "video/webm";
    const rec = new MediaRecorder(stream, { mimeType: mime });
    const chunks: BlobPart[] = [];
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    rec.start(1000);
    const startedAt = Date.now();
    /* the thumbnail's source — the live video leg, held until stop */
    const videoTrack = stream.getVideoTracks()[0] as MediaStreamTrack | undefined;
    let pausedNow = false;
    const { vaultPut, vaultKey } = await import("@/lib/vault");

    /* one honest frame — drawn from the track's own still, never invented */
    const makeThumb = async (): Promise<string | undefined> => {
      try {
        if (!videoTrack) return undefined;
        /* ImageCapture when the engine ships it; the video decode otherwise.
           (Some TS DOM libs type ImageCapture without grabFrame — the
           capability is runtime-checked, the cast is the seam.) */
        const IC = typeof ImageCapture !== "undefined"
          ? (ImageCapture as unknown as new (t: MediaStreamTrack) => { grabFrame: () => Promise<{ width: number; height: number } & CanvasImageSource> | null })
          : undefined;
        let img: ({ width: number; height: number } & CanvasImageSource) | null = null;
        if (IC) {
          try { img = await new IC(videoTrack).grabFrame(); } catch { img = null; }
        }
        let w: number, h: number, source: CanvasImageSource;
        if (img) {
          w = img.width; h = img.height; source = img;
        } else {
          /* ImageCapture unavailable — decode the recorded blob itself */
          const blob = new Blob(chunks, { type: "video/webm" });
          if (!blob.size) return undefined;
          const url = URL.createObjectURL(blob);
          try {
            const v = document.createElement("video");
            v.muted = true; v.src = url;
            await new Promise<void>((res, rej) => { v.onloadeddata = () => res(); v.onerror = () => rej(new Error("decode")); v.load(); });
            w = v.videoWidth; h = v.videoHeight; source = v;
          } finally {
            setTimeout(() => URL.revokeObjectURL(url), 4000);
          }
        }
        if (!w || !h) return undefined;
        const canvas = document.createElement("canvas");
        canvas.width = 640;
        canvas.height = Math.max(1, Math.round((h / w) * 640));
        const ctx = canvas.getContext("2d");
        if (!ctx) return undefined;
        ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
        const thumb = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.72));
        if (!thumb || !thumb.size) return undefined;
        const key = vaultKey("thumb");
        const ok = await vaultPut(key, thumb, { name: "replay-thumb.jpg", mime: "image/jpeg" });
        return ok ? key : undefined;
      } catch {
        return undefined; // a missing thumbnail never blocks the recording
      }
    };

    return {
      stop: () => new Promise((resolve) => {
        rec.onstop = async () => {
          if (ownsStream) stream.getTracks().forEach((t) => t.stop());
          const blob = new Blob(chunks, { type: "video/webm" });
          if (!blob.size) return resolve(null);
          const key = vaultKey("rec");
          await vaultPut(key, blob, { name, mime: "video/webm" });
          const thumbKey = await makeThumb();
          resolve({ key, dur: Math.max(1, Math.round((Date.now() - startedAt) / 1000)), size: blob.size, thumbKey });
        };
        rec.stop();
      }),
      cancel: () => {
        if (ownsStream) stream.getTracks().forEach((t) => t.stop());
        try { rec.stop(); } catch { /* not running */ }
      },
      pause: () => {
        try { if (rec.state === "recording") { rec.pause(); pausedNow = true; return true; } return false; }
        catch { return false; }
      },
      resume: () => {
        try { if (rec.state === "paused") { rec.resume(); pausedNow = false; return true; } return false; }
        catch { return false; }
      },
      paused: () => pausedNow,
    };
  } catch {
    return null; // the camera or microphone stayed closed — the caller says so
  }
}

/* the recording index — which room left which recording behind.
   The metadata carries the stream's own id, so a replay can name
   the evening it was kept from. */
const REC_INDEX = "ibal.recordings.v1";

export type RecMeta = { key: string; dur: number; title: string; at: number; streamId?: string };

export function rememberRecording(room: string, key: string, meta: Omit<RecMeta, "key">) {
  try {
    const raw = localStorage.getItem(REC_INDEX);
    const list = raw ? (JSON.parse(raw) as Record<string, RecMeta>) : {};
    list[room] = { key, ...meta };
    localStorage.setItem(REC_INDEX, JSON.stringify(list));
  } catch { /* private mode */ }
}

export function findRecording(room: string): RecMeta | null {
  try {
    const raw = localStorage.getItem(REC_INDEX);
    const list = raw ? (JSON.parse(raw) as Record<string, RecMeta>) : {};
    return list[room] ?? null;
  } catch { return null; }
}
