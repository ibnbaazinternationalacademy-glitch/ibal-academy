/* ============================================================
   IBAL — the world. One source of truth for every screen.

   THE HONESTY LAW OF THIS FILE (the production contract):
   - THE PLATFORM CARRIES NO FABRICATED DATA. The catalog is
     empty until real teachers publish real courses; the
     circle is quiet until real hands write; the schedule is
     bare until real gatherings are hosted. An empty state is
     the honest state — a seeded one is a lie.
   - Nothing in this file may assert personal state. Progress,
     enrollments, completions, reactions, comments, messages
     and presence belong to the account and live in the store
     (and, behind it, the server).
   - No fabricated metrics, no invented people, no seeded
     engagement, no pretend analytics.
   - The two real things this file may carry: the platform's
     UI vocabulary (categories, sticker phrases, achievement
     definitions, invite copy the user edits before sending)
     and TODAY'S SEMINAR — the one real scheduled event, with
     its own true start time.
   - Qurʾānic text is reproduced accurately; classical sources
     are named only where tradition itself names them.
   ============================================================ */

export type Person = {
  id: string;
  initials: string;
  name: string;
  ar: string;
  title: string;
  verified: boolean;
};

export type QuizQ = { q: string; options: string[]; correct: number; why: string };
export type Post = {
  id: string; author: string; day: string; body: string;
  tag?: string;
  media?: { kind: "art" | "audio" | "verse" | "photo"; seed: string; label?: string; ar?: string; src?: string; credit?: string; vaultKey?: string; deviceLocal?: boolean };
  lessonRef?: string;
  authorId?: string;
};
export type Group = {
  id: string; name: string; ar: string; host: string; kind: "Interest" | "Class" | "Institution"; about: string;
};
export type LibItem = {
  id: string; title: string; author: string; kind: "Book" | "Research" | "Article" | "PDF" | "Audio";
  meta: string; seed: string;
};

/* ---- the platform's roster -----------------------------------
   The roster is the SERVER'S, not a file's. Real hands arrive
   through real signup; the store fills this table from the
   cloud. An empty roster is the honest launch posture. */
export const PEOPLE: Record<string, Person> = {};

/* ---- courses ------------------------------------------------- */
/* The catalog is empty until a real teacher publishes a real
   course. The Learn pillar shows its honest empty state. */

export type Course = {
  id: string;
  title: string;
  ar: string;
  teacher: string;
  category: string;
  lessonsCount: number;
  lessonMin: number;
  level: string;
  lang: string;
  about: string;
};

export const CATEGORIES = ["All", "Tafsīr", "Qurʾān", "Arabic", "Fiqh", "Sīrah", "ʿAqīdah", "Ḥadīth", "Research"];

export const COURSES: Course[] = [];

export const COURSE_COVERS: Record<string, string> = {};

/* the lesson list of a course belongs to the course's own real
   record — none exists yet */
export type Lesson = { id: string; n: number; title: string; min: number };
export const MULK_LESSONS: Lesson[] = [];

export const INSTITUTION_BANNER = "";

/* ---- community -----------------------------------------------
   The circle holds only real words from real hands. No seeded
   voices, no sample posts. */
export const POSTS: Post[] = [];

/* ---- live ---------------------------------------------------- */

export type LiveSession = {
  id: string; title: string; teacher: string; hostName?: string; when: string;
  status: "soon" | "later"; room: string;
  note: string;
};

/* The platform's REAL schedule: today's launch seminar — the
   one event actually happening. No room pretends to be running:
   a room is LIVE only when a real host opens it — that state
   lives in lib/liveBus, measured, never declared here. */
function todayAt(hour: number): number {
  const d = new Date();
  d.setHours(hour, 0, 0, 0);
  return d.getTime();
}

export const LIVE: LiveSession[] = [
  {
    id: "seminar",
    title: "The Light of Understanding — Launch Seminar",
    teacher: "host",
    hostName: "The Seminar Hosts",
    when: "Today · 19:00",
    status: "soon",
    room: "Main Hall",
    note: "One evening, three teachers, one room — the seminar that opens IBAL to everyone. Live halaqah, a walk through the platform, and questions from the floor.",
  },
];

/* ---- host platform: scheduled events -------------------------
   Real events only. The host desk reads the same truth the
   schedule does. */

