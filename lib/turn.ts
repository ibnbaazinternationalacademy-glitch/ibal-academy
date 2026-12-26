/* ============================================================
   THE TURN MINT — the platform's own law for relay credentials.

   The RFC 5766/8489 "REST API" credential scheme (coturn's
   `use-auth-secret`, and the same shape Cloudflare Calls TURN
   speaks): the username IS the expiry (unix seconds) and the
   credential is the HMAC-SHA1 of that username under the
   platform's shared secret, base64-encoded. The secret never
   crosses the wire; only short-lived credential pairs do.

   Pure and testable: no fetches, no clock reads — the caller
   supplies `now`, so the law can be proven against fixed
   vectors in the unit suite.
   ============================================================ */

export type TurnMint = {
  username: string;
  credential: string;
  expiresAt: number; // unix seconds
  urls: string[];
};

export const TURN_TTL_DEFAULT_S = 6 * 60 * 60; // one long evening
export const TURN_TTL_MIN_S = 5 * 60;
export const TURN_TTL_MAX_S = 24 * 60 * 60;

export function clampTtlS(requested: number | undefined): number {
  const n = Number.isFinite(requested) ? Math.floor(requested as number) : TURN_TTL_DEFAULT_S;
  return Math.min(TURN_TTL_MAX_S, Math.max(TURN_TTL_MIN_S, n));
}

/* Parse "turn:host:3478?transport=tcp, turns:host:443" into a clean
   list — blanks and dupes removed, order kept. */
export function parseTurnUrls(raw: string | undefined): string[] {
  if (!raw) return [];
  const seen = new Set<string>();
  const urls: string[] = [];
  for (const piece of raw.split(/[\s,]+/)) {
    const u = piece.trim();
    if (!u) continue;
    if (!/^(turn|turns|stun):/.test(u)) continue;
    if (seen.has(u)) continue;
    seen.add(u);
    urls.push(u);
  }
  return urls;
}

/* The mint itself. `secretKeyLike` is a Web Crypto CryptoKey or,
   under Node (unit tests), anything node:crypto's createHmac can
   sign with — the route converts through its own subtle wrapper. */
export async function mintTurnCredentials(opts: {
  urls: string[];
  secret: string;
  ttlS?: number;
  nowS: number; // unix seconds, supplied by the caller (test law)
  hmacSha1Base64: (secret: string, message: string) => Promise<string>;
}): Promise<TurnMint> {
  const ttl = clampTtlS(opts.ttlS);
  const expiresAt = Math.floor(opts.nowS) + ttl;
  const username = String(expiresAt);
  const credential = await opts.hmacSha1Base64(opts.secret, username);
  return { username, credential, expiresAt, urls: opts.urls };
}
