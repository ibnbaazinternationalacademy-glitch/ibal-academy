"use client";

/* ============================================================
   THE BROADCAST RIG — one camera, one microphone, owned once.

   THE CAMERA-DEATH BUG THIS MODULE KILLS:
   getUserMedia streams were previously owned by whoever asked
   last — a preview here, a recorder there, a component that
   unmounted and stopped every track on its way out. The next
   asker received a track already dead and the preview went
   black forever. The rig is the single owner: it holds the
   MediaStream at module scope (never inside React state,
   never inside a component that can unmount), releases it
   only on an explicit stop, and re-acquires cleanly on every
   start — start/stop/restart, page transitions, go-live and
   end-live, as many times as the host wishes.

   On top of the rig stands the WebRTC leg: the host's stream
   is published to every viewer over RTCPeerConnection, with
   signaling carried by the live bus. Public STUN carries the
   base reach; a TURN relay is merged at runtime when the
   platform's own flag (feature_flags row key='turn', JSON in
   note) provides one — a symmetric NAT (the phone networks'
   usual shape) then gets a real path instead of a held pair.
   Absent, unreadable or disabled flag → STUN only, honestly.
   ============================================================ */

import type { SignalEvent } from "@/lib/liveBus";

const ICE_SERVERS: RTCIceServer[] = [
  {
    urls: [
      "stun:stun.l.google.com:19302",
      "stun:stun1.l.google.com:19302",
      "stun:stun.cloudflare.com:3478",
    ],
  },
];

/* the list the next RTCPeerConnection will carry — STUN until a
   TURN relay merges in, never a promise the platform can't keep */
let iceServersNow: RTCIceServer[] = ICE_SERVERS;

export function iceServers(): RTCIceServer[] {
  return iceServersNow;
}

export function setIceServers(servers: RTCIceServer[]): void {
  iceServersNow = servers;
}

/* THE TURN DOOR — the platform's relay, fetched at runtime.

   A viewer on a phone network sits behind a symmetric NAT; STUN
   alone cannot open a pair there, and the seminar must reach
   every phone. The relay's coordinates are minted per visit by
   the platform's own door — GET /api/turn answers short-lived
   username/credential pairs (the coturn REST scheme) so no
   static secret is ever world-readable; guests merge the relay
   exactly as students do. The legacy feature_flags row (key=
   'turn') remains as a dev/local fallback: migration 0010
   deletes it in production, and when the row is gone the API
   leg is the only one that can answer.

   No answer, no urls, misshapen JSON → the call returns and
   STUN keeps carrying, stated, not hidden.

   Fire-and-forget: the first paint never waits on it, and a
   host that goes live minutes after the page loaded gives the
   fetch a wide margin. */
export async function loadTurnConfig(): Promise<void> {
  try {
    if (typeof window === "undefined") return;
    await mergeTurnFromApi();
    await mergeTurnFromLegacyRow();
  } catch {
    /* no relay tonight — STUN carries what it can, honestly */
  }
}

/* the platform's own mint: same-origin, cache-free, one ask */
async function mergeTurnFromApi(): Promise<void> {
  try {
    const res = await fetch("/api/turn", { cache: "no-store" });
    if (!res.ok) return; /* 503 = honestly unconfigured; anything else retries next room */
    const cfg = (await res.json()) as {
      urls?: string[] | string;
      username?: string;
      credential?: string;
    };
    const urls = Array.isArray(cfg.urls) ? cfg.urls : cfg.urls ? [cfg.urls] : [];
    if (!urls.length || !cfg.username || !cfg.credential) return;
    setIceServers([
      ...ICE_SERVERS,
      { urls, username: cfg.username, credential: cfg.credential },
    ]);
  } catch {
    /* the door is unreachable from this network — the row leg below may still answer */
  }
}

