import { describe, expect, it } from "vitest";

/* ============================================================
   THE NUMERALS LAW — dates in two hands, proven pure.
   The settings' "Arabic numerals in dates" preference is real;
   the formatter that every dated surface speaks through is
   proven here: one date, both hands, and the western hand
   alone when the preference rests.
   ============================================================ */

import { fmtDate, fmtDateEn, fmtDateAr } from "@/lib/numerals";

const STAMP = "2026-12-26T14:05:00.000Z";

describe("the numerals law — both hands, one truth", () => {
  it("renders the western hand alone when the preference rests", () => {
    const en = fmtDateEn(STAMP);
    const both = fmtDate(STAMP, false);
    expect(both).toBe(en);
    expect(en).toMatch(/2026/);
  });

  it("renders both hands when the preference is on", () => {
    const both = fmtDate(STAMP, true);
    expect(both).toContain("·");
    expect(both.startsWith(fmtDateEn(STAMP))).toBe(true);
  });

  it("the Arabic hand carries Arabic-Indic digits", () => {
    const ar = fmtDateAr(STAMP);
    expect(ar).toMatch(/[٠-٩]/);
  });

  it("accepts Date, number and string forms alike", () => {
    expect(fmtDate(new Date(STAMP), false)).toBe(fmtDate(STAMP, false));
    expect(fmtDate(new Date(STAMP).getTime(), false)).toBe(fmtDate(STAMP, false));
  });
});
