import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  clampTtlS,
  mintTurnCredentials,
  parseTurnUrls,
  TURN_TTL_DEFAULT_S,
  TURN_TTL_MAX_S,
  TURN_TTL_MIN_S,
} from "@/lib/turn";

/* ============================================================
   THE TURN MINT LAW — the relay's credentials are arithmetic,
   not invention. Every property below is the coturn REST
   scheme (RFC-draft-uberti-behave-turn-rest, the same shape
   Cloudflare Calls speaks): username = unix expiry, password
   = base64(HMAC-SHA1(secret, username)). The rehearsal that
   built this route found the client reading a TURN row the
   migration deletes — these tests are the law that keeps the
   mint honest as it travels.
   ============================================================ */

const hmac = (secret: string, message: string) =>
  Promise.resolve(createHmac("sha1", secret).update(message).digest("base64"));

describe("the turn mint law", () => {
  it("mints username as the unix expiry and credential as the HMAC of it", async () => {
    const now = 1_800_000_000;
    const ttl = 3600;
    const mint = await mintTurnCredentials({
      urls: ["turn:relay.example:3478?transport=udp"],
      secret: "a-test-secret",
      ttlS: ttl,
      nowS: now,
      hmacSha1Base64: hmac,
    });
    expect(mint.username).toBe(String(now + ttl));
    expect(mint.expiresAt).toBe(now + ttl);
    expect(mint.credential).toBe(
      createHmac("sha1", "a-test-secret").update(String(now + ttl)).digest("base64"),
    );
    expect(mint.urls).toEqual(["turn:relay.example:3478?transport=udp"]);
  });

  it("clamps the ttl to the honest window — no eternal credential, no useless flash", () => {
    expect(clampTtlS(undefined)).toBe(TURN_TTL_DEFAULT_S);
    expect(clampTtlS(0)).toBe(TURN_TTL_MIN_S);
    expect(clampTtlS(-5)).toBe(TURN_TTL_MIN_S);
    expect(clampTtlS(10)).toBe(TURN_TTL_MIN_S);
    expect(clampTtlS(60)).toBe(TURN_TTL_MIN_S); /* below the floor */
    expect(clampTtlS(3600)).toBe(3600);
    expect(clampTtlS(999_999_999)).toBe(TURN_TTL_MAX_S);
  });

  it("parses url lists the way operators write them — spaces, commas, dupes, junk", () => {
    expect(parseTurnUrls("turn:a:3478, turns:b:443?transport=tcp")).toEqual([
      "turn:a:3478",
      "turns:b:443?transport=tcp",
    ]);
    expect(parseTurnUrls("  turn:a:3478 ,  turn:a:3478 ,,  ")).toEqual(["turn:a:3478"]);
    expect(parseTurnUrls("https://not-a-relay, stun:keep-me")).toEqual(["stun:keep-me"]);
    expect(parseTurnUrls("")).toEqual([]);
    expect(parseTurnUrls(undefined)).toEqual([]);
  });

  it("never mints an expired or pre-issued credential — expiry is now + ttl, floor-kept", async () => {
    const mint = await mintTurnCredentials({
      urls: ["turn:x:1"],
      secret: "s",
      ttlS: TURN_TTL_MIN_S,
      nowS: 1234.9,
      hmacSha1Base64: hmac,
    });
    expect(mint.expiresAt).toBe(1234 + TURN_TTL_MIN_S);
    expect(mint.username).toBe(String(1234 + TURN_TTL_MIN_S));
  });
});