/* the dev/local fallback: the pre-0010 flag row */
async function mergeTurnFromLegacyRow(): Promise<void> {
  try {
    const { supabase } = await import("@/lib/supabase");
    const sb = await supabase();
    if (!sb) return;
    const { data, error } = await sb
      .from("feature_flags")
      .select("enabled, note")
      .eq("key", "turn")
      .maybeSingle();
    if (error || !data?.enabled || !data.note) return;
    const cfg = JSON.parse(data.note) as {
      urls?: string[] | string;
      username?: string;
      credential?: string;
    };
    const urls = Array.isArray(cfg.urls) ? cfg.urls : cfg.urls ? [cfg.urls] : [];
    if (!urls.length) return;
    setIceServers([
      ...ICE_SERVERS,
      {
        urls,
        ...(cfg.username ? { username: cfg.username } : {}),
        ...(cfg.credential ? { credential: cfg.credential } : {}),
      },
    ]);
  } catch {
    /* no relay tonight — STUN carries what it can, honestly */
  }
}

/* ---- the rig's state, told honestly --------------------------- */

export type RigStatus = "idle" | "starting" | "live" | "error";

export type RigState = {
  status: RigStatus;
  error: string | null;
  hasVideo: boolean;
  hasAudio: boolean;
  videoOn: boolean;          // camera track enabled
  micOn: boolean;            // mic track enabled
  facing: "user" | "environment";
  sharing: boolean;           // screen share replaces the camera's video
  label: string;             // the camera's own name, when the browser tells it
};

type RigListener = (s: RigState) => void;

let rigStream: MediaStream | null = null;
let screenStream: MediaStream | null = null;   // held only while sharing
let cameraTrack: MediaStreamTrack | null = null;
let micTrack: MediaStreamTrack | null = null;
let status: RigStatus = "idle";
let lastError: string | null = null;
let facing: "user" | "environment" = "user";
let videoOn = true;
let micOn = true;
let cameraLabel = "";
const listeners = new Set<RigListener>();
/* the ask currently in flight — a real camera takes seconds to warm
   up, and every asker in that window (door, room, remount) joins the
   same promise instead of racing the device with a second acquire */
let inflight: Promise<MediaStream | null> | null = null;
/* the publisher's replacer — when the camera track is swapped
   (switch / share), every sender must carry the new track */
let trackReplacer: ((kind: "video" | "audio", track: MediaStreamTrack | null) => void) | null = null;

function state(): RigState {
  return {
    status,
    error: lastError,
    hasVideo: !!cameraTrack,
    hasAudio: !!micTrack,
    videoOn,
    micOn,
    facing,
    sharing: !!screenStream,
    label: cameraLabel,
  };
}

function emit() {
  const s = state();
  listeners.forEach((l) => l(s));
}

export function subscribeRig(l: RigListener): () => void {
  listeners.add(l);
  l(state());
  return () => listeners.delete(l);
}

export function rigSnapshot(): RigState {
  return state();
}

export function rigStreamRef(): MediaStream | null {
  return rigStream;
}

function watchTrack(t: MediaStreamTrack, kind: "video" | "audio") {
  t.addEventListener("ended", () => {
    /* the device itself went away — the rig says so instead of
       pretending a dead preview is alive */
    if (kind === "video" && cameraTrack === t) cameraTrack = null;
    if (kind === "audio" && micTrack === t) micTrack = null;
    if (!cameraTrack && !micTrack) {
      rigStream = null;
      status = "idle";
      lastError = "the camera or microphone went away";
    }
    emit();
  });
}

/* ---- THE CLARITY PASS — the browser's own dials, turned openly ----
   Real, engine-level tunings, best-effort by law: an engine that
   refuses a dial is never blocked by it.
   - the camera's track announces itself as motion (the encoder
     spends its bits on movement, not detail) and is held to a
     steady 24fps — the steadiness itself is what keeps the
     decoder's buffers small and the lip-sync true;
   - the microphone's track announces itself as speech (mobile
     browsers then hold their noise suppression harder) and asks
     for 48kHz mono — the shape every engine encodes best;
   - a screen share announces itself as detail, the opposite dial.
   These hints ride the RTP stream to every viewer: they are the
   honest part of A/V sync and voice clarity that a client can
   actually own. */
