/* ============================================================
   THE SIMULATED HALL — a rehearsal room that is never a lie.

   PURPOSE: the owner asked for an interface designed for a
   500-viewer audience. The real platform's mesh carries a few
   dozen real hands at most today (see docs/SCALE.md), so the
   interface is built and proven against a SIMULATED audience —
   generated locally, in this module, in the viewer's own
   browser, clearly labelled "SIMULATED" at every surface where
   it appears.

   THE LAWS THIS MODULE OBEYS (they are not negotiable):
   1. Simulation lives ONLY in component state on the device
      that turned it on. It never touches the live bus, never
      crosses to another participant, never writes a row to the
      platform, never enters attendance, analytics, counts, or
      the recorded history of any evening.
   2. Every simulated viewer is marked sim: true. Any UI that
      renders them says SIMULATED. A real viewer count never
      includes them; the room's own counters keep separate
      honest numbers.
   3. The simulation exists so the interface can be tested at
      scale — it is a harness, not an illusion. When it is on,
      the room wears its banner; when it is off, no trace of it
      remains anywhere.
   ============================================================ */

/* the country spread — the real audience of this platform is the
   ummah across West Africa and beyond; the simulation spreads
   its crowd the same way the world's Muslims actually spread,
   so the layout work is honest work. Weights are rough shares,
   not statistics. */
const SIM_COUNTRY_SPREAD: { cc: string; w: number }[] = [
  { cc: "NG", w: 30 },
  { cc: "GH", w: 8 },
  { cc: "SN", w: 5 },
  { cc: "ML", w: 4 },
  { cc: "NE", w: 4 },
  { cc: "BF", w: 3 },
  { cc: "CI", w: 3 },
  { cc: "GN", w: 3 },
  { cc: "CM", w: 3 },
  { cc: "EG", w: 5 },
  { cc: "SA", w: 5 },
  { cc: "AE", w: 3 },
  { cc: "GB", w: 4 },
  { cc: "US", w: 4 },
  { cc: "PK", w: 4 },
  { cc: "IN", w: 3 },
  { cc: "ID", w: 3 },
  { cc: "MY", w: 2 },
  { cc: "TR", w: 2 },
  { cc: "BD", w: 2 },
];

/* a plain pool of given and family names used across the
   simulated crowd — realistic enough to test name layout, never
   claiming to be a real person. */
const SIM_NAMES_A = ["Aisha", "Fatima", "Maryam", "Khadija", "Zainab", "Amina", "Hafsa", "Sumayya", "Nana", "Asmau", "Maimuna", "Halima", "Yakubu", "Musa", "Ibrahim", "Isa", "Yusuf", "Idris", "Salihu", "Abubakar", "Umar", "Aliyu", "Hamza", "Sulaiman", "Tijjani", "Bello", "Adamu", "Danjuma", "Emeka", "Chidi", "Adeola", "Funmilayo", "Chinwe", "Amadou", "Fatou", "Moussa", "Ibrahim", "Omar", "Hasan", "Zaid"];
const SIM_NAMES_B = ["Bello", "Sani", "Abdullahi", "Muhammad", "Lawal", "Garba", "Yusuf", "Sadiq", "Idris", "Salihu", "Umar", "Ali", "Hussain", "Musa", "Adam", "Nurudeen", "Ajayi", "Okonkwo", "Diallo", "Traore", "Camara", "Mensah", "Osei", "Boateng", "Hassan", "Rahman", "Karim", "Bashir", "Tijani", "Jibril"];

export type SimViewer = {
  id: string;
  name: string;
  cc: string;
  sim: true;
};

export type SimComment = {
  id: string;
  who: string;         // SimViewer id
  name: string;
  cc: string;
  text: string;
  at: number;
  sim: true;
};

