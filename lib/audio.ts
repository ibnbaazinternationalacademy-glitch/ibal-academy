"use client";

/* ============================================================
   THE IBAL SOUND — a designed identity, not a soundboard.

   Every tone here is synthesized on the device: no assets,
   no downloads, one voice across the whole platform. The
   recipes are drawn from the same grammar as the motion
   system — brief, quiet, rising. A sound in IBAL should feel
   like light arriving, never like a machine speaking.

   LAW OF THE GUEST: audio may only begin after the hand has
   touched the page (the browser's own autoplay law); a muted
   category never fires; a suspended context is resumed, not
   dropped; and every failure is silent — sound is a guest,
   never a dependency.
   ============================================================ */

export type SoundCategory = "system" | "learning" | "live" | "notify";

export type SoundPrefs = {
  master: boolean;
  system: boolean;
  learning: boolean;
  live: boolean;
  notify: boolean;
  /* the interface stills itself at the five hours — the sun's own
     position (lib/daylight) decides when, for the city the Tools
     room holds (Lagos by default) */
  prayerQuiet: boolean;
  /* the bell's own rest: 21:00 → fajr, the items still land, the
     sound does not — nobody disturbs the night */
  restHours: boolean;
  /* Noor's spoken answers — her completed answers are read aloud
     as they arrive (the browser's own voice; READ ALOUD stays
     beside every answer) */
  voice: boolean;
};

export const DEFAULT_SOUND_PREFS: SoundPrefs = {
  master: true,
  system: true,
  learning: true,
  live: true,
  notify: true,
  prayerQuiet: true,
  restHours: false,
  voice: false,
};

type Note = { f: number; t: number; d?: number; g?: number; type?: OscillatorType };

/* ---- the recipes — one voice, many moments --------------------- */

const RECIPES: Record<string, { cat: SoundCategory; notes: Note[] }> = {
  /* the system awakening — a low warmth rising to a clear fifth */
  "app.open": {
    cat: "system",
    notes: [
      { f: 196.0, t: 0.0, d: 1.4, g: 0.05, type: "sine" }, // G3 — the floor
      { f: 392.0, t: 0.16, d: 1.0, g: 0.035, type: "sine" }, // G4 — the lamp
      { f: 587.33, t: 0.34, d: 1.2, g: 0.028, type: "sine" }, // D5 — the answer
    ],
  },
  /* navigation — one grain of light, gone before it lands */
  nav: { cat: "system", notes: [{ f: 880.0, t: 0.0, d: 0.09, g: 0.016, type: "sine" }] },
  /* a tab crossed — two grains, a small step */
  tab: {
    cat: "system",
    notes: [
      { f: 740.0, t: 0.0, d: 0.08, g: 0.015 },
      { f: 987.77, t: 0.055, d: 0.1, g: 0.013 },
    ],
  },
  /* theme changed — the room re-lights itself */
  theme: {
    cat: "system",
    notes: [
      { f: 523.25, t: 0.0, d: 0.5, g: 0.03 },
      { f: 783.99, t: 0.09, d: 0.6, g: 0.022 },
    ],
  },
  /* Noor opens — an intelligence waking, two soft partials */
  noor: {
    cat: "system",
    notes: [
      { f: 440.0, t: 0.0, d: 0.7, g: 0.03, type: "sine" },
      { f: 660.0, t: 0.1, d: 0.8, g: 0.02, type: "triangle" },
      { f: 1108.73, t: 0.22, d: 0.5, g: 0.012 },
    ],
  },
  /* the terminal — a machine acknowledging, precisely */
  terminal: {
    cat: "system",
    notes: [
      { f: 329.63, t: 0.0, d: 0.12, g: 0.03, type: "square" },
      { f: 659.25, t: 0.09, d: 0.14, g: 0.022, type: "square" },
    ],
  },
  /* lesson completed — a chord that closes like a book */
  "lesson.done": {
    cat: "learning",
    notes: [
      { f: 523.25, t: 0.0, d: 0.9, g: 0.04 }, // C5
      { f: 659.25, t: 0.12, d: 0.9, g: 0.033 }, // E5
      { f: 783.99, t: 0.24, d: 1.2, g: 0.028 }, // G5 — the resting chord
    ],
  },
  /* achievement — the would-be fanfare, quieted to a rising third */
  achievement: {
    cat: "learning",
    notes: [
      { f: 659.25, t: 0.0, d: 0.4, g: 0.035 },
      { f: 830.61, t: 0.12, d: 0.5, g: 0.03 },
      { f: 987.77, t: 0.26, d: 0.9, g: 0.032 },
    ],
  },
  /* quiz answered right — one clean confirmation */
  "quiz.right": {
    cat: "learning",
    notes: [
      { f: 587.33, t: 0.0, d: 0.22, g: 0.03 },
      { f: 880.0, t: 0.09, d: 0.3, g: 0.024 },
    ],
  },
  /* quiz missed — a low word, without scolding */
  "quiz.miss": {
    cat: "learning",
    notes: [
      { f: 277.18, t: 0.0, d: 0.35, g: 0.03 }, // C#4 — a half-step below home
      { f: 233.08, t: 0.14, d: 0.4, g: 0.022 }, // Bb3 — the honest settle
    ],
  },
  /* joining a live room — the door of the halaqah opening */
  "live.join": {
    cat: "live",
    notes: [
      { f: 349.23, t: 0.0, d: 0.5, g: 0.03 },
      { f: 523.25, t: 0.12, d: 0.6, g: 0.026 },
    ],
  },
  /* microphone on/off — the smallest click, doubled for off */
  "live.mic": { cat: "live", notes: [{ f: 660.0, t: 0.0, d: 0.07, g: 0.02, type: "triangle" }] },
  "live.mic.off": {
    cat: "live",
    notes: [
      { f: 660.0, t: 0.0, d: 0.06, g: 0.016, type: "triangle" },
      { f: 440.0, t: 0.06, d: 0.08, g: 0.016, type: "triangle" },
    ],
  },
  /* hand raised — a courteous ask */
  "live.hand": {
    cat: "live",
    notes: [
      { f: 740.0, t: 0.0, d: 0.14, g: 0.024 },
      { f: 987.77, t: 0.1, d: 0.2, g: 0.02 },
    ],
  },
  /* the class begins — the room settles */
  "live.start": {
    cat: "live",
    notes: [
      { f: 261.63, t: 0.0, d: 0.8, g: 0.035 },
      { f: 392.0, t: 0.14, d: 0.9, g: 0.03 },
      { f: 523.25, t: 0.3, d: 1.1, g: 0.024 },
    ],
  },
  /* a notification — two grains, distinct from navigation */
  notif: {
    cat: "notify",
    notes: [
      { f: 987.77, t: 0.0, d: 0.16, g: 0.022 },
      { f: 1318.51, t: 0.08, d: 0.22, g: 0.016 },
    ],
  },
  /* a reaction — warmth, one partial */
  like: { cat: "notify", notes: [{ f: 587.33, t: 0.0, d: 0.18, g: 0.02, type: "triangle" }] },
  /* a message sent — the letter leaving the hand */
  "msg.sent": {
    cat: "notify",
    notes: [
      { f: 523.25, t: 0.0, d: 0.1, g: 0.018 },
      { f: 1046.5, t: 0.06, d: 0.14, g: 0.014 },
    ],
  },
};

