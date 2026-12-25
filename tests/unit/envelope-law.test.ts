import { describe, expect, it } from "vitest";

/* ============================================================
   THE ENVELOPE LAW — the cryptographic core of the P0-1 fix.
   ------------------------------------------------------------
   Proven here, without a browser or a cloud:
   1. a host-signed envelope verifies against the ledger's key;
   2. a tampered payload fails;
   3. a forged signature fails;
   4. the sequence floor rejects replayed history;
   5. a foreign host's envelope never verifies against this room;
   6. the canonical form is stable — field order and whitespace
      cannot shift the bytes that were signed.
   Runs on Node's WebCrypto (the same ECDSA P-256 the browser
   uses), exercising the real production module.
   ============================================================ */

import {
  canonicalEnvelope,
  createHostAuthority,
  verifyEnvelope,
  type VerifyContext,
} from "../../lib/liveRoom";

async function makeCtx(pubkeyB64: string, floor = 1): Promise<VerifyContext> {
  const raw = atob(pubkeyB64);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  const key = await crypto.subtle.importKey(
    "spki", bytes as unknown as ArrayBuffer,
    { name: "ECDSA", namedCurve: "P-256" }, true, ["verify"],
  );
  return { hostUserId: "host-uid-1", seqFloor: floor, key, keyB64: pubkeyB64 };
}

describe("the envelope law (P0-1)", () => {
  it("a host-signed envelope verifies against the ledger's key", async () => {
    const auth = (await createHostAuthority())!;
    expect(auth).not.toBeNull();
    const payload = { room: "live:seminar", status: "open", streaming: true };
    const canonical = canonicalEnvelope(1, "host-uid-1", payload);
    const sig = await auth.sign(canonical);
    const ctx = await makeCtx(auth.pubkeyB64, 1);
    const ok = await verifyEnvelope(ctx, { seq: 1, host: "host-uid-1", sig }, payload);
    expect(ok).toBe(true);
  });

  it("a tampered payload fails — 'ended' cannot be painted onto an open state", async () => {
    const auth = (await createHostAuthority())!;
    const payload = { room: "live:seminar", status: "open" };
    const sig = await auth.sign(canonicalEnvelope(1, "host-uid-1", payload));
    const ctx = await makeCtx(auth.pubkeyB64, 1);
    const forged = { room: "live:seminar", status: "ended", endedAt: Date.now() };
    const ok = await verifyEnvelope(ctx, { seq: 1, host: "host-uid-1", sig }, forged);
    expect(ok).toBe(false);
  });

  it("a forged signature fails", async () => {
    const real = (await createHostAuthority())!;
    const ctx = await makeCtx(real.pubkeyB64, 1);
    const payload = { room: "live:seminar", status: "ended" };
    /* an attacker signs the payload with their own key */
    const attacker = (await createHostAuthority())!;
    const sig = await attacker.sign(canonicalEnvelope(1, "host-uid-1", payload));
    const ok = await verifyEnvelope(ctx, { seq: 1, host: "host-uid-1", sig }, payload);
    expect(ok).toBe(false);
  });

  it("the sequence floor rejects replayed history", async () => {
    const auth = (await createHostAuthority())!;
    const payload = { room: "live:seminar", seq: 3, status: "open" };
    const sig = await auth.sign(canonicalEnvelope(3, "host-uid-1", payload));
    /* the viewer has already verified seq 5 — an honestly signed but
       replayed seq-3 envelope is history, not truth */
    const ctx = await makeCtx(auth.pubkeyB64, 5);
    const ok = await verifyEnvelope(ctx, { seq: 3, host: "host-uid-1", sig }, payload);
    expect(ok).toBe(false);
  });

  it("a foreign host's envelope never verifies in this room", async () => {
    const roomKey = (await createHostAuthority())!;
    const foreign = (await createHostAuthority())!;
    const payload = { room: "live:seminar", status: "ended" };
    const sig = await foreign.sign(canonicalEnvelope(2, "attacker-uid", payload));
    const ctx = await makeCtx(roomKey.pubkeyB64, 1);
    const ok = await verifyEnvelope(ctx, { seq: 2, host: "attacker-uid", sig }, payload);
    expect(ok).toBe(false);
  });

  it("the canonical form is byte-stable under key reordering", () => {
    const a = canonicalEnvelope(7, "host", { x: 1, y: "two", z: false });
    const b = canonicalEnvelope(7, "host", { z: false, y: "two", x: 1 });
    expect(a).toBe(b);
    expect(a).toBe('7|host|x=1&y="two"&z=false');
  });

  it("a room's key is minted fresh each evening — two mints never share a key", async () => {
    const a = await createHostAuthority();
    const b = await createHostAuthority();
    expect(a?.pubkeyB64).toBeTruthy();
    expect(b?.pubkeyB64).toBeTruthy();
    expect(a!.pubkeyB64).not.toBe(b!.pubkeyB64);
  });
});
