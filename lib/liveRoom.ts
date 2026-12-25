"use client";

/* ============================================================
   THE LIVE ROOM LEDGER — authority that cannot be forged.
   ------------------------------------------------------------
   THE BUG THIS MODULE KILLS (Legacy Audit P0-1 / S-1):
   room state, moderation and host identity travelled over a
   public broadcast channel anyone could write to with the
   embedded anon key. A viewer could end a live halaqah for
   everyone, hijack the state, impersonate moderation, or feed
   a spoofed video stream.

   THE LAW THIS MODULE ESTABLISHES:
   1. The room's authority is a database row (`public.live_rooms`)
      owned by the host's real auth uid. Only the host can move
      it, through host-only RPCs that mint a monotonically
      increasing sequence number.
   2. The host signs every state / moderation / signaling
      envelope with an ECDSA P-256 key whose public half is
      published in that same row at open time.
   3. Viewers verify each envelope's signature AND sequence
      number against the database's own truth (fetched once on
      join). A forged state with a "newer startedAt" is now just
      noise: unsigned, unverified, ignored.

   When the cloud is absent (a laptop clone, a preview build) the
   room degrades honestly to same-device transport — exactly the
   previous local posture, stated and unchanged.
   ============================================================ */

import { supabase, isCloudConfigured } from "@/lib/supabase";

export type HostAuthority = {
  /** base64 (SPKI) of the ECDSA P-256 public key, published in the ledger */
  pubkeyB64: string;
  /** sign a canonical payload string; returns base64 signature */
  sign: (canonical: string) => Promise<string>;
};

export type RoomLedgerInfo = {
  room: string;
  hostUserId: string;
  sessionId: string | null;
  title: string;
  streamId: string | null;
  seq: number;
  status: "open" | "ended";
  pubkey: string;
  endedAt: string | null;
};

export type Envelope = {
  seq: number;
  host: string; // the host's auth uid
  sig: string; // base64 ECDSA signature over `seq|host|payload`
};

/** the canonical form that is signed — stable field order, no whitespace */
export function canonicalEnvelope(seq: number, host: string, payload: unknown): string {
  const keys = payload && typeof payload === "object" ? Object.keys(payload as object).sort() : [];
  const body = keys.map((k) => `${k}=${JSON.stringify((payload as Record<string, unknown>)[k])}`).join("&");
  return `${seq}|${host}|${body}`;
}

function toB64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s);
}