function tuneTrack(t: MediaStreamTrack, kind: "video" | "audio", mode: "camera" | "screen" = "camera") {
  try {
    if (kind === "video") t.contentHint = mode === "screen" ? "detail" : "motion";
    else t.contentHint = "speech";
  } catch { /* engines without contentHint simply carry on */ }
  try {
    if (kind === "video") {
      if (mode === "camera") void t.applyConstraints({ frameRate: { ideal: 24, max: 30 } });
    } else {
      void t.applyConstraints({ sampleRate: { ideal: 48000 }, channelCount: { ideal: 1 } });
    }
  } catch { /* a dial refused is a dial skipped */ }
}

async function acquire(facingMode: "user" | "environment"): Promise<MediaStream> {
  const secure = typeof window !== "undefined" && (window.isSecureContext ?? true);
  if (!secure || !navigator.mediaDevices?.getUserMedia) {
    throw new Error("This page cannot reach a camera — it must be served over HTTPS");
  }
  const gum = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  /* the ask-ladder — real cameras say no in many ways, and the
     fullest ask is not always the one the device can serve: each
     failure of shape falls to a lighter one, never to silence */
  const asks: MediaStreamConstraints[] = [
    {
      video: {
        facingMode: facingMode,
        width: { ideal: 1280 },
        height: { ideal: 720 },
        frameRate: { ideal: 24, max: 30 },
      },
      /* the clarity rig — echo, hiss and wandering gain are handled
         at capture, so every listener receives a clean voice and the
         WebRTC legs keep audio and video locked as one stream */
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    },
    {
      video: { facingMode: facingMode, width: { ideal: 640 }, height: { ideal: 360 } },
      /* the lighter ask still carries the clarity rig — a fallback
         never means dirtier sound */
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    },
    { video: true, audio: true },
  ];
  let last: unknown = null;
  for (const ask of asks) {
    try {
      return await gum(ask);
    } catch (e) {
      last = e;
      const name = e instanceof Error ? e.name : "";
      /* the device is mid-release or held by another app — one
         patient beat, then the same ask once more before the
         ladder falls through */
      if (name === "NotReadableError" || name === "AbortError") {
        await new Promise((r) => setTimeout(r, 1200));
        try { return await gum(ask); } catch (e2) { last = e2; continue; }
      }
      if (name === "OverconstrainedError" || name === "NotSupportedError" || name === "NotFoundError") continue;
      throw e; /* permission and other verdicts are final — say them now */
    }
  }
  throw last;
}

/* ---- start: idempotent, restart-safe -------------------------- */