export type HostEvent = {
  id: string;
  title: string;
  host: string;
  hostName?: string;
  room: string;
  when: string;
  startsIn: number;
  audience: "everyone" | "institution" | "followers";
  note: string;
};

export const HOST_EVENTS: HostEvent[] = [];

/* ---- messaging ------------------------------------------------ */

export type MsgKind =
  | "text" | "voice" | "image" | "doc" | "sticker" | "system"
  | "video" | "poll" | "quiz" | "summary" | "celebrate";

export type PollOption = { id: string; label: string; votes: number };

export type Msg = {
  id: string;
  who: string;
  kind: MsgKind;
  text: string;
  at: string;
  dur?: number;
  summary?: string;
  doc?: { name: string; size: string };
  video?: { label: string; dur: string; note: string };
  poll?: { q: string; options: PollOption[]; myVote?: string | null; closed?: boolean };
  quiz?: { q: string; options: string[]; answer: number; my?: number | null; note: string };
  summaryOf?: string;
  points?: string[];
  celebrate?: { icon: "sparkles" | "flame" | "moon" | "cap" | "users"; head: string; note: string };
  reactions?: Partial<Record<"loved" | "amin" | "beneficial" | "beautiful", number>>;
  replyTo?: { who: string; text: string };
  receipt?: "sent" | "delivered" | "read";
  mentions?: string[];
  pinned?: boolean;
  stickerAr?: string;
  forwarded?: boolean;
  media?: {
    key: string;
    mime: string;
    name: string;
    size: number;
    dur?: number;
    w?: number; h?: number;
  };
};

export type Conversation = {
  id: string;
  kind: "dm" | "group" | "classroom" | "institution" | "live";
  title: string;
  ar?: string;
  who?: string;
  members?: number;
  online?: boolean;
  muted?: boolean;
  unread?: number;
  preview: string;
  at: string;
  typing?: string;
  archived?: boolean;
  live?: { room: string; audience: number };
  messages: Msg[];
};

/* sticker phrases — the platform's own UI vocabulary */
export const STICKERS = [
  { id: "salam", ar: "السَّلَامُ عَلَيْكُم", note: "PEACE BE UPON YOU" },
  { id: "mashallah", ar: "مَا شَاءَ اللَّه", note: "GOD HAS WILLED IT" },
  { id: "barak", ar: "بَارَكَ اللَّهُ فِيك", note: "MAY GOD BLESS YOU" },
  { id: "jazak", ar: "جَزَاكَ اللَّهُ خَيْرًا", note: "MAY GOD REWARD YOU" },
  { id: "alhamd", ar: "الحَمْدُ لِلَّه", note: "ALL PRAISE IS GOD'S" },
  { id: "amin", ar: "آمِين", note: "AMĪN" },
];

/* ---- invitation — copy the sender edits before sending ------- */

export type InviteAudience = { id: string; label: string; note: string; seed: string };

export const INVITE_AUDIENCES: InviteAudience[] = [
  {
    id: "friend", label: "A friend", note: "Someone who learns beside you",
    seed: "I have been studying on IBAL — come learn beside me:",
  },
  {
    id: "classmate", label: "A classmate", note: "Your circle grows when they join",
    seed: "Our circle is missing your voice. Come join us on IBAL:",
  },
  {
    id: "teacher", label: "A teacher", note: "A class that deserves more hearts",
    seed: "Your teaching deserves a room that never forgets a student. IBAL hosts your classroom, your rosters and your recordings:",
  },
  {
    id: "institution", label: "An institution", note: "A whole academy, hosted in light",
    seed: "Your institute could live on IBAL — courses, cohorts, certificates, and an archive that outlives us all:",
  },
];

/* ---- library --------------------------------------------------
   The reading room holds what real hands place on its shelves. */
export const LIBRARY: LibItem[] = [];

export const NOOR_TOOLS = [
  { id: "sum", label: "Summarise this lesson", icon: "book" },
  { id: "plan", label: "Plan my study week", icon: "calendar" },
  { id: "quiz", label: "Generate a quiz", icon: "list" },
  { id: "doc", label: "Understand a document", icon: "file" },
  { id: "research", label: "Research with sources", icon: "search" },
  { id: "ayah", label: "Explain an āyah in Arabic", icon: "lang" },
];

/* ---- classroom -----------------------------------------------
   Tasks arrive from real classrooms. None exist yet. */
export const STUDENT_TASKS: { id: string; label: string; meta: string; due: string }[] = [];

