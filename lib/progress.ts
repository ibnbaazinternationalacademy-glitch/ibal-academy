/* ============================================================
   IBAL PROGRESS — the measure of a seeker.
   Points are called Nūr (light). They are counted, never
   invented: every source below is real state the user made.
   Levels are named after light, never after ranks or trophies.
   ------------------------------------------------------------
   Counted from: lessons, courses, the streak, certificates,
   achievements, the library kept, voices raised, circles joined.
   ============================================================ */

export type NurLevel = {
  at: number;
  name: string;
  ar: string;
  note: string;
};

export const NUR_LEVELS: NurLevel[] = [
  { at: 0, name: "A Kindled Spark", ar: "شعلة", note: "The first light" },
  { at: 150, name: "A Steady Lamp", ar: "سراج", note: "Night after night" },
  { at: 400, name: "A Lantern Held High", ar: "فانوس", note: "Others read by you" },
  { at: 900, name: "A Beacon", ar: "منارة", note: "Guiding the circle" },
  { at: 1600, name: "A Full Moon", ar: "بدر", note: "Light complete" },
];

export type ProgressSources = {
  lessonsDone: number;
  courses: number;
  streakDays: number;
  certificates: number;
  achievements: number;
  saved: number;
  posts: number;
  following: number;
};

/* the house rates — one honest arithmetic, shared by every screen */
const RATES = {
  lesson: 40,
  course: 20,
  streakDay: 15,
  certificate: 80,
  achievement: 30,
  saved: 8,
  post: 25,
  following: 4,
} as const;

export function nurFrom(s: ProgressSources): number {
  return (
    s.lessonsDone * RATES.lesson +
    s.courses * RATES.course +
    s.streakDays * RATES.streakDay +
    s.certificates * RATES.certificate +
    s.achievements * RATES.achievement +
    s.saved * RATES.saved +
    s.posts * RATES.post +
    s.following * RATES.following
  );
}

export function levelFor(points: number): {
  level: NurLevel;
  index: number;
  next: NurLevel | null;
  pct: number; // 0–100 toward the next threshold
  toNext: number;
} {
  let index = 0;
  for (let i = 0; i < NUR_LEVELS.length; i++) {
    if (points >= NUR_LEVELS[i].at) index = i;
  }
  const level = NUR_LEVELS[index];
  const next = index + 1 < NUR_LEVELS.length ? NUR_LEVELS[index + 1] : null;
  const span = next ? next.at - level.at : 1;
  const into = points - level.at;
  return {
    level,
    index,
    next,
    pct: next ? Math.min(100, Math.round((into / span) * 100)) : 100,
    toNext: next ? next.at - points : 0,
  };
}
