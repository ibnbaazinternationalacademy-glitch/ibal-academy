"use client";

/* ============================================================
   THE TRANSLATION LEG — the hall's words, in the reader's hand.

   The client never calls a foreign provider directly: it asks
   the app's own /api/translate, which holds the only provider
   choice. When no engine is configured the endpoint answers
   501 and this module reports "unconfigured" instead of
   pretending — a silent fake translation would be worse than
   none.

   Setup lives in docs/LIVE_TRANSLATION.md. Short form: run
   scripts/translate_service.py (self-hosted, argos-translate
   optional) and point TRANSLATE_URL at it.
   ============================================================ */

export type TranslateResult =
  | { ok: true; text: string }
  | { ok: false; error: "unconfigured" | "unreachable" | "failed"; detail?: string };

const cache = new Map<string, string>();
const CACHE_MAX = 300;

export function translationCached(text: string, to: string): string | undefined {
  return cache.get(`${to}::${text}`);
}

/** Translate one line (`to`: "en" | "ar"). Cached per pair;
 *  failures are honest and never cached — the next ask may succeed. */
export async function translateText(text: string, to: "en" | "ar" = "en"): Promise<TranslateResult> {
  const key = `${to}::${text}`;
  const hit = cache.get(key);
  if (hit) return { ok: true, text: hit };
  try {
    const r = await fetch("/api/translate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text, to }),
    });
    if (r.status === 501) {
      const j = (await r.json().catch(() => ({}))) as { error?: string };
      return { ok: false, error: "unconfigured", detail: j.error };
    }
    if (!r.ok) {
      const j = (await r.json().catch(() => ({}))) as { error?: string };
      return { ok: false, error: "failed", detail: j.error ?? `HTTP ${r.status}` };
    }
    const j = (await r.json()) as { translatedText?: string };
    if (typeof j.translatedText !== "string") return { ok: false, error: "failed" };
    if (cache.size > CACHE_MAX) cache.clear();
    cache.set(key, j.translatedText);
    return { ok: true, text: j.translatedText };
  } catch {
    return { ok: false, error: "unreachable" };
  }
}

/** One honest probe — does the server hold a translation engine
 *  today? The UI's toggle speaks this truth on first use. */
export async function translationAvailable(): Promise<boolean> {
  try {
    const r = await fetch("/api/translate", { method: "GET" });
    if (!r.ok) return false;
    const j = (await r.json()) as { configured?: boolean };
    return !!j.configured;
  } catch {
    return false;
  }
}
