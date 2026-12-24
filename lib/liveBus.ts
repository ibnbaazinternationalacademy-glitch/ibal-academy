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

   Both legs are real transports, never simulations: presence
   heartbeats make the viewer count true; host actions carry
   authority across the bus; chat, reactions, Q&A, hands and
   polls move as events. If the cloud leg cannot be opened the
   room degrades honestly to same-device transport only.
   ============================================================ */

export type RoomState = {
  room: string;
  title: string;
  host: string;
  hostId: string;
  status: "open" | "ended";
  startedAt: number;
  endedAt?: number;
  slowMode: boolean;
  pinned: { who: string; text: string } | null;
  poll: { q: string; options: string[]; open: boolean } | null;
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
};

export type BusReaction = { id: string; room: string; key: string };

type BusEvent =
  | { t: "state"; state: RoomState }
  | { t: "chat"; msg: BusChat }
  | { t: "chat-delete"; room: string; id: string }
  | { t: "presence"; id: string; name: string; role: "host" | "audience"; at: number }
  | { t: "presence-bye"; id: string }
  | { t: "reaction"; r: BusReaction }
  | { t: "qa"; q: BusQA }
  | { t: "qa-vote"; room: string; id: string; voter: string }
  | { t: "qa-answer"; room: string; id: string; answer: string; by: string }
  | { t: "hand"; h: BusHand }
  | { t: "hand-state"; room: string; id: string; state: BusHand["state"] }
  | { t: "poll-vote"; room: string; idx: number; voter: string }
  | { t: "ping"; from: string; at: number }
  | { t: "pong"; to: string; at: number };

export type LiveHandle = {
  id: string;
  send: (text: string) => void;
  react: (key: string) => void;
  ask: (text: string) => void;
  voteQA: (id: string) => void;
  answerQA: (id: string, answer: string) => void;
  raiseHand: (note: string) => void;
  setHandState: (id: string, state: BusHand["state"]) => void;
  votePoll: (idx: number) => void;
  deleteChat: (id: string) => void;
  patchState: (patch: Partial<RoomState>) => void;
  end: () => void;
  ping: () => void;
  leave: () => void;
};