/* ---- the engine ------------------------------------------------- */

let ctx: AudioContext | null = null;
let prefs: SoundPrefs = { ...DEFAULT_SOUND_PREFS };
let gestureBound = false;
let gestureSeen = false;
let pendingOpen = false;

/** The store (or any host) pushes the live preferences here. */
export function setSoundPrefs(p: SoundPrefs): void {
  prefs = p;
}

/* ---- PRAYER-TIME QUIET — the sun decides, honestly ----------------
   The five hours (fajr, dhuhr, asr, maghrib, isha) are computed
   from the sun's own position for the city the Tools room holds
   (Lagos — the platform's home region — until a hand chooses one).
   Within ±10 minutes of any hour, every tone rests; the interface
   itself never dims, only the sound. */
const PRAYER_CITY_KEY = "ibal.tools.city.v1";
const PRAYER_WINDOW_MIN = 10;

async function prayerCity(): Promise<{ lat: number; lng: number }> {
  const LAGOS = { lat: 6.45, lng: 3.39 };
  try {
    const raw = localStorage.getItem(PRAYER_CITY_KEY);
    if (!raw) return LAGOS;
    const { sunTimes, CITIES } = await import("@/lib/daylight");
    void sunTimes;
    const idx = Number(raw);
    const city = CITIES[Number.isFinite(idx) ? idx : 0];
    return city ? { lat: city.lat, lng: city.lng } : LAGOS;
  } catch {
    return LAGOS;
  }
}

let quietCache: { key: string; quiet: boolean } | null = null;
let restCache: { key: string; active: boolean } | null = null;

/* ---- THE BELL'S OWN REST — 21:00 → fajr ---------------------------
   The night's edge is the fajr hour for the same city; between it
   and 21:00 the bell stays silent (its items still land). The
   window is cached per hour, like the prayer quiet. */
