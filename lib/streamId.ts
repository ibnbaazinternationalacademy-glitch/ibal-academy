"use client";

/* ============================================================
   THE STREAM ID — one broadcast, one name that travels.

   Every live broadcast that opens carries a short, human-
   shareable ID: it rides the room's state on the bus, it sits
   on the share link so an invite names the exact gathering it
   was cut for, and it stays with the replay that is kept after
   the hall closes. Two evenings never share one name.

   The REF link carries the sharer's own code — a guest who
   arrives by a shared link is honored as invited (the code is
   kept on their device and greets them at sign-up), so the
   test run can see which hand brought which friend.
   ============================================================ */

/* the mint itself lives on the bus (lib/liveBus — the room's own
   birthplace); this module carries everything that travels WITH
   the id: the sharer's code, the invitation, the links */
import { makeStreamId } from "@/lib/liveBus";

/** A fresh Stream ID — `IBAL-XXXXXX`, unique per broadcast. */
export const newStreamId = makeStreamId;

const isStreamId = (s: string | null | undefined): boolean =>
  !!s && /^IBAL-[2-9A-HJ-NP-Z]{6}$/.test(s.trim().toUpperCase());

/* ---- the sharer's own code ------------------------------------ */

const GUEST_CODE_KEY = "ibal.shareCode.v1";

/** A stable share code for this hand: the signed-in id's own
 *  short form, or a guest code this device keeps. */
export function myShareCode(user?: { id: string } | null): string {
  if (user?.id) return `IBAL-${user.id.replace(/[^a-zA-Z0-9]/g, "").slice(0, 6).toUpperCase() || "HOST"}`;
  try {
    const existing = localStorage.getItem(GUEST_CODE_KEY);
    if (existing && /^IBAL-[2-9A-HJ-NP-Z]{6}$/.test(existing)) return existing;
    const fresh = newStreamId();
    localStorage.setItem(GUEST_CODE_KEY, fresh);
    return fresh;
  } catch {
    return newStreamId();
  }
}

/* ---- the invitation this device received ---------------------- */

const REF_KEY = "ibal.invitedBy.v1";

export type CapturedInvite = { ref?: string; streamId?: string; at: number };

/**
 * Read `?ref=` and `?stream=` from the address (both the plain
 * query and the hash's own query — the app routes inside the
 * hash) and keep the invitation on this device. Returns the
 * invitation when one was found, so the door can greet it.
 */
export function captureRefFromURL(): CapturedInvite | null {
  if (typeof window === "undefined") return null;
  try {
    const hash = window.location.hash || "";
    const hashQuery = hash.includes("?") ? hash.slice(hash.indexOf("?") + 1) : "";
    const params = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(hashQuery);
    const ref = (params.get("ref") ?? hashParams.get("ref") ?? "").trim().toUpperCase();
    const streamRaw = (params.get("stream") ?? hashParams.get("stream") ?? "").trim().toUpperCase();
    const streamId = isStreamId(streamRaw) ? streamRaw : undefined;
    if (!ref && !streamId) return null;
    const invite: CapturedInvite = {
      ...(ref ? { ref } : {}),
      ...(streamId ? { streamId } : {}),
      at: Date.now(),
    };
    if (ref) localStorage.setItem(REF_KEY, JSON.stringify(invite));
    return invite;
  } catch {
    return null;
  }
}

/** The invitation this device arrived by, if one is kept. */
export function getStoredInvite(): CapturedInvite | null {
  try {
    const raw = localStorage.getItem(REF_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as CapturedInvite;
    return v && typeof v.ref === "string" ? v : null;
  } catch {
    return null;
  }
}

/** The invitation stops being news once the hand holds an account —
 *  one honest greeting, then it rests. */
export function consumeStoredInvite(): CapturedInvite | null {
  const v = getStoredInvite();
  if (!v) return null;
  try { localStorage.removeItem(REF_KEY); } catch { /* private mode */ }
  return v;
}

/* ---- the links ------------------------------------------------- */

const PUBLIC_BASE = "https://ibal-academy.vercel.app/seminar";

/** The seminar link, carrying the sharer's code and — while a
 *  hall is open — the Stream ID of the exact gathering. */
export function buildShareLink(opts?: { ref?: string | null; streamId?: string | null }): string {
  const parts: string[] = [];
  if (opts?.ref) parts.push(`ref=${encodeURIComponent(opts.ref)}`);
  if (opts?.streamId) parts.push(`stream=${encodeURIComponent(opts.streamId)}`);
  return parts.length ? `${PUBLIC_BASE}?${parts.join("&")}` : PUBLIC_BASE;
}

/** The invite message WhatsApp opens with — the text is already
 *  written; the hand only chooses the chat. */
export function whatsappInvite(opts?: { ref?: string | null; streamId?: string | null; live?: boolean }): string {
  const link = buildShareLink(opts);
  const streamLine = opts?.streamId ? `\nStream ID: ${opts.streamId}` : "";
  const state = opts?.live ? "LIVE right now" : "tonight";
  return `You're invited — ${state} on IBAL: the seminar hall, open to everyone, no account needed to watch.${streamLine}\n${link}`;
}

/** Open WhatsApp with the invite ready to send. */
export function openWhatsApp(opts?: { ref?: string | null; streamId?: string | null; live?: boolean }): void {
  const url = `https://wa.me/?text=${encodeURIComponent(whatsappInvite(opts))}`;
  try {
    window.open(url, "_blank", "noopener,noreferrer");
  } catch {
    /* the opener was refused — the link still leaves by hand */
    try { window.location.href = url; } catch { /* nothing more this engine allows */ }
  }
}

/* ---- the stream ID ↔ ledger session map (client-side; the DB's
   own schema is not touched — the evening's row keeps its id and
   this device keeps the name it was opened under) ---------------- */

const STREAM_SESSION_PREFIX = "ibal.stream.";

export function rememberStreamForSession(sessionId: string, streamId: string): void {
  try { localStorage.setItem(STREAM_SESSION_PREFIX + sessionId, streamId); } catch { /* private mode */ }
}

export function streamIdForSession(sessionId: string): string | null {
  try {
    const v = localStorage.getItem(STREAM_SESSION_PREFIX + sessionId);
    return isStreamId(v) ? (v as string) : null;
  } catch { return null; }
}