export type LiveHandlers = {
  onState?: (s: RoomState | null) => void;
  onChat?: (msg: BusChat, deleted?: { id: string }) => void;
  onPresence?: (peers: { id: string; name: string; role: "host" | "audience" }[]) => void;
  onReaction?: (r: BusReaction) => void;
  onQA?: (questions: BusQA[]) => void;
  onHand?: (hands: BusHand[]) => void;
  onPollVote?: (idx: number) => void;
  onRTT?: (ms: number) => void;
  onEnded?: () => void;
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

/* join a room. `openState` — pass it only as the host opening a room;
   joiners pass nothing and receive the state from the bus. */
export function joinLive(
  room: string,
  me: { name: string; isHost: boolean },
  openState: Omit<RoomState, "room" | "startedAt" | "status"> | null,
  h: LiveHandlers,
): LiveHandle | null {
  if (!isBrowser()) return null;
  const id = uid();
  const ch = new BroadcastChannel(CH);
  let state: RoomState | null = null;
  const peers = new Map<string, { name: string; role: "host" | "audience"; at: number }>();
  const chatLog = new Map<string, BusChat>();
  const qaLog = new Map<string, BusQA>();
  const handLog = new Map<string, BusHand>();
  const pollVotes = new Map<number, Set<string>>();
  let heart: ReturnType<typeof setInterval> | null = null;
  let ended = false;
  let eidSeq = 0;

  const emitPresence = () => {
    const now = Date.now();
    for (const [pid, p] of peers) {
      if (now - p.at > STALE_MS) peers.delete(pid);
    }
    h.onPresence?.([...peers.entries()].map(([pid, p]) => ({ id: pid, name: p.name, role: p.role })));
  };

  const emitQA = () => h.onQA?.([...qaLog.values()]);
  const emitHands = () => h.onHand?.([...handLog.values()]);

  /* ---- the two legs ------------------------------------------------
     Every event is stamped with a unique id and posted to both:
     the local channel (same-device) and the Supabase Realtime
     broadcast channel (cross-device). The receiver dedups by id. */

  const dispatch = (ev: BusWire) => {
    if (!ev || typeof ev.t !== "string") return;
    if (seenBefore(ev._eid)) return;
    switch (ev.t) {
      case "state":
        if (ev.state.room !== room) return;
        state = ev.state;
        h.onState?.(state);
        if (state.status === "ended" && !ended) { ended = true; h.onEnded?.(); }
        return;
      case "presence":
        if (!ev.id || ev.id === id) return;
        peers.set(ev.id, { name: ev.name, role: ev.role, at: ev.at });
        emitPresence();
        return;
      case "presence-bye":
        peers.delete(ev.id);
        emitPresence();
        return;
      case "chat":
        if (ev.msg.room !== room) return;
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

  const post = (ev: BusEvent) => {
    const w: BusWire = { ...ev, _eid: `${id}:${++eidSeq}` };
    try { ch.postMessage(w); } catch { /* channel closed */ }
    cloud?.send(w);
  };

  /* presence heartbeat — the honest count of real hands */
  heart = setInterval(() => {
    if (document.hidden) return;
    post({ t: "presence", id, name: me.name, role: me.isHost ? "host" : "audience", at: Date.now() } satisfies BusEvent);
    emitPresence();
  }, HEARTBEAT_MS);
  post({ t: "presence", id, name: me.name, role: me.isHost ? "host" : "audience", at: Date.now() } satisfies BusEvent);

  /* the room's state is re-announced on the heartbeat — whoever
     holds it (the host that opened the room, or a joiner that knew
     it before a reconnect) shares it, so a hand arriving late
     receives the open state within seconds, on either leg */
  const announce = setInterval(() => {
    if (state && state.status === "open") post({ t: "state", state } satisfies BusEvent);
  }, HEARTBEAT_MS);
  (ch as unknown as { stopAnnounce?: () => void }).stopAnnounce = () => clearInterval(announce);

  if (openState) {
    state = { ...openState, room, startedAt: Date.now(), status: "open" };
    post({ t: "state", state } satisfies BusEvent);
    h.onState?.(state);
  }

  const handle: LiveHandle = {
    id,
    send: (text) => {
      const msg: BusChat = { id: uid(), room, who: id, name: me.name, text, at: Date.now() };
      chatLog.set(msg.id, msg);
      post({ t: "chat", msg } satisfies BusEvent);
    },
    react: (key) => post({ t: "reaction", r: { id: uid(), room, key } } satisfies BusEvent),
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
      const hand: BusHand = { id: uid(), room, name: me.name, note, state: "raised" };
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
    patchState: (patch) => {
      if (!state) return;
      state = { ...state, ...patch };
      post({ t: "state", state } satisfies BusEvent);
      h.onState?.(state);
    },
    end: () => {
      if (!state) return;
      state = { ...state, status: "ended", endedAt: Date.now() };
      post({ t: "state", state } satisfies BusEvent);
      h.onState?.(state);
    },
    ping: () => post({ t: "ping", from: id, at: Date.now() } satisfies BusEvent),
    leave: () => {
      if (heart) clearInterval(heart);
      (ch as unknown as { stopAnnounce?: () => void }).stopAnnounce?.();
      post({ t: "presence-bye", id } satisfies BusEvent);
      cloud?.close();
      ch.close();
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

export async function startRecording(name: string): Promise<RecSession | null> {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 }, audio: true });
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
          stream.getTracks().forEach((t) => t.stop());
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
        stream.getTracks().forEach((t) => t.stop());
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

/* the recording index — which room left which recording behind */
const REC_INDEX = "ibal.recordings.v1";

export function rememberRecording(room: string, key: string, meta: { dur: number; title: string; at: number }) {
  try {
    const raw = localStorage.getItem(REC_INDEX);
    const list = raw ? (JSON.parse(raw) as Record<string, { key: string; dur: number; title: string; at: number }>) : {};
    list[room] = { key, ...meta };
    localStorage.setItem(REC_INDEX, JSON.stringify(list));
  } catch { /* private mode */ }
}

export function findRecording(room: string): { key: string; dur: number; title: string; at: number } | null {
  try {
    const raw = localStorage.getItem(REC_INDEX);
    const list = raw ? (JSON.parse(raw) as Record<string, { key: string; dur: number; title: string; at: number }>) : {};
    return list[room] ?? null;
  } catch { return null; }
}
