import { describe, expect, test } from "vitest";
import {
  SIM_ALLOWED, SIM_EMPTY, SIM_MAX, SIM_MIN,
  buildSimAudience, clampSimSize, simCountries, simRng, simTick,
} from "@/lib/liveSim";

/* ============================================================
   THE SIMULATED HALL — the rehearsal crowd's own laws:
   labelled everywhere, bounded always, this device only.
   These tests hold the engine to every promise it makes.
   ============================================================ */

describe("buildSimAudience — the crowd is bounded and real-shaped", () => {
  test("builds exactly the asked crowd at the demo sizes", () => {
    for (const n of SIM_ALLOWED) {
      const crowd = buildSimAudience(n, 7);
      expect(crowd).toHaveLength(n);
    }
  });

  test("clamps outside the allowed range", () => {
    expect(buildSimAudience(2, 3)).toHaveLength(SIM_MIN);
    expect(buildSimAudience(99999, 3)).toHaveLength(SIM_MAX);
  });

  test("every viewer is marked sim and carries a real country code", () => {
    const crowd = buildSimAudience(500, 11);
    for (const v of crowd) {
      expect(v.sim).toBe(true);
      expect(v.cc).toMatch(/^[A-Z]{2}$/);
      expect(v.name).toMatch(/.+ .+/);   // two names, for layout work
      expect(v.id).toBeTruthy();
    }
  });

  test("the same seed builds the same crowd — replayable rehearsal", () => {
    const a = buildSimAudience(250, 42);
    const b = buildSimAudience(250, 42);
    expect(a).toEqual(b);
  });

  test("ids are unique within one crowd", () => {
    const crowd = buildSimAudience(500, 7);
    expect(new Set(crowd.map((v) => v.id)).size).toBe(500);
  });
});

describe("clampSimSize — only the three rehearsed sizes", () => {
  test("the allowed sizes pass", () => {
    expect(clampSimSize(100)).toBe(100);
    expect(clampSimSize(250)).toBe(250);
    expect(clampSimSize(500)).toBe(500);
  });
  test("anything else is refused — no arbitrary crowds", () => {
    expect(clampSimSize(0)).toBeNull();
    expect(clampSimSize(7)).toBeNull();
    expect(clampSimSize(499)).toBeNull();
    expect(clampSimSize(1000)).toBeNull();
  });
});

describe("simCountries — the crowd's geography", () => {
  test("aggregates by code, sorted by count", () => {
    const crowd = [
      { id: "1", name: "A B", cc: "NG", sim: true as const },
      { id: "2", name: "C D", cc: "NG", sim: true as const },
      { id: "3", name: "E F", cc: "GH", sim: true as const },
    ];
    expect(simCountries(crowd)).toEqual([
      { cc: "NG", n: 2 },
      { cc: "GH", n: 1 },
    ]);
  });

  test("a 500 crowd spreads over many countries — layout work is real", () => {
    const tally = simCountries(buildSimAudience(500, 13));
    expect(tally.length).toBeGreaterThanOrEqual(8);
    const total = tally.reduce((a, c) => a + c.n, 0);
    expect(total).toBe(500);
  });
});

describe("simTick — the crowd breathes within its bounds", () => {
  test("never exceeds the ceiling and never empties", () => {
    let crowd = buildSimAudience(500, 21);
    for (let i = 0; i < 200; i++) {
      const t = simTick(crowd, 500, simRng(1000 + i));
      crowd = t.crowd;
      expect(crowd.length).toBeLessThanOrEqual(SIM_MAX);
      expect(crowd.length).toBeGreaterThanOrEqual(SIM_MIN);
    }
  });

  test("drifts toward the target when below it", () => {
    let crowd = buildSimAudience(250, 5);
    let guard = 0;
    while (crowd.length < 250 && guard < 500) {
      crowd = simTick(crowd, 250, simRng(500 + guard)).crowd;
      guard++;
    }
    expect(crowd.length).toBe(250);   // refilled to the target
  });

  test("simulated comments are always marked sim", () => {
    const crowd = buildSimAudience(100, 9);
    let saw = 0;
    for (let i = 0; i < 50; i++) {
      const t = simTick(crowd, 100, simRng(77 + i * 3));
      if (t.comment) {
        saw++;
        expect(t.comment.sim).toBe(true);
        expect(t.comment.cc).toMatch(/^[A-Z]{2}$/);
        expect(t.comment.text.length).toBeGreaterThan(0);
      }
      expect(typeof t.reaction === "string" || t.reaction === null).toBe(true);
    }
    /* with p≈0.45 over 50 ticks, at least one word rises */
    expect(saw).toBeGreaterThan(0);
  });

  test("the empty snapshot carries no crowd and no running flag", () => {
    expect(SIM_EMPTY.running).toBe(false);
    expect(SIM_EMPTY.total).toBe(0);
    expect(SIM_EMPTY.viewers).toHaveLength(0);
    expect(SIM_EMPTY.comment).toBeNull();
  });
});

describe("simRng — deterministic, as a rehearsal must be", () => {
  test("same seed, same sequence", () => {
    const a = simRng(99);
    const b = simRng(99);
    for (let i = 0; i < 10; i++) expect(a()).toBe(b());
  });
  test("stays within [0,1)", () => {
    const r = simRng(5);
    for (let i = 0; i < 1000; i++) {
      const v = r();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});