export async function rigStart(opts?: { facing?: "user" | "environment" }): Promise<MediaStream | null> {
  if (status === "live" && rigStream) {
    /* already live with the same facing — hand back the same stream */
    if (!opts?.facing || opts.facing === facing) return rigStream;
    /* asked for the other camera — switch to it */
    const ok = await rigSwitchCamera();
    return ok ? rigStream : null;
  }
  /* the camera is already being asked (a real one takes seconds) —
     join that ask; a second acquire would race the device and the
     loser's error would masquerade as the camera's death */
  if (inflight) return inflight;
  status = "starting";
  lastError = null;
  emit();
  inflight = (async () => {
    try {
      const want = opts?.facing ?? facing;
      const stream = await acquire(want);
      /* a previous life's tracks, if any, are already stopped —
         this rig never leaks two cameras at once */
      const v = stream.getVideoTracks()[0] ?? null;
      const a = stream.getAudioTracks()[0] ?? null;
      cameraTrack = v;
      micTrack = a;
      if (v) { watchTrack(v, "video"); tuneTrack(v, "video"); }
      if (a) { watchTrack(a, "audio"); tuneTrack(a, "audio"); }
      cameraLabel = v?.label ?? "";
      facing = want;
      videoOn = !!v;
      micOn = !!a;
      rigStream = stream;
      status = "live";
      emit();
      return stream;
    } catch (e) {
      status = "error";
      lastError = humanMediaError(e);
      emit();
      return null;
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

/* ---- stop: every track dies, the light goes out ---------------- */

export function rigStop() {
  cameraTrack?.stop();
  micTrack?.stop();
  stopScreenShare();
  cameraTrack = null;
  micTrack = null;
  rigStream = null;
  status = "idle";
  lastError = null;
  emit();
}

/* ---- mute / camera-off: the track stays, the feed rests --------- */

export function rigSetMic(on: boolean) {
  micOn = on;
  if (micTrack) micTrack.enabled = on;
  emit();
}

export function rigSetVideo(on: boolean) {
  videoOn = on;
  if (cameraTrack) cameraTrack.enabled = on;
  emit();
}

/* ---- switch camera: acquire the other face, replace, release --- */

export async function rigSwitchCamera(): Promise<boolean> {
  const next: "user" | "environment" = facing === "user" ? "environment" : "user";
  try {
    const stream = await acquire(next);
    const v = stream.getVideoTracks()[0] ?? null;
    if (!v) {
      stream.getTracks().forEach((t) => t.stop());
      return false;
    }
    const old = cameraTrack;
    /* the publisher's senders take the new track before the old
       one rests — the stream never blinks for the viewers */
    trackReplacer?.("video", v);
    cameraTrack = v;
    watchTrack(v, "video");
    tuneTrack(v, "video");
    cameraLabel = v.label ?? "";
    facing = next;
    videoOn = true;
    if (rigStream) {
      if (old) rigStream.removeTrack(old);
      rigStream.addTrack(v);
    } else {
      rigStream = stream;
    }
    old?.stop();
    if (micTrack && stream.getAudioTracks()[0]) {
      /* the new ask carried its own audio — keep one mic live */
      stream.getAudioTracks().forEach((t) => t.stop());
    } else if (!micTrack && stream.getAudioTracks()[0]) {
      micTrack = stream.getAudioTracks()[0];
      watchTrack(micTrack, "audio");
      tuneTrack(micTrack, "audio");
      micOn = true;
    }
    if (!rigStream.getAudioTracks().length && micTrack) rigStream.addTrack(micTrack);
    emit();
    return true;
  } catch {
    emit();
    return false;
  }
}

/* ---- screen share: replace the video, keep the camera in reserve */

export async function rigShareScreen(): Promise<boolean> {
  if (screenStream) return true;
  try {
    const stream = await navigator.mediaDevices.getDisplayMedia({
      video: { frameRate: { ideal: 24, max: 30 } },
      audio: false, /* the room's voice stays on the mic, not the screen */
    });
    const v = stream.getVideoTracks()[0] ?? null;
    if (!v) {
      stream.getTracks().forEach((t) => t.stop());
      return false;
    }
    screenStream = stream;
    v.addEventListener("ended", () => { stopScreenShare(); });
    tuneTrack(v, "video", "screen");
    trackReplacer?.("video", v);
    if (rigStream) {
      if (cameraTrack) rigStream.removeTrack(cameraTrack);
      rigStream.addTrack(v);
    }
    emit();
    return true;
  } catch {
    return false; /* the hand declined the share — the camera keeps the stage */
  }
}

export function stopScreenShare() {
  if (!screenStream) return;
  const v = screenStream.getVideoTracks()[0] ?? null;
  screenStream.getTracks().forEach((t) => t.stop());
  screenStream = null;
  if (rigStream && v) {
    rigStream.removeTrack(v);
    if (cameraTrack) rigStream.addTrack(cameraTrack);
  }
  trackReplacer?.("video", cameraTrack); /* the camera returns to the stage */
  emit();
}

/* the publisher registers here — every sender follows track swaps */
export function onRigTrackReplaced(fn: ((kind: "video" | "audio", track: MediaStreamTrack | null) => void) | null) {
  trackReplacer = fn;
}

function humanMediaError(e: unknown): string {
  const name = e instanceof Error ? e.name : "";
  const msg = e instanceof Error ? e.message : String(e);
  const m = msg.toLowerCase();
  /* the browser's own verdict rides along — a real device's report
     must be nameable, not a vague shrug */
  if (m.includes("permission") || m.includes("denied") || name === "NotAllowedError")
    return `The camera or microphone was declined (${name || "permission"}) — allow it in the browser's bar, then ask again`;
  if (m.includes("notfound") || name === "NotFoundError")
    return `No camera or microphone was found on this device (${name})`;
  if (m.includes("notreadable") || name === "NotReadableError")
    return `Another app is holding the camera (${name}) — close it, then ask again`;
  if (m.includes("overconstrained") || name === "OverconstrainedError")
    return `This camera cannot serve the stream asked of it (${name}) — the next ask falls back`;
  return `The camera could not start — ${name || "error"}: ${msg.slice(0, 90)}`;
}

/* ============================================================
   THE PUBLISHER — the host's stream, fanned to every viewer.

   One RTCPeerConnection per viewer; the host is the only
   offerer, so there is no glare. Track swaps (camera switch,
   screen share) ride replaceTrack — no renegotiation needed.
   ============================================================ */

export type PublisherStats = {
  viewers: number;          // peers with a connection that carries bytes
  sending: boolean;         // at least one pc is "connected"
  kbps: number;             // measured outbound video bitrate
  rttMs: number | null;     // candidate pair round trip
};

type Peer = { pc: RTCPeerConnection; offerSent: boolean; bytesPrev: number; tsPrev: number; kbpsNow?: number };

export type PublisherHandle = {
  addPeer: (viewerId: string) => void;
  accept: (viewerId: string, sdp: string) => void;
  ice: (viewerId: string, cand: unknown) => void;
  stats: () => PublisherStats;
  /* the camera died and came back — every sender carries the
     rig's current tracks again, without renegotiation */
  swapTracks: () => void;
  close: () => void;
};

export function startPublisher(
  send: (ev: SignalEvent) => void,
  onStats?: (s: PublisherStats) => void,
): PublisherHandle | null {
  const stream = rigStream;
  if (!stream) return null;
  const peers = new Map<string, Peer>();
  let statTimer: ReturnType<typeof setInterval> | null = null;

  const mkPc = (viewerId: string): Peer => {
    const pc = new RTCPeerConnection({ iceServers: iceServers() });
    const peer: Peer = { pc, offerSent: false, bytesPrev: 0, tsPrev: 0 };
    peers.set(viewerId, peer);
    stream.getTracks().forEach((t) => {
      try { pc.addTrack(t, stream); } catch { /* the track left mid-handshake */ }
    });
    pc.onicecandidate = (e) => {
      if (e.candidate) send({ t: "sig-ice", room: "", to: viewerId, from: "", cand: e.candidate.toJSON() });
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "failed" || pc.connectionState === "closed") {
        peers.delete(viewerId);
        try { pc.close(); } catch { /* already closed */ }
      }
    };
    return peer;
  };

  const handle = {
    addPeer: (viewerId: string) => {
      const peer = peers.get(viewerId) ?? mkPc(viewerId);
      if (peer.offerSent) return;
      peer.offerSent = true;
      peer.pc.createOffer().then(async (offer) => {
        await peer.pc.setLocalDescription(offer);
        send({ t: "sig-offer", room: "", to: viewerId, from: "", sdp: peer.pc.localDescription?.sdp ?? "" });
      }).catch(() => { peers.delete(viewerId); });
    },
    accept: (viewerId: string, sdp: string) => {
      const peer = peers.get(viewerId);
      if (!peer) return;
      peer.pc.setRemoteDescription({ type: "answer", sdp }).catch(() => {
        peers.delete(viewerId);
      });
    },
    ice: (viewerId: string, cand: unknown) => {
      const peer = peers.get(viewerId);
      if (!peer || !cand) return;
      try { peer.pc.addIceCandidate(cand as RTCIceCandidateInit); } catch { /* stale candidate */ }
    },
    stats: (): PublisherStats => {
      let kbps = 0;
      let connected = 0;
      for (const p of peers.values()) {
        if (p.pc.connectionState === "connected") connected++;
        kbps += p.kbpsNow ?? 0;
      }
      return { viewers: connected, sending: connected > 0, kbps: Math.round(kbps), rttMs: null };
    },
    swapTracks: () => {
      const now = rigStream;
      if (!now) return;
      const tracks = now.getTracks();
      peers.forEach((p) => {
        p.pc.getSenders().forEach((s) => {
          const kind = s.track?.kind;
          if (!kind) return;
          const fresh = tracks.find((t) => t.kind === kind);
          if (fresh && s.track !== fresh) {
            s.replaceTrack(fresh).catch(() => { /* the peer left mid-swap */ });
          }
        });
      });
    },
    close: () => {
      if (statTimer) clearInterval(statTimer);
      peers.forEach((p) => { try { p.pc.close(); } catch { /* already closed */ } });
      peers.clear();
    },
  } as PublisherHandle & { stats: () => PublisherStats };

  /* measured bitrate — bytesSent deltas per second, real numbers */
  (async () => {
    statTimer = setInterval(async () => {
      let kbps = 0, connected = 0, rtt: number | null = null;
      for (const p of peers.values()) {
        try {
          const now = performance.now();
          const s = await p.pc.getStats();
          let bytes = 0;
          s.forEach((r) => {
            const rr = r as unknown as Record<string, unknown>;
            if (rr.type === "outbound-rtp" && rr.kind === "video") {
              bytes += Number(rr.bytesSent ?? 0);
              if (typeof rr.roundTripTime === "number") rtt = Math.min(rtt ?? 999, rr.roundTripTime * 1000);
            }
          });
          const dt = (now - (p.tsPrev || now)) / 1000;
          if (p.tsPrev && dt > 0.5) {
            p.kbpsNow = Math.max(0, (bytes - p.bytesPrev) * 8 / 1000 / dt);
            p.bytesPrev = bytes;
            p.tsPrev = now;
          } else {
            p.bytesPrev = bytes;
            p.tsPrev = now;
          }
          if (p.pc.connectionState === "connected") connected++;
          kbps += p.kbpsNow ?? 0;
        } catch { /* stats refused mid-close */ }
      }
      onStats?.({ viewers: connected, sending: connected > 0, kbps: Math.round(kbps), rttMs: rtt });
    }, 2000);
  })();

  /* every sender follows the rig's track swaps */
  onRigTrackReplaced((kind, track) => {
    peers.forEach((p) => {
      p.pc.getSenders().forEach((s) => {
        if (s.track?.kind === kind && track) {
          s.replaceTrack(track).catch(() => { /* the peer left mid-swap */ });
        }
      });
    });
  });

  return handle;
}

/* ============================================================
   THE SUBSCRIBER — a viewer's single connection to the host.
   ============================================================ */

export type SubscriberHandle = {
  offer: (from: string, sdp: string) => void;
  ice: (from: string, cand: unknown) => void;
  connectionState: () => RTCPeerConnectionState | "new";
  close: () => void;
};

export function attachSubscriber(
  myId: string,
  send: (ev: SignalEvent) => void,
  onStream: (stream: MediaStream | null) => void,
  onState?: (st: RTCPeerConnectionState) => void,
): SubscriberHandle {
  let pc: RTCPeerConnection | null = null;

  const ensureClosed = () => {
    if (pc) { try { pc.close(); } catch { /* already closed */ } pc = null; onStream(null); }
  };

  return {
    offer: (from, sdp) => {
      if (pc) {
        /* a late second offer while one lives — replace cleanly */
        ensureClosed();
      }
      pc = new RTCPeerConnection({ iceServers: iceServers() });
      pc.ontrack = (e) => {
        const [remote] = e.streams;
        if (remote) onStream(remote);
      };
      pc.onicecandidate = (e) => {
        if (e.candidate) send({ t: "sig-ice", room: "", to: from, from: myId, cand: e.candidate.toJSON() });
      };
      pc.onconnectionstatechange = () => {
        onState?.(pc?.connectionState ?? "new");
        if (pc && (pc.connectionState === "failed" || pc.connectionState === "closed")) {
          onStream(null);
        }
      };
      pc.setRemoteDescription({ type: "offer", sdp }).then(async () => {
        const answer = await pc!.createAnswer();
        await pc!.setLocalDescription(answer);
        send({ t: "sig-answer", room: "", to: from, from: myId, sdp: pc!.localDescription?.sdp ?? "" });
      }).catch(() => { ensureClosed(); });
    },
    ice: (from, cand) => {
      if (!pc || !cand) return;
      try { pc.addIceCandidate(cand as RTCIceCandidateInit); } catch { /* stale candidate */ }
    },
    connectionState: () => pc?.connectionState ?? "new",
    close: ensureClosed,
  };
}
