"use client";

/* ============================================================
   NOOR — the pace table.
   One tempo both providers agree on: thinking takes a breath,
   words arrive like speech. The user's speed setting (calm /
   brisk) changes the cadence, never the honesty.
   ============================================================ */

export const PACE = {
  /** the honest pause before an answer begins (ms) */
  think: 520,
  /** word cadence — calm (ms between emitted word groups) */
  calmWord: 26,
  /** word cadence — brisk */
  briskWord: 13,
} as const;
