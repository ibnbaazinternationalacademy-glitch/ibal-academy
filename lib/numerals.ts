"use client";

/* ============================================================
   NUMERALS — dates in two hands, when the reader asks.
   The settings' "Arabic numerals in dates" preference is real:
   every date-bearing surface renders the Arabic-Indic form
   alongside the western one — "26 Dec 2026 · ٢٦ ديسمبر ٢٠٢٦".
   One formatter, one law, no per-screen guesses.
   ============================================================ */

export type DateLike = Date | number | string;

const toDate = (d: DateLike): Date => (d instanceof Date ? d : new Date(d));

/** The western form — e.g. "26 Dec 2026". */
export function fmtDateEn(d: DateLike, opts?: { withTime?: boolean }): string {
  const date = toDate(d);
  const day = opts?.withTime
    ? date.toLocaleString("en", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false })
    : date.toLocaleDateString("en", { day: "numeric", month: "short", year: "numeric" });
  return day;
}

const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/** Western digits → Arabic-Indic digits (deterministic — the engine's
 *  own locale rendering may answer with Latin digits, the promise
 *  never does). */
export function toArabicDigits(s: string): string {
  return s.replace(/[0-9]/g, (d) => AR_DIGITS[Number(d)]);
}

/** The Arabic-Indic form — e.g. "٢٦ ديسمبر ٢٠٢٦". */
export function fmtDateAr(d: DateLike, opts?: { withTime?: boolean }): string {
  const date = toDate(d);
  try {
    const base = opts?.withTime
      ? date.toLocaleString("ar", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
      : date.toLocaleDateString("ar", { day: "numeric", month: "short", year: "numeric" });
    return toArabicDigits(base);
  } catch {
    return toArabicDigits(fmtDateEn(date, opts));
  }
}

/** One date, told in both hands when `arabic` is on. */
export function fmtDate(d: DateLike, arabic: boolean, opts?: { withTime?: boolean }): string {
  const en = fmtDateEn(d, opts);
  if (!arabic) return en;
  const ar = fmtDateAr(d, opts);
  return ar && ar !== en ? `${en} · ${ar}` : en;
}