export type SimSnapshot = {
  running: boolean;
  total: number;            // the simulated crowd's size right now
  viewers: SimViewer[];     // capped sample for panels (never all 500 in the DOM)
  countries: { cc: string; n: number }[]; // the simulated geography
  comment: SimComment | null;  // the newest simulated word (one at a time)
  reaction: string | null;     // the crowd's latest rising word, or none
  tick: number;                 // monotone beat — effects key on it, not on values
  joinedAt: number[];
  leftAt: number[];
};

export const SIM_EMPTY: SimSnapshot = {
  running: false, total: 0, viewers: [], countries: [], comment: null, reaction: null, tick: 0, joinedAt: [], leftAt: [],
};

export const SIM_MIN = 50;
export const SIM_MAX = 500;
export const SIM_ALLOWED = [100, 250, 500] as const;
export type SimSize = (typeof SIM_ALLOWED)[number];

/* ---- deterministic core (unit-tested) ------------------------ */

/* a tiny xorshift — deterministic per seed so a test can assert
   the same crowd twice, and the demo can be replayed */
export function simRng(seed: number): () => number {
  let s = seed >>> 0 || 0x9e3779b9;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 0xffffffff;
  };
}

export function clampSimSize(n: number): SimSize | null {
  const found = SIM_ALLOWED.find((a) => a === n);
  return found ?? null;
}

/* build the crowd: n hands spread over the world, ids stable per seed */
export function buildSimAudience(n: number, seed = 7): SimViewer[] {
  const rng = simRng(seed);
  const total = Math.max(SIM_MIN, Math.min(SIM_MAX, Math.round(n)));
  const pool: { cc: string; w: number }[] = [];
  for (const c of SIM_COUNTRY_SPREAD) for (let i = 0; i < c.w; i++) pool.push(c);
  const out: SimViewer[] = [];
  for (let i = 0; i < total; i++) {
    const a = SIM_NAMES_A[Math.floor(rng() * SIM_NAMES_A.length)];
    const b = SIM_NAMES_B[Math.floor(rng() * SIM_NAMES_B.length)];
    const cc = pool[Math.floor(rng() * pool.length)].cc;
    out.push({ id: `sim-${seed}-${i}`, name: `${a} ${b}`, cc, sim: true });
  }
  return out;
}

/* the simulated geography — aggregated the same honest way as
   the real one (lib/countries.aggregateCountries can render it) */
export function simCountries(viewers: SimViewer[]): { cc: string; n: number }[] {
  const m = new Map<string, number>();
  for (const v of viewers) m.set(v.cc, (m.get(v.cc) ?? 0) + 1);
  return [...m.entries()].map(([cc, n]) => ({ cc, n })).sort((a, b) => b.n - a.n || a.cc.localeCompare(b.cc));
}

const SIM_LINES = [
  "Mashā'Allāh, this benefits us",
  "May Allāh reward the teacher",
  "The recitation is beautiful",
  "Amīn to that du'ā",
  "Greetings from us, we are listening",
  "Can we have this topic again next week?",
  "The sound is clear tonight",
  "This is exactly what I needed today",
  "Alhamdulillāh for this gathering",
  "Please pray for my family",
  "The explanation of the āyah is clear",
  "We are many here tonight, alhamdulillāh",
  "Jazākum Allāhu khayran",
  "The Arabic breakdown helps me so much",
  "Sharing this with my study circle",
];

/* one simulated tick: a few joins, a few leaves, sometimes a word,
   sometimes a reaction. The crowd breathes around the target size
   but never exceeds SIM_MAX and never empties. */