export function restHoursActive(): boolean {
  const now = new Date();
  const key = hourKey();
  if (restCache && restCache.key === key) return restCache.active;
  void (async () => {
    let active = false;
    try {
      const { sunTimes } = await import("@/lib/daylight");
      const { lat, lng } = await prayerCity();
      const t = sunTimes(now, lat, lng);
      const h = now.getHours() + now.getMinutes() / 60;
      const fajrH = t.fajr.getHours() + t.fajr.getMinutes() / 60;
      active = h >= 21 || h < fajrH;
    } catch {
      active = false;
    }
    restCache = { key, active };
  })();
  return restCache ? restCache.active : false;
}

async function inPrayerWindow(): Promise<boolean> {
  const now = new Date();
  const key = hourKey();
  if (quietCache && quietCache.key === key) return quietCache.quiet;
  let quiet = false;
  try {
    const { sunTimes } = await import("@/lib/daylight");
    const { lat, lng } = await prayerCity();
    const t = sunTimes(now, lat, lng);
    const minutes = (d: Date) => Math.abs(now.getTime() - d.getTime()) / 60000;
    quiet = [t.fajr, t.noon, t.asr, t.sunset, t.isha].some((h) => minutes(h) <= PRAYER_WINDOW_MIN);
  } catch {
    quiet = false; /* the sun did not answer — the tones continue */
  }
  quietCache = { key, quiet };
  prayerWindowWarm = { key, quiet };
  return quiet;
}

function context(): AudioContext | null {
  try {
    const AC =
      window.AudioContext ??
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = ctx ?? new AC();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx.state === "suspended" ? ctx : ctx; // resume is async; schedule anyway
  } catch {
    return null;
  }
}

function allowed(cat: SoundCategory): boolean {
  if (!prefs.master) return false;
  if (!prefs[cat]) return false;
  if (prefs.prayerQuiet && prayerWindowSync()) return false; /* the five hours hold every tone */
  return true;
}

/* the synchronous face of the quiet window — the sun's computation
   is cached per hour; the first play of a new hour computes it. The
   dynamic import makes play() async-incompatible, so the window is
   warmed on boot (warmPrayerWindow) and re-checked from cache. */
let prayerWindowWarm = { key: "", quiet: false };

export function warmPrayerWindow(): void {
  if (typeof window === "undefined") return;
  void inPrayerWindow().then((quiet) => {
    prayerWindowWarm = { key: hourKey(), quiet };
  }).catch(() => { /* the sun did not answer — the tones continue */ });
}

function hourKey(): string {
  const now = new Date();
  return `${now.toDateString()}|${now.getHours()}`;
}

function prayerWindowSync(): boolean {
  const key = hourKey();
  if (prayerWindowWarm.key === key) return prayerWindowWarm.quiet;
  /* the hour turned — recompute for the new hour (async, applies from
     the next check); the previous hour's answer stands for now */
  void warmPrayerWindow();
  return prayerWindowWarm.key ? prayerWindowWarm.quiet : false;
}

function render(recipe: { notes: Note[] }): void {
  const c = context();
  if (!c) return;
  const now = c.currentTime + 0.01;
  const master = c.createGain();
  master.gain.value = 1;
  master.connect(c.destination);
  for (const n of recipe.notes) {
    const osc = c.createOscillator();
    const gain = c.createGain();
    const t = now + n.t;
    const dur = n.d ?? 0.2;
    const peak = n.g ?? 0.02;
    osc.type = n.type ?? "sine";
    osc.frequency.value = n.f;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(peak, t + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }
}

/**
 * Play one moment of the identity. Silent unless the category is
 * enabled and the hand has already touched the page (autoplay law).
 * The startup tone queues itself for the first gesture.
 */
export function play(sound: keyof typeof RECIPES | "app.open"): void {
  if (typeof window === "undefined") return;
  const recipe = RECIPES[sound];
  if (!recipe) return;
  if (!allowed(recipe.cat)) return;
  if (sound === "app.open") {
    if (!gestureSeen) {
      pendingOpen = true;
      return; // the awakening waits for the hand
    }
  }
  render(recipe);
}

/** Bind the first-gesture listener once — after it, queued tones resolve. */
export function bindFirstGesture(): void {
  if (gestureBound || typeof window === "undefined") return;
  gestureBound = true;
  const resolve = () => {
    if (gestureSeen) return;
    gestureSeen = true;
    window.removeEventListener("pointerdown", resolve);
    window.removeEventListener("keydown", resolve);
    if (pendingOpen && allowed("system")) render(RECIPES["app.open"]);
    pendingOpen = false;
  };
  window.addEventListener("pointerdown", resolve);
  window.addEventListener("keydown", resolve);
}
