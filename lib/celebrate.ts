"use client";

/* ============================================================
   THE CELEBRATION ENGINE — one language of light for the
   whole platform. When something worth remembering happens,
   the app answers once, quietly, and offers the moment as a
   card worth keeping. Never queued noise: one celebration at
   a time; each key fires once, ever.
   ------------------------------------------------------------
   API:  celebrate({ key?, eyebrow, title, lines?, share? })
   HOST: <CelebrationHost /> mounted once at the app root.
   ============================================================ */

export type ShareSpec = {
  id: string; // card kind — becomes the link slug
  eyebrow: string;
  title: string;
  sub?: string;
  ar?: string;
  stat?: string;
  statLabel?: string;
};

export type CelebrationSpec = {
  key?: string; // dedupe — the same joy never repeats (ambient moments only)
  eyebrow: string;
  title: string;
  lines?: string[];
  actions?: { label: string; onClick: () => void; primary?: boolean }[]; // the moment's own next steps
  share?: ShareSpec; // if present, the moment becomes a card
};

type Listener = (spec: CelebrationSpec) => void;

const listeners = new Set<Listener>();

export function onCelebration(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function celebrate(spec: CelebrationSpec): void {
  if (typeof window === "undefined") return;
  if (spec.key) {
    try {
      const raw = localStorage.getItem("ibal.celebrations.v1");
      const seen = raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
      if (seen[spec.key]) return;
      seen[spec.key] = true;
      localStorage.setItem("ibal.celebrations.v1", JSON.stringify(seen));
    } catch {
      /* private mode — celebrate anyway; repetition is better than silence */
    }
  }
  chime();
  listeners.forEach((fn) => fn(spec));
}

/* ---- the option chime — two soft tones, only by permission ----
   The preference lives beside its siblings (ambient, motion) in
   ibal.state.v1; the engine reads it at the moment it fires. */
export function celebrationSoundEnabled(): boolean {
  try {
    const raw = localStorage.getItem("ibal.state.v1");
    if (!raw) return false;
    const s = JSON.parse(raw) as { celebrateSound?: boolean };
    return s.celebrateSound === true;
  } catch {
    return false;
  }
}

let audioCtx: AudioContext | null = null;

function chime(): void {
  if (!celebrationSoundEnabled()) return;
  try {
    const AC =
      window.AudioContext ??
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    audioCtx = audioCtx ?? new AC();
    const ctx = audioCtx;
    if (ctx.state === "suspended") void ctx.resume();
    const now = ctx.currentTime;
    [
      { f: 659.25, t: now }, // E5
      { f: 987.77, t: now + 0.18 }, // B5 — the answer tone
    ].forEach(({ f, t }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.06, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 1.2);
    });
  } catch {
    /* sound is a guest, never a dependency */
  }
}
