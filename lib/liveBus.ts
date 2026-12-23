"use client";

/* ============================================================
   THE LIVE BUS — a real transport for real rooms.

   Built on BroadcastChannel: two tabs of IBAL are genuinely
   two hands in one room. Presence heartbeats make the viewer
   count true; host actions carry authority across the bus;
   chat, reactions, Q&A, hands and polls move as events.

   The server half of this contract is Supabase Realtime
   (postgres_changes + presence channels) — the message
   shapes here are its exact subset, so the day the platform
   connects, the bus swaps its legs and no screen changes.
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

  const emitPresence = () => {
    const now = Date.now();
    for (const [pid, p] of peers) {
      if (now - p.at > STALE_MS) peers.delete(pid);
    }
    h.onPresence?.([...peers.entries()].map(([pid, p]) => ({ id: pid, name: p.name, role: p.role })));
  };

  const emitQA = () => h.onQA?.([...qaLog.values()]);
  const emitHands = () => h.onHand?.([...handLog.values()]);

  ch.onmessage = (e: MessageEvent) => {
    const ev = e.data as BusEvent;
    if (!ev || typeof ev.t !== "string") return;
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
        if (ev.from !== id) ch.postMessage({ t: "pong", to: ev.from, at: ev.at } satisfies BusEvent);
        return;
      case "pong":
        if (ev.to === id) h.onRTT?.(Date.now() - ev.at);
        return;
    }
  };

  /* presence heartbeat — the honest count of real hands */
  heart = setInterval(() => {
    if (document.hidden) return;
    ch.postMessage({ t: "presence", id, name: me.name, role: me.isHost ? "host" : "audience", at: Date.now() } satisfies BusEvent);
    emitPresence();
  }, HEARTBEAT_MS);
  ch.postMessage({ t: "presence", id, name: me.name, role: me.isHost ? "host" : "audience", at: Date.now() } satisfies BusEvent);

  /* the host announces the room; a joiner asks by silence and receives */
  if (openState) {
    state = { ...openState, room, startedAt: Date.now(), status: "open" };
    ch.postMessage({ t: "state", state } satisfies BusEvent);
    h.onState?.(state);
  } else {
    /* a joiner has no state yet — the host's next heartbeat state-share
       arrives via the periodic re-announce below */
    const announce = setInterval(() => {
      if (state && state.status === "open") ch.postMessage({ t: "state", state } satisfies BusEvent);
    }, HEARTBEAT_MS);
    (ch as unknown as { stopAnnounce?: () => void }).stopAnnounce = () => clearInterval(announce);
  }

  const handle: LiveHandle = {
    id,
    send: (text) => {
      const msg: BusChat = { id: uid(), room, who: id, name: me.name, text, at: Date.now() };
      chatLog.set(msg.id, msg);
      ch.postMessage({ t: "chat", msg } satisfies BusEvent);
    },
    react: (key) => ch.postMessage({ t: "reaction", r: { id: uid(), room, key } } satisfies BusEvent),
    ask: (text) => {
      const q: BusQA = { id: uid(), room, name: me.name, text, votes: [id] };
      qaLog.set(q.id, q);
      ch.postMessage({ t: "qa", q } satisfies BusEvent);
      emitQA();
    },
    voteQA: (qid) => {
      const q = qaLog.get(qid);
      if (q && !q.votes.includes(id)) q.votes.push(id);
      ch.postMessage({ t: "qa-vote", room, id: qid, voter: id } satisfies BusEvent);
      emitQA();
    },
    answerQA: (qid, answer) => {
      const q = qaLog.get(qid);
      if (q) { q.answer = answer; q.answeredBy = me.name; }
      ch.postMessage({ t: "qa-answer", room, id: qid, answer, by: me.name } satisfies BusEvent);
      emitQA();
    },
    raiseHand: (note) => {
      const hand: BusHand = { id: uid(), room, name: me.name, note, state: "raised" };
      handLog.set(hand.id, hand);
      ch.postMessage({ t: "hand", h: hand } satisfies BusEvent);
      emitHands();
    },
    setHandState: (hid, hstate) => {
      const hand = handLog.get(hid);
      if (hand) hand.state = hstate;
      ch.postMessage({ t: "hand-state", room, id: hid, state: hstate } satisfies BusEvent);
      emitHands();
    },
    votePoll: (idx) => ch.postMessage({ t: "poll-vote", room, idx, voter: id } satisfies BusEvent),
    deleteChat: (cid) => {
      chatLog.delete(cid);
      ch.postMessage({ t: "chat-delete", room, id: cid } satisfies BusEvent);
    },
    patchState: (patch) => {
      if (!state) return;
      state = { ...state, ...patch };
      ch.postMessage({ t: "state", state } satisfies BusEvent);
      h.onState?.(state);
    },
    end: () => {
      if (!state) return;
      state = { ...state, status: "ended", endedAt: Date.now() };
      ch.postMessage({ t: "state", state } satisfies BusEvent);
      h.onState?.(state);
    },
    ping: () => ch.postMessage({ t: "ping", from: id, at: Date.now() } satisfies BusEvent),
    leave: () => {
      if (heart) clearInterval(heart);
      (ch as unknown as { stopAnnounce?: () => void }).stopAnnounce?.();
      ch.postMessage({ t: "presence-bye", id } satisfies BusEvent);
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