export function simTick(
  crowd: SimViewer[],
  target: number,
  rng: () => number,
  now = Date.now(),
): { crowd: SimViewer[]; joined: number[]; left: number[]; comment: SimComment | null; reaction: string | null } {
  const joined: number[] = [];
  const left: number[] = [];
  const next = crowd.slice();
  /* a small drift: 0-3 joins, 0-2 leaves, keeping near the target */
  const dj = Math.floor(rng() * 4) - (crowd.length > target ? 1 : 0);
  const dl = Math.floor(rng() * 3) - (crowd.length < target ? 1 : 0);
  for (let i = 0; i < Math.max(0, dj); i++) {
    if (next.length >= SIM_MAX) break;
    const a = SIM_NAMES_A[Math.floor(rng() * SIM_NAMES_A.length)];
    const b = SIM_NAMES_B[Math.floor(rng() * SIM_NAMES_B.length)];
    const cc = SIM_COUNTRY_SPREAD[Math.floor(rng() * SIM_COUNTRY_SPREAD.length)].cc;
    const v: SimViewer = { id: `sim-${now}-${Math.floor(rng() * 1e9)}`, name: `${a} ${b}`, cc, sim: true };
    next.push(v);
    joined.push(next.length);
  }
  for (let i = 0; i < Math.max(0, dl); i++) {
    if (next.length <= SIM_MIN) break;
    const idx = Math.floor(rng() * next.length);
    left.push(next.length);
    next.splice(idx, 1);
  }
  let comment: SimComment | null = null;
  if (rng() < 0.45 && next.length) {
    const v = next[Math.floor(rng() * next.length)];
    comment = {
      id: `simc-${now}-${Math.floor(rng() * 1e6)}`,
      who: v.id, name: v.name, cc: v.cc,
      text: SIM_LINES[Math.floor(rng() * SIM_LINES.length)],
      at: now, sim: true,
    };
  }
  /* sometimes the crowd loves the teaching — a reaction rises, the
     same four words the real room uses */
  let reaction: string | null = null;
  if (rng() < 0.4) {
    reaction = ["loved", "amin", "beneficial", "beautiful"][Math.floor(rng() * 4)];
  }
  return { crowd: next, joined, left, comment, reaction };
}

/* ---- the browser-side engine (no React — testable, mountable) -
   One interval, one subscribe list. start() replaces any running
   crowd; stop() returns to SIM_EMPTY. It is deliberately separate
   from the bus so a slip here can never touch a real room. */

type Listener = (s: SimSnapshot) => void;

class SimEngine {
  private snap: SimSnapshot = SIM_EMPTY;
  private ls = new Set<Listener>();
  private timer: ReturnType<typeof setInterval> | null = null;
  private rng = simRng(Date.now() & 0xffffffff);
  private crowd: SimViewer[] = [];
  private target = 0;
  private lastComment: SimComment | null = null;
  private lastReaction: string | null = null;
  private beat = 0;

  subscribe(fn: Listener): () => void {
    this.ls.add(fn);
    fn(this.snapshot());
    return () => this.ls.delete(fn);
  }

  snapshot(): SimSnapshot {
    return this.snap;
  }

  private emit() {
    this.snap = {
      running: !!this.timer,
      total: this.crowd.length,
      viewers: this.crowd.slice(0, 60),
      countries: simCountries(this.crowd),
      comment: this.lastComment,
      reaction: this.lastReaction,
      tick: ++this.beat,
      joinedAt: [],
      leftAt: [],
    };
    for (const fn of this.ls) fn(this.snap);
  }

  start(size: number) {
    const clamped = clampSimSize(size);
    if (!clamped) return;
    this.stop();
    this.target = clamped;
    this.crowd = buildSimAudience(clamped, Date.now() & 0xffff);
    this.rng = simRng((Date.now() ^ (clamped * 7919)) >>> 0);
    this.lastComment = null;
    this.lastReaction = null;
    this.timer = setInterval(() => {
      const t = simTick(this.crowd, this.target, this.rng);
      this.crowd = t.crowd;
      if (t.comment) this.lastComment = t.comment;
      this.lastReaction = t.reaction;
      this.emit();
    }, 2200);
    this.emit();
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.crowd = [];
    this.target = 0;
    this.lastComment = null;
    this.snap = SIM_EMPTY;
    for (const fn of this.ls) fn(this.snap);
  }
}

/* one engine per browser tab — the simulation is this device's
   own rehearsal, never a shared illusion */
export const liveSim = typeof window === "undefined" ? null : new SimEngine();