/* ---- institution ---------------------------------------------
   No institution is provisioned yet. The screen says so. */
export type InstitutionInfo = {
  id: string; name: string; ar: string; est: string;
  about: string;
  courses: string[];
  events: { id: string; title: string; when: string }[];
};

export const INSTITUTION: InstitutionInfo | null = null;

/* ---- profile -------------------------------------------------- */

/* Achievement definitions — goals the profile may reach from the
   account's own real record. The profile decides which have
   actually been earned; none are pre-awarded. */
export const ACHIEVEMENTS = [
  { id: "ac1", label: "Twelve nights", note: "12-day streak" },
  { id: "ac2", label: "First light", note: "First certificate" },
  { id: "ac3", label: "The Opening", note: "al-Fātiḥah mastered" },
  { id: "ac4", label: "Thirty lessons", note: "30 lessons done" },
  { id: "ac5", label: "Gathered", note: "10 halaqahs" },
  { id: "ac6", label: "Voice", note: "First post" },
];

export const INTEREST_OPTIONS = [
  "Tafsīr", "Qurʾān", "Arabic", "Fiqh", "Sīrah", "ʿAqīdah", "Ḥadīth", "Ḥifẓ", "History", "Research", "Tajwīd", "Duʿāʾ",
];

export const ARABIC_LEVELS = [
  { id: "beginner", label: "Reading slowly", note: "Letters and vowels are new" },
  { id: "reading", label: "Reading with ease", note: "I follow but want depth" },
  { id: "fluent", label: "Fluent", note: "Give me the classical texts" },
];

/* ---- the seminar — the platform's one real event, TODAY ----- */

export type SeminarSpeaker = { id: string; name: string; role: string; topic: string };
export type SeminarSlot = { at: string; title: string; note: string; live?: boolean };

export const SEMINAR: {
  title: string;
  titleAr: string;
  tagline: string;
  startsAt: number;
  dateLabel: string;
  timeLabel: string;
  speakers: SeminarSpeaker[];
  schedule: SeminarSlot[];
  footer: string;
} = {
  title: "The Light of Understanding",
  titleAr: "نُورُ الفَهْم",
  tagline: "One evening, three teachers, one room. The seminar opens IBAL to everyone: a live halaqah on understanding the Qurʾān, a walk through the platform's rooms, and a seat held for every hand that arrives.",
  startsAt: todayAt(19),
  dateLabel: "Today",
  timeLabel: "19:00 — 21:00 · your local hour",
  speakers: [
    { id: "sp1", name: "Maryam Khalil", role: "Teacher of tafsīr", topic: "Reading al-Mulk as a nightly companion — what the sūrah asks of its reader." },
    { id: "sp2", name: "Kamal Rahman", role: "Institution founder", topic: "Why institutions are moving their circles online — and what must not be lost." },
    { id: "sp3", name: "Omar Delić", role: "Teacher of Arabic", topic: "The morphology of light: three roots every learner keeps for life." },
  ],
  schedule: [
    { at: "19:00", title: "Opening — the platform's covenant", note: "Why IBAL exists · 10 min" },
    { at: "19:10", title: "Halaqah — verse by verse", note: "The teaching hour · live", live: true },
    { at: "20:00", title: "The rooms of the house — a live walk", note: "Learn, Qurʾān, live, circles · live", live: true },
    { at: "20:40", title: "Questions from the room", note: "The floor opens · live", live: true },
    { at: "21:00", title: "Closing duʿāʾ", note: "The gathering closes, the learning stays" },
  ],
  footer: "IBAL · نورٌ عَلَىٰ نُورٍ · THE SEMINAR IS OPEN TO EVERYONE",
};

export function greetingFor(h: number): string {
  if (h < 5) return "A quiet night";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  if (h < 21) return "Good evening";
  return "A calm night";
}

/* ---- shorts ----------------------------------------------------
   Reels arrive when real teaching moments are captured. None
   exist yet — the honest state is empty. */
export const REELS: { id: string; author: string; caption: string; tag: string; summary: string[] }[] = [];

/* ---- study circles --------------------------------------------
   Circles are created by real hands. None exist yet. */
export type SeedGroup = {
  id: string; name: string; ar: string; host: string;
  kind: "Interest" | "Class" | "Institution"; about: string;
};

export const GROUPS: SeedGroup[] = [];

/* topics are earned by real writing under them — none exist yet */
export const TAGS: string[] = [];
