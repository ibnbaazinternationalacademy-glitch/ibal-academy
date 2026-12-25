"use client";

/* ============================================================
   THE HALL'S EAR — noise and spam filtering for live comments.

   A live hall's words must stay readable: junk, gibberish,
   flooding and abuse are cleaned before they reach any screen.
   The filter is deterministic — every rule is stated here, no
   invented model behind it — and it runs twice: on the way out
   (the sender is told why a word was refused) and on the way in
   (a message that arrives already dirty is cleaned or dropped).
   ============================================================ */

/* words the hall does not carry — a short, plainly abusive core.
   Matching is whole-word and case-folded; the list stays small
   on purpose: it refuses real abuse, not dialect. */
const ABUSIVE = [
  "fuck", "fuk", "fking", "shit", "sh1t", "bitch", "bastard", "asshole",
  "dickhead", "whore", "slut", "retard", "kafir", "nigger", "faggot",
];

export type FilterVerdict = {
  ok: boolean;          // the word may enter the hall
  text: string;         // the cleaned form (empty when refused)
  reason?: "abusive" | "spam" | "flood";
};

/* the flood memory — the same words repeated rapidly from one hand.
   Lives here so both the sender's own check and the incoming leg
   share one truth. */
const floodLog = new Map<string, { text: string; at: number; n: number }>();
const FLOOD_WINDOW_MS = 15000;
const FLOOD_MAX_SAME = 3;

function floodCheck(senderId: string, text: string, now: number): boolean {
  const key = senderId || "unknown";
  const prev = floodLog.get(key);
  if (!prev || now - prev.at > FLOOD_WINDOW_MS) {
    floodLog.set(key, { text, at: now, n: 1 });
    return false;
  }
  if (prev.text !== text) {
    floodLog.set(key, { text, at: now, n: 1 });
    return false;
  }
  prev.n += 1;
  prev.at = now;
  return prev.n > FLOOD_MAX_SAME;
}

/* one sweep of housekeeping so the map can never grow unbounded */
function sweepFlood(now: number) {
  for (const [k, v] of floodLog) if (now - v.at > FLOOD_WINDOW_MS) floodLog.delete(k);
}

const MAX_LEN = 280;
const EMOJI_RE = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu;
/* the marketplace gates — the stage is not a billboard */
const URL_RE = /\b(?:https?:\/\/|www\.)\S+|\b\S+\.(?:com|net|org|io|xyz|ru|link|me|tv)\b(?:\/\S*)?/i;
const HANDLE_SPAM_RE = /@\s?everyone|@\s?here|t\.me\/|wa\.me\/|bit\.ly|tinyurl/i;
const CONTACT_RE = /(?:\+?\d[\d\s\-()]{7,}\d)/;
const CRYPTO_RE = /\b(?:pump|airdrop|giveaway|profit|double your|binary|forex)\b.{0,24}\b(?:crypto|btc|bitcoin|usdt|eth|trading|forex)\b/i;

/* the gibberish test — a long token with no vowels at all is noise,
   as is a single token repeated to the length cap, and a consonant
   wall is not speech in any tongue */
function looksLikeGibberish(words: string[]): boolean {
  const long = words.filter((w) => w.length >= 8);
  if (!long.length) return false;
  let noise = 0;
  for (const w of long) {
    if (!/[aeiouáéíóúàèìòù]/i.test(w)) noise += 1;
    else if (/^(.)\1+$/.test(w)) noise += 1;
    else if (/[bcdfghjklmnpqrstvwxz]{7,}/i.test(w)) noise += 1;
  }
  /* one noisy token among real speech is a typo; all noise is spam */
  return noise === long.length;
}

export function filterComment(raw: string, senderId = ""): FilterVerdict {
  const now = Date.now();
  sweepFlood(now);

  let t = raw.normalize("NFKC");
  /* control characters and zero-width tricks leave first */
  t = t.replace(/[\u0000-\u0008\u000B-\u001F\u007F\u200B-\u200F\u2060\uFEFF]/g, "");
  t = t.replace(/\s+/g, " ").trim();
  if (!t) return { ok: false, text: "", reason: "spam" };

  /* links and contact spam — refused, not lowered: the hall's words
     must never become a billboard */
  if (URL_RE.test(t)) return { ok: false, text: "", reason: "spam" };
  if (HANDLE_SPAM_RE.test(t)) return { ok: false, text: "", reason: "spam" };
  if (CONTACT_RE.test(t)) return { ok: false, text: "", reason: "spam" };
  if (CRYPTO_RE.test(t)) return { ok: false, text: "", reason: "spam" };

  /* abuse — refused outright, the sender's words never enter */
  const lower = t.toLowerCase();
  for (const w of ABUSIVE) {
    if (new RegExp(`(^|[^a-z])${w}([^a-z]|$)`, "i").test(lower)) {
      return { ok: false, text: "", reason: "abusive" };
    }
  }

  /* flood — the same hand repeating the same words rapidly */
  if (floodCheck(senderId, t, now)) {
    return { ok: false, text: "", reason: "flood" };
  }

  /* the shouting rule — mostly-caps speech is lowered, never refused */
  const letters = t.replace(/[^a-zA-Z]/g, "");
  if (letters.length >= 18 && letters.length === (t.match(/[A-Z]/g)?.length ?? 0)) {
    t = t.toLowerCase();
  } else if (letters.length >= 12 && (t.match(/[A-Z]/g)?.length ?? 0) / letters.length > 0.8) {
    t = t.toLowerCase();
  }

  /* character runs — "aaaaaa" calms to "aaa", words never truncate mid-letter */
  t = t.replace(/(.)\1{4,}/g, "$1$1$1");
  /* repeated words — "salaam salaam salaam salaam" keeps two */
  t = t.replace(/\b(\S+)(\s+\1\b){2,}/gi, "$1 $1");

  /* emoji floods — eight is expression, forty is wallpaper */
  const emoji = t.match(EMOJI_RE) ?? [];
  if (emoji.length > 8) {
    let seen = 0;
    t = t.replace(EMOJI_RE, (m) => (seen++ < 8 ? m : ""));
    t = t.replace(/\s+/g, " ").trim();
  }

  if (t.length > MAX_LEN) t = t.slice(0, MAX_LEN).replace(/\s+\S*$/, "") + "…";

  /* gibberish — long vowel-less tokens that carry no speech at all */
  const words = t.split(" ");
  if (words.length >= 3 && looksLikeGibberish(words.map((w) => w.replace(/[^a-zA-Z]/g, "")).filter(Boolean))) {
    return { ok: false, text: "", reason: "spam" };
  }

  if (!t.trim()) return { ok: false, text: "", reason: "spam" };
  return { ok: true, text: t };
}

/* the human sentence for a refusal — the sender is told why */
export function filterRefusal(reason: FilterVerdict["reason"]): string {
  if (reason === "abusive") return "The hall does not carry those words — say it another way";
  if (reason === "flood") return "The same words arrived too fast — a breath, then speak again";
  return "That word looked like noise to the hall — say it another way";
}

/* the floating layer's feed — the newest words that pass the gate,
   newest first in, oldest out, clamped to a small count */
export function filterComments<T extends { id: string; who: string; name: string; text: string; deleted?: boolean }>(
  msgs: T[],
  max = 6,
): T[] {
  const out: T[] = [];
  for (let i = msgs.length - 1; i >= 0 && out.length < max; i--) {
    const m = msgs[i];
    if (m.deleted) continue;
    const v = filterComment(m.text, m.who);
    if (!v.ok) continue;
    out.unshift({ ...m, text: v.text });
  }
  return out;
}
