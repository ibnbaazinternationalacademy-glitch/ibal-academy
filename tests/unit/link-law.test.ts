import { describe, expect, it } from "vitest";

/* ============================================================
   THE LINK LAW — the ConnectionDot's honesty, proven pure.
   ------------------------------------------------------------
   Batch F retired the decorative random quality meter: the dot's
   word is now earned by real measurements only. The law itself is
   proven here without a browser:

   1. a round trip within the steady breath is steady;
   2. a slow round trip says recovering — never a quiet amber;
   3. a line that admits trouble (null) is recovering;
   4. the thresholds are the exported constants the room reads.

   The hook's silence window (samples stop arriving while the room
   measures) is covered by the moderation probe's live run; the pure
   mapping below is the law every sample passes through.
   ============================================================ */

import { qualityFromRTT, RTT_STEADY_MS, RTT_SILENCE_MS, type LinkQuality } from "@/lib/linkLaw";

describe("the link law — measured, never guessed", () => {
  it("a breath-speed round trip is steady", () => {
    expect(qualityFromRTT(0)).toBe<LinkQuality>("steady");
    expect(qualityFromRTT(45)).toBe<LinkQuality>("steady");
    expect(qualityFromRTT(RTT_STEADY_MS)).toBe<LinkQuality>("steady");
  });

  it("a slow round trip says recovering, not steady", () => {
    expect(qualityFromRTT(RTT_STEADY_MS + 1)).toBe<LinkQuality>("recovering");
    expect(qualityFromRTT(4000)).toBe<LinkQuality>("recovering");
  });

  it("a line that admits trouble (null) is recovering", () => {
    expect(qualityFromRTT(null)).toBe<LinkQuality>("recovering");
  });

  it("the steady breath is tighter than the silence window", () => {
    expect(RTT_STEADY_MS).toBeLessThan(RTT_SILENCE_MS);
    expect(RTT_STEADY_MS).toBeGreaterThan(0);
    expect(RTT_SILENCE_MS).toBeGreaterThan(0);
  });
});