function b64ToBytes(b64: string): Uint8Array {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

const ECDSA_PARAMS = { name: "ECDSA", hash: "SHA-256" } as const;
const KEY_GEN: EcKeyGenParams = { name: "ECDSA", namedCurve: "P-256" };

/** the host mints a fresh keypair per room — no key ever persists */
export async function createHostAuthority(): Promise<HostAuthority | null> {
  try {
    const pair = await crypto.subtle.generateKey(KEY_GEN, true, ["sign", "verify"]);
    const raw = await crypto.subtle.exportKey("spki", pair.publicKey);
    const priv = pair.privateKey;
    return {
      pubkeyB64: toB64(raw),
      sign: async (canonical: string) => {
        const sig = await crypto.subtle.sign(
          ECDSA_PARAMS,
          priv,
          new TextEncoder().encode(canonical),
        );
        return toB64(sig);
      },
    };
  } catch {
    return null; // no WebCrypto — the room opens in same-device mode only
  }
}

async function importPubkey(b64: string): Promise<CryptoKey | null> {
  try {
    return await crypto.subtle.importKey("spki", b64ToBytes(b64) as unknown as ArrayBuffer, KEY_GEN, true, ["verify"]);
  } catch {
    return null;
  }
}

/* ---- the ledger calls (server RPCs in supabase/migrations/0010) ---- */

async function db() {
  if (!isCloudConfigured()) return null;
  return supabase();
}

/** the host opens the room on the ledger. Returns the starting seq, or
    null when the platform refused (not signed in / no host capability /
    not the session's owner) — the caller must say so honestly. */
export async function openRoomOnLedger(
  room: string, title: string, streamId: string | null, pubkeyB64: string, sessionId: string,
): Promise<number | null> {
  const client = await db();
  if (!client) return null;
  const { data, error } = await client.rpc("live_room_open", {
    p_room: room, p_title: title, p_stream_id: streamId, p_pubkey: pubkeyB64, p_session: sessionId,
  });
  if (error || typeof data !== "number") return null;
  return data;
}

/** the host's heartbeat — keeps the room officially alive, returns seq */
export async function beatRoom(room: string): Promise<number | null> {
  const client = await db();
  if (!client) return null;
  const { data, error } = await client.rpc("live_room_beat", { p_room: room });
  if (error || typeof data !== "number") return null;
  return data;
}

/** a state mutation mints a fresh seq — the signed envelope carries it */
export async function patchRoomSeq(room: string): Promise<number | null> {
  const client = await db();
  if (!client) return null;
  const { data, error } = await client.rpc("live_room_patch", { p_room: room });
  if (error || typeof data !== "number") return null;
  return data;
}

/** the authoritative close */
export async function endRoomOnLedger(room: string): Promise<number | null> {
  const client = await db();
  if (!client) return null;
  const { data, error } = await client.rpc("live_room_end", { p_room: room });
  if (error || typeof data !== "number") return null;
  return data;
}

/** a moderation action is written to the ledger first, then announced */
export async function modRoom(
  room: string, action: "mute" | "unmute" | "block" | "unblock", target: string, minutes?: number,
): Promise<boolean> {
  const client = await db();
  if (!client) return false;
  const { error } = await client.rpc("live_room_mod", {
    p_room: room, p_action: action, p_target: target, p_minutes: minutes ?? 10,
  });
  return !error;
}

/** the viewers' anchor — the database's own truth about the room.
    Anon-readable, swept for stale hosts. Null: no such room. */
export async function fetchRoomInfo(room: string): Promise<RoomLedgerInfo | null> {
  const client = await db();
  if (!client) return null;
  const { data, error } = await client.rpc("live_room_info", { p_room: room });
  if (error || !data) return null;
  const r = data as Record<string, unknown>;
  return {
    room: String(r.room ?? room),
    hostUserId: String(r.hostUserId ?? ""),
    sessionId: (r.sessionId as string | null) ?? null,
    title: String(r.title ?? ""),
    streamId: (r.streamId as string | null) ?? null,
    seq: Number(r.seq ?? 0),
    status: r.status === "ended" ? "ended" : "open",
    pubkey: String(r.pubkey ?? ""),
    endedAt: (r.endedAt as string | null) ?? null,
  };
}

/* ---- verification (viewer side) ---- */

export type VerifyContext = {
  hostUserId: string;
  seqFloor: number;
  key: CryptoKey;
  keyB64: string;
};

/** THE TRI-STATE ANSWER every receiver asks of the platform's ledger:
    - "row"     — the ledger knows this room: its pubkey and seq are the
                  anchor every authority-bearing event is verified against.
    - "no-row"  — the ledger ANSWERED and knows no such room. On a
                  configured platform that word is final: a room the
                  platform never opened is not a room, and no word from
                  it may be heard — not its state, not its chat.
    - "degrade" — there is no configured ledger, or it could not be
                  asked (offline, transient failure): the honest
                  same-device posture of the previous architecture. */
export type LedgerAnswer =
  | { kind: "row"; ctx: VerifyContext }
  | { kind: "no-row" }
  | { kind: "degrade" };

export async function askLedger(room: string): Promise<LedgerAnswer> {
  const client = await db();
  if (!client) return { kind: "degrade" };
  const { data, error } = await client.rpc("live_room_info", { p_room: room });
  if (error) return { kind: "degrade" }; /* the ledger could not be asked */
  if (!data) return { kind: "no-row" };
  const r = data as Record<string, unknown>;
  const pubkey = String(r.pubkey ?? "");
  if (!pubkey) return { kind: "no-row" };
  const key = await importPubkey(pubkey);
  if (!key) return { kind: "no-row" }; /* a key that cannot be read cannot vouch */
  return {
    kind: "row",
    ctx: {
      hostUserId: String(r.hostUserId ?? ""),
      seqFloor: Number(r.seq ?? 0),
      key,
      keyB64: pubkey,
    },
  };
}

/** a viewer builds the verification context once, on join, from the
    ledger's own truth. Null when the room has no ledger row — in that
    case the room is in same-device mode and the cloud leg is ignored
    for authority-bearing events. */
export async function buildVerifyContext(room: string): Promise<VerifyContext | null> {
  const a = await askLedger(room);
  return a.kind === "row" ? a.ctx : null;
}

export async function verifyEnvelope(
  ctx: VerifyContext, env: Envelope | undefined, payload: unknown,
): Promise<boolean> {
  if (!env) return false;
  if (env.host !== ctx.hostUserId) return false;
  if (env.seq < ctx.seqFloor) return false;
  try {
    const ok = await crypto.subtle.verify(
      ECDSA_PARAMS,
      ctx.key,
      b64ToBytes(env.sig) as unknown as ArrayBuffer,
      new TextEncoder().encode(canonicalEnvelope(env.seq, env.host, payload)),
    );
    if (ok) ctx.seqFloor = Math.max(ctx.seqFloor, env.seq);
    return ok;
  } catch {
    return false;
  }
}

/** the live room info, re-fetched on suspicion (a run of unverified
    events) — the truth self-heals */
export async function refreshVerifyContext(room: string, prev: VerifyContext | null): Promise<VerifyContext | null> {
  const next = await buildVerifyContext(room);
  if (next) return next;
  return prev;
}
