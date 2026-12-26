import { NextRequest, NextResponse } from "next/server";
import { createHmac } from "node:crypto";
import {
  clampTtlS,
  mintTurnCredentials,
  parseTurnUrls,
  TURN_TTL_DEFAULT_S,
} from "@/lib/turn";

/* ============================================================
   /api/turn — the platform's own relay door.

   WHAT WAS WRONG (rehearsal of migration 0010, found live):
   0010 §6 deletes the world-readable static TURN row and its
   anon policy — as it must, a static credential readable by
   anyone with the public anon key is an open relay. But the
   `/api/turn` route that same migration's design names was
   never built, and the client still read the deleted row:
   the moment 0010 lands, every live room falls back to STUN
   only, and a symmetric-NAT phone (the platform's own
   audience on MTN/Glo/Airtel data) can no longer join or
   receive the host's stream. This route closes that gap the
   way the migration intended: short-lived credentials minted
   by the platform, never a static secret in a public row.

   WHO MAY MINT: every visitor, guest included — the seminar's
   public door lets guests watch the evening's video, and a
   guest on carrier data needs the relay exactly as a student
   does. The protections are the standard ones for the REST
   credential scheme: a short TTL (env-tunable, clamped), a
   per-IP mint budget, and the shared secret never leaving the
   server. Signed-in hands receive the same door — the relay
   does not carry account data, only media.

   ENVIRONMENT:
     TURN_URLS    comma/space list, e.g.
                  "turn:104.30.149.219:3478?transport=udp,turns:104.30.136.181:443?transport=tcp"
     TURN_SECRET  the shared secret (coturn `static-auth-secret`
                  or the Cloudflare Calls TURN secret)
     TURN_TTL     seconds, default 21600 (6h), clamped 300..86400

   Unconfigured → 503 with the honest words. No invented relay,
   ever. The client merges what arrives and STUN keeps carrying
   what it can — stated, not hidden.
   ============================================================ */

export const dynamic = "force-dynamic";

/* the per-IP mint budget — best-effort per serverless instance
   (an honest limit, not a pretense of global accounting) */
const MINTS_PER_WINDOW = 12;
const WINDOW_MS = 10 * 60 * 1000;
const mintLog = new Map<string, number[]>();

function budgetLeft(ip: string): boolean {
  const now = Date.now();
  const stamps = (mintLog.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (stamps.length >= MINTS_PER_WINDOW) {
    mintLog.set(ip, stamps);
    return false;
  }
  stamps.push(now);
  mintLog.set(ip, stamps);
  return true;
}

export async function GET(req: NextRequest) {
  const urls = parseTurnUrls(process.env.TURN_URLS);
  const secret = process.env.TURN_SECRET?.trim() ?? "";
  if (!urls.length || !secret) {
    /* 200 with the honest "none" — the door answers; the answer is that
       no relay is configured (the same idiom as /api/translate's GET).
       A 503 here poisons Chromium's loader and any networkidle wait —
       found live in the gate's own harness. No invented relay, ever:
       urls stay empty and the client keeps its STUN base. */
    return NextResponse.json(
      {
        relay: "stun-only",
        urls: [] as string[],
        reason: "no TURN relay is configured — set TURN_URLS and TURN_SECRET in the environment",
      },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  }

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";
  if (!budgetLeft(ip)) {
    return NextResponse.json(
      { error: "too many relay credentials requested — wait a moment and rejoin" },
      { status: 429, headers: { "Cache-Control": "no-store" } },
    );
  }

  const ttlS = clampTtlS(
    Number(process.env.TURN_TTL ?? TURN_TTL_DEFAULT_S) || TURN_TTL_DEFAULT_S,
  );
  const mint = await mintTurnCredentials({
    urls,
    secret,
    ttlS,
    nowS: Math.floor(Date.now() / 1000),
    hmacSha1Base64: (key, message) =>
      Promise.resolve(createHmac("sha1", key).update(message).digest("base64")),
  });

  return NextResponse.json(
    {
      urls: mint.urls,
      username: mint.username,
      credential: mint.credential,
      expiresAt: mint.expiresAt,
      ttlS,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
