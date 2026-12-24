/* ============================================================
   IBAL — the world. One source of truth for every screen.

   THE HONESTY LAW OF THIS FILE (the zero-trust contract):
   - Content is seeded: courses, teachers, institutions, events,
     library items, community posts. A first-time visitor should
     feel they entered a living academy — and every seeded thing
     here is the platform's own curated catalog, not a claim
     about users who do not exist.
   - Nothing in this file may assert personal state. Progress,
     enrollments, completions, certificates, reactions, comments,
     messages and presence belong to the account and live in the
     store. A fresh account starts with none of them.
   - No fabricated metrics. A number in this file must be an
     attribute of the content itself (lesson counts, minutes,
     years) — never engagement, never audience, never proof.
   - Qur'ānic text is reproduced accurately; classical sources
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
};
export type Group = {
  id: string; name: string; ar: string; host: string; kind: "Interest" | "Class" | "Institution"; about: string;
};
export type LibItem = {
  id: string; title: string; author: string; kind: "Book" | "Research" | "Article" | "PDF" | "Audio";
  meta: string; seed: string;
};

export const PEOPLE: Record<string, Person> = {
  mk: { id: "mk", initials: "MK", name: "Maryam Khalil", ar: "مريم خليل", title: "Instructor of Arabic Morphology", verified: true },
  ah: { id: "ah", initials: "AH", name: "Abdulrahman Haddad", ar: "عبد الرحمن حداد", title: "Tafsīr & Reflection", verified: true },
  kr: { id: "kr", initials: "KR", name: "Kamal Rahman", ar: "كمال رحمن", title: "Fiqh of Worship", verified: true },
  sa: { id: "sa", initials: "SA", name: "Sumayyah Aziz", ar: "سمية عزيز", title: "Qurʾān Memorization", verified: true },
  ya: { id: "ya", initials: "YA", name: "Yusuf Adeyemi", ar: "يوسف أديمي", title: "Sīrah & History", verified: false },
  lt: { id: "lt", initials: "LT", name: "Lina Tahiri", ar: "لينا طاهري", title: "Arabic Conversation", verified: false },
  od: { id: "od", initials: "OD", name: "Omar Delić", ar: "عمر ديليتش", title: "ʿAqīdah & Thought", verified: true },
  kn: { id: "kn", initials: "KN", name: "Khadija Rahmoun", ar: "خديجة رحمون", title: "Research & Manuscripts", verified: true },
  zm: { id: "zm", initials: "ZM", name: "Zayd Mansour", ar: "زيد منصور", title: "Student of Morphology", verified: false },
  so: { id: "so", initials: "SO", name: "Sara Ouahbi", ar: "سارة واحبي", title: "Ḥadīth Sciences", verified: true },
};

/* ---- courses ------------------------------------------------ */

export type Lesson = { id: string; n: number; title: string; min: number };

export type Course = {
  id: string;
  title: string;
  ar: string;
  teacher: string; // person id
  category: string;
  lessonsCount: number;
  lessonMin: number;
  level: string;
  lang: string;
  about: string;
};

export const CATEGORIES = ["All", "Tafsīr", "Qurʾān", "Arabic", "Fiqh", "Sīrah", "ʿAqīdah", "Ḥadīth", "Research"];

export const COURSES: Course[] = [
  {
    id: "mulk", title: "The Night Sūrah: Light in al-Mulk", ar: "سورة الملك", teacher: "ah",
    category: "Tafsīr", lessonsCount: 24, lessonMin: 48,
    level: "Foundation", lang: "AR + EN",
    about: "Verse by verse through the sūrah of stillness — sovereignty, sleep, and the signs that surround us every night. Noor traces each theme to the classical sources as you go.",
  },
  {
    id: "sarf", title: "Arabic Morphology: The Architecture of Words", ar: "علم الصرف", teacher: "mk",
    category: "Arabic", lessonsCount: 18, lessonMin: 42,
    level: "Foundation", lang: "AR + EN",
    about: "How Arabic builds meaning from three letters. Scales, patterns and the grammar of form — taught slowly, with weekly live halaqahs.",
  },
  {
    id: "fiqh", title: "Purification & Prayer: A Fiqh Foundation", ar: "فقه الطهارة والصلاة", teacher: "kr",
    category: "Fiqh", lessonsCount: 16, lessonMin: 38,
    level: "All levels", lang: "AR + EN",
    about: "The daily acts of worship, understood rather than memorised. Evidence first, difference second, practice always.",
  },
  {
    id: "seerah", title: "The Life of the Prophet ﷺ — Year by Year", ar: "السيرة النبوية", teacher: "ya",
    category: "Sīrah", lessonsCount: 30, lessonMin: 55,
    level: "All levels", lang: "EN",
    about: "Thirteen years of Makkah, ten of Madinah — the story told in its own chronology, with the geography and the sources in view.",
  },
  {
    id: "hifz", title: "Ḥifẓ Method: Memorize with Understanding", ar: "منهج الحفظ", teacher: "sa",
    category: "Qurʾān", lessonsCount: 12, lessonMin: 26,
    level: "Foundation", lang: "AR + EN",
    about: "A memorization system built on review rhythm, not repetition alone. Works for one juzʾ or thirty.",
  },
  {
    id: "aqidah", title: "Creed through Questions", ar: "العقيدة سؤالاً وجواباً", teacher: "od",
    category: "ʿAqīdah", lessonsCount: 14, lessonMin: 44,
    level: "Intermediate", lang: "EN",
    about: "The questions people actually ask, taken seriously and answered from the tradition's own reasoning.",
  },
  {
    id: "tajwid", title: "Tajwīd Studio: Read as Revealed", ar: "استوديو التجويد", teacher: "sa",
    category: "Qurʾān", lessonsCount: 20, lessonMin: 32,
    level: "Foundation", lang: "AR + EN",
    about: "Recitation practice with Noor listening beside you — articulation points, rhythm, and confidence.",
  },
  {
    id: "research", title: "Research Methods for Islamic Studies", ar: "مناهج البحث", teacher: "kn",
    category: "Research", lessonsCount: 10, lessonMin: 50,
    level: "Intermediate", lang: "EN",
    about: "From a question to a paper: source criticism, manuscript basics, and honest citation.",
  },
];

/* the al-Mulk lesson list — the platform's own curriculum for the
   course. Nothing here is a claim about a reader: whether a
   lesson is done, in progress, or ahead of you is decided by the
   account's real record (store.lessonDone), never by this table. */
/* real course covers — properly licensed CC0 photographs from The
   Metropolitan Museum of Art's Open Access collection (see
   docs/SEED_MEDIA.md). A course whose content speaks of manuscripts,
   prayer and the heavens is covered by the objects themselves. */
export const COURSE_COVERS: Record<string, string> = {
  mulk: "/seed/manuscript-2.jpg",
  sarf: "/seed/calligraphy-1.jpg",
  fiqh: "/seed/mosque-2.jpg",
  seerah: "/seed/madrasa-1.jpg",
  hifz: "/seed/manuscript-1.jpg",
  aqidah: "/seed/geometry-1.jpg",
  tajwid: "/seed/mosque-1.jpg",
  research: "/seed/library-1.jpg",
};

export const INSTITUTION_BANNER = "/seed/mosque-2.jpg";

export const MULK_LESSONS: Lesson[] = [
  { id: "l1", n: 1, title: "Blessed Is the One", min: 44 },
  { id: "l2", n: 2, title: "Death and Its Delay", min: 47 },
  { id: "l3", n: 3, title: "The Beautiful Names", min: 46 },
  { id: "l4", n: 4, title: "Who Created Death and Life", min: 48 },
  { id: "l5", n: 5, title: "Seven Heavens in Layers", min: 45 },
  { id: "l6", n: 6, title: "The Lamp and the Olive", min: 49 },
  { id: "l7", n: 7, title: "Lordship vs Ownership", min: 44 },
  { id: "l8", n: 8, title: "The Ground That Shakes", min: 46 },
  { id: "l9", n: 9, title: "The Steadfast in Promise", min: 47 },
  { id: "l10", n: 10, title: "The Opening Oath", min: 46 },
  { id: "l11", n: 11, title: "Creation's Night Sky", min: 51 },
  { id: "l12", n: 12, title: "Water as a Sign of Life", min: 48 },
  { id: "l13", n: 13, title: "The Fruit and the Palm", min: 44 },
  { id: "l14", n: 14, title: "Layered Darknesses", min: 47 },
  { id: "l15", n: 15, title: "The Debate of the Disputers", min: 52 },
  { id: "l16", n: 16, title: "The Final Address", min: 45 },
];

/* ---- community posts — the seeded circle ----------------------
   Real writing by the seed faculty: lesson reflections, study
   methods, announcements. No engagement is asserted — likes and
   comments accumulate only from real hands, in the store. ---- */
export const POSTS: Post[] = [
  {
    id: "po1", author: "mk", day: "This week", tag: "halaqah",
    body: "We memorised three lines tonight and I understood, for the first time, why the sūrah opens with light. Noor gathered tonight's session into notes while we spoke — the summary is attached below.",
    media: { kind: "audio", seed: "mk1", label: "Reflection — 0:48" },
  },
  {
    id: "po2", author: "ya", day: "This week", tag: "seerah",
    body: "Year Three of the Call: the small night gathers. What strikes me each retelling is how few people were in the room — and how the room never closed.",
    media: { kind: "art", seed: "seerah-night", label: "Dār al-Arqam · a reconstruction" },
  },
  {
    id: "po3", author: "sa", day: "This week", tag: "hifz",
    body: "The fifteen-minute night rule: review yesterday's page before you sleep and the page stops running away from you. Noor now nudges me at the time I actually review — not the time I plan to.",
  },
  {
    id: "po4", author: "od", day: "This week", tag: "aqidah",
    body: "A question from Thursday's class worth keeping: what does ʿubūdiyyah mean beyond worship? We traced it through the names. Full answer in Lesson 9.",
    lessonRef: "aqidah",
  },
  {
    id: "po5", author: "lt", day: "Last week", tag: "arabic",
    body: "Today's pair that confuses everyone: خَافَ (to fear) and خَافَضَ (to lower). One letter moves meaning by a whole valley. Save this card.",
    media: { kind: "verse", seed: "lt5", ar: "خَافَ · خَافَضَ", label: "Morphology card" },
  },
  {
    id: "po6", author: "kr", day: "Last week", tag: "fiqh",
    body: "Tonight after ʿishāʾ: Zakāh Q&A, live. Bring your own numbers — we calculate three real cases together, slowly.",
    lessonRef: "live",
  },
  {
    id: "po7", author: "kn", day: "Last week", tag: "research",
    body: "Fragment of the week: a Maghribī mushaf leaf, eighth century, where the copyist corrected his own vowel twice. Manuscripts have moods too.",
    media: { kind: "photo", seed: "manuscript-1", src: "/seed/manuscript-1.jpg", credit: "Wikimedia Commons · public domain", label: "Fragment study · Library" },
  },
  {
    id: "po8", author: "ah", day: "Last week", tag: "tafsir",
    body: "“Light upon light.” Some nights the verse is description; some nights it is instruction. Lesson 12 sits in between.",
    lessonRef: "mulk",
  },
];

/* ---- live ---------------------------------------------------- */

export type LiveSession = {
  id: string; title: string; teacher: string; when: string;
  status: "soon" | "later"; room: string;
  note: string;
};

/* The platform's seeded schedule. No room pretends to be running:
   a room is LIVE only when a real host opens it — that state
   lives in lib/liveBus, measured, never declared here. */
export const LIVE: LiveSession[] = [
  { id: "lv2", title: "Fiqh of Zakāh — Open Q&A", teacher: "kr", when: "Tonight · 20:30", status: "soon", room: "Hall of Practice", note: "Three real cases calculated together. Bring your own numbers." },
  { id: "lv3", title: "Tafsīr Circle: Sūrah al-Burūj", teacher: "ah", when: "Tomorrow · 18:00", status: "later", room: "Hall of Reflection", note: "The sūrah of the burned sky-road — story, structure, and the oath that opens it." },
  { id: "lv4", title: "Sīrah Night: The Year of Sorrow", teacher: "ya", when: "Friday · 21:00", status: "later", room: "Main Hall", note: "The tenth year of the Call, read slowly, with the sources in view." },
  { id: "lv1", title: "Halaqah — Arabic Morphology", teacher: "mk", when: "Weekly · Thu 20:00", status: "later", room: "Hall of Letters", note: "Weekly morphology circle — scales of the verb, forms V and VI this week." },
];

/* ---- host platform: scheduled events, session truth ---- */

export type HostEvent = {
  id: string;
  title: string;
  host: string; // person id
  room: string;
  when: string;         // display
  startsIn: number;     // minutes until the door opens (for countdown)
  audience: "everyone" | "institution" | "followers";
  note: string;
};

export const HOST_EVENTS: HostEvent[] = [
  { id: "he1", title: "Fiqh of Zakāh — Open Q&A", host: "kr", room: "Hall of Practice", when: "Tonight · 20:30", startsIn: 38, audience: "everyone", note: "Three real cases calculated together. Bring your own numbers." },
  { id: "he2", title: "Tafsīr Circle: Sūrah al-Burūj", host: "ah", room: "Hall of Reflection", when: "Tomorrow · 18:00", startsIn: 1290, audience: "institution", note: "The sūrah of the burned sky-road — story, structure, and the oath that opens it." },
  { id: "he3", title: "Sīrah Night: The Year of Sorrow", host: "ya", room: "Main Hall", when: "Friday · 21:00", startsIn: 5140, audience: "followers", note: "The tenth year of the Call, read slowly, with the sources in view." },
];

/* ---- messaging ------------------------------------------------ */

export type MsgKind =
  | "text" | "voice" | "image" | "doc" | "sticker" | "system"
  | "video" | "poll" | "quiz" | "summary" | "celebrate";

export type PollOption = { id: string; label: string; votes: number };

export type Msg = {
  id: string;
  who: string;            // person id | "me" | "noor"
  kind: MsgKind;
  text: string;           // caption / transcript
  at: string;
  dur?: number;           // voice seconds
  summary?: string;       // Noor's summary of a voice note
  doc?: { name: string; size: string };
  video?: { label: string; dur: string; note: string };
  poll?: { q: string; options: PollOption[]; myVote?: string | null; closed?: boolean };
  quiz?: { q: string; options: string[]; answer: number; my?: number | null; note: string };
  summaryOf?: string;     // what a Noor summary belongs to
  points?: string[];      // the lines of a Noor summary
  celebrate?: { icon: "sparkles" | "flame" | "moon" | "cap" | "users"; head: string; note: string };
  reactions?: Partial<Record<"loved" | "amin" | "beneficial" | "beautiful", number>>;
  replyTo?: { who: string; text: string };
  receipt?: "sent" | "delivered" | "read";
  mentions?: string[];
  pinned?: boolean;
  stickerAr?: string;     // the word a sticker carries
  forwarded?: boolean;    // arrived by another hand's forwarding
  media?: {               // a real file behind the bubble — a vault key now, a Storage path later
    key: string;
    mime: string;
    name: string;
    size: number;         // bytes
    dur?: number;         // seconds (voice/video)
    w?: number; h?: number;
  };
};

export type Conversation = {
  id: string;
  kind: "dm" | "group" | "classroom" | "institution" | "live";
  title: string;
  ar?: string;
  who?: string;           // person id (dm)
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

export const STICKERS = [
  { id: "salam", ar: "السَّلَامُ عَلَيْكُم", note: "PEACE BE UPON YOU" },
  { id: "mashallah", ar: "مَا شَاءَ اللَّه", note: "GOD HAS WILLED IT" },
  { id: "barak", ar: "بَارَكَ اللَّهُ فِيك", note: "MAY GOD BLESS YOU" },
  { id: "jazak", ar: "جَزَاكَ اللَّهُ خَيْرًا", note: "MAY GOD REWARD YOU" },
  { id: "alhamd", ar: "الحَمْدُ لِلَّه", note: "ALL PRAISE IS GOD'S" },
  { id: "amin", ar: "آمِين", note: "AMĪN" },
];

/* ---- invitation — the growth loop spoken in the house voice --- */

export type InviteAudience = { id: string; label: string; note: string; seed: string };

export const INVITE_AUDIENCES: InviteAudience[] = [
  {
    id: "friend", label: "A friend", note: "Someone who learns beside you",
    seed: "I have been studying Qurʾān and Arabic on IBAL — small cohorts, real teachers, and a quiet companion called Noor. Come learn beside me:",
  },
  {
    id: "classmate", label: "A classmate", note: "Your circle grows when they join",
    seed: "Our circle is missing your voice. IBAL keeps our notes, our halaqahs and our streaks in one light:",
  },
  {
    id: "teacher", label: "A teacher", note: "A class that deserves more hearts",
    seed: "Your teaching deserves a room that never forgets a student. IBAL hosts your classroom, your rosters and your recordings — priced by cohort, never by student:",
  },
  {
    id: "institution", label: "An institution", note: "A whole academy, hosted in light",
    seed: "Your institute could live on IBAL — courses, cohorts, certificates, and an archive that outlives us all. The steward answers within a day:",
  },
];

/* ---- library — the platform's reading room --------------------- */

export const LIBRARY: LibItem[] = [
  { id: "b1", title: "The Invariance of Meaning", author: "M. al-Amin", kind: "Book", meta: "Morphology primer · 240 pages", seed: "lib1" },
  { id: "b2", title: "Tafsīr al-Mulk: A Reader's Companion", author: "IBAL Press", kind: "PDF", meta: "Study guide · 96 pages", seed: "lib2" },
  { id: "a1", title: "Sīrah Audio — The Year of Sorrow", author: "Yusuf Adeyemi", kind: "Audio", meta: "Episode 9 · 42 min", seed: "lib3" },
  { id: "r1", title: "The Maghribī Mushaf Fragments", author: "Khadija Rahmoun", kind: "Research", meta: "Paper · 18 pages", seed: "lib4" },
  { id: "b3", title: "Nouns, Verbs, Light", author: "Maryam Khalil", kind: "Book", meta: "Introduction to ṣarf · 180 pages", seed: "lib5" },
  { id: "ar1", title: "Reflection as Method", author: "Omar Delić", kind: "Article", meta: "Essay · 12 min read", seed: "lib6" },
  { id: "b4", title: "The Vocabulary of Worship", author: "Kamal Rahman", kind: "Book", meta: "Fiqh lexicon · 150 pages", seed: "lib7" },
  { id: "a2", title: "Tajwīd Practice — Sūrah al-Mulk", author: "Sumayyah Aziz", kind: "Audio", meta: "Drill · 21 min", seed: "lib8" },
];

export const NOOR_TOOLS = [
  { id: "sum", label: "Summarise this lesson", icon: "book" },
  { id: "plan", label: "Plan my study week", icon: "calendar" },
  { id: "quiz", label: "Generate a quiz from al-Mulk", icon: "list" },
  { id: "doc", label: "Understand a document", icon: "file" },
  { id: "research", label: "Research with sources", icon: "search" },
  { id: "ayah", label: "Explain āyah 34 in Arabic", icon: "lang" },
];

/* ---- classroom ----------------------------------------------- */

export const STUDENT_TASKS = [
  { id: "st1", label: "Quiz — Lesson 12 (al-Mulk)", meta: "Learn · 4 questions", due: "Today" },
  { id: "st2", label: "Assignment 2 — Scales in Context", meta: "Classroom · 800 words", due: "Friday" },
  { id: "st3", label: "Review al-Mulk 1–5", meta: "Qurʾān · 15 min", due: "Tonight" },
];

/* ---- institution --------------------------------------------- */

export const INSTITUTION = {
  id: "inst", name: "Bayt al-ʿUlūm Institute", ar: "بيت العلوم", est: "Est. 1998",
  about: "A teaching institute for Arabic and the classical sciences — small cohorts, long patience, and teachers who answer questions after class.",
  courses: ["sarf", "fiqh", "aqidah", "research"],
  events: [
    { id: "ie1", title: "Open lecture: How to read a manuscript", when: "Sun · 18:00" },
    { id: "ie2", title: "Cohort 8 applications close", when: "Jan 12" },
  ],
};

/* ---- profile -------------------------------------------------- */

/* achievements are declared, never earned here — the profile
   decides, from the account's own record, which of these have
   actually been reached and which are still ahead of you. */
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


export type SeminarSpeaker = { id: string; role: string; topic: string };
export type SeminarSlot = { at: string; title: string; note: string; live?: boolean };

export const SEMINAR: {
  title: string;
  titleAr: string;
  tagline: string;
  startsAt: number;          // real epoch — the countdown tells the truth
  dateLabel: string;
  timeLabel: string;
  speakers: SeminarSpeaker[];
  schedule: SeminarSlot[];
  footer: string;
} = {
  title: "The Light of Understanding",
  titleAr: "نُورُ الفَهْم",
  tagline: "One evening, three teachers, one room. The seminar opens IBAL to everyone: a live halaqah on understanding the Qurʾān, a walk through the platform's rooms, and a seat held for every hand that arrives.",
  startsAt: Date.now() + 4 * 86400000 + 5 * 3600000, // four days out, evening
  dateLabel: "Saturday evening",
  timeLabel: "19:00 — 21:00 · your local hour",
  speakers: [
    { id: "mk", role: "Teacher of tafsīr", topic: "Reading al-Mulk as a nightly companion — what the sūrah asks of its reader." },
    { id: "kr", role: "Institution founder", topic: "Why institutions are moving their circles online — and what must not be lost." },
    { id: "od", role: "Teacher of Arabic", topic: "The morphology of light: three roots every learner keeps for life." },
  ],
  schedule: [
    { at: "19:00", title: "Opening — the platform's covenant", note: "Why IBAL exists · 10 min" },
    { at: "19:10", title: "Halaqah — al-Mulk, verse by verse", note: "The teaching hour · live", live: true },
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

/* ---- shorts — sixty honest seconds -----------------------------
   Teaching moments as short cards. No view counts, no fabricated
   engagement — the words are the content. ---- */
export const REELS = [
  { id: "r1", author: "sa", caption: "Thirty seconds on the rhythm of review — why the night beats the morning.", tag: "ḤIFẓ · 0:32", summary: ["Review before sleep anchors the day — the mind repeats it in the night.", "Ten fresh minutes beat forty tired ones; end while the heart is willing.", "Pair every new page with the page before it — chains, not islands."] },
  { id: "r2", author: "mk", caption: "One pattern, three meanings. The scale كَتَبَ · كِتَاب · كَاتِب in half a minute.", tag: "ARABIC · 0:28", summary: ["The verb carries the act, the noun its fruit, the participle its doer.", "One root, three rooms — recognise the shared letters and the meanings follow.", "Drill: take any root you know and build its three rooms aloud."] },
  { id: "r3", author: "ya", caption: "The valley of Ṭāʾif, told from the stones' point of view.", tag: "SĪRAH · 0:41", summary: ["The stones remember what the narrators soften — mercy entered a hostile valley.", "The angel of the mountains offered destruction; the Prophet ﷺ chose hope instead.", "Sometimes endurance, not victory, is the story's turning point."] },
  { id: "r4", author: "kn", caption: "What a single vowel correction in an old mushaf tells us about its copyist.", tag: "RESEARCH · 0:36", summary: ["A corrected vowel is a reader's fingerprint — care made visible.", "Copyists marked doubt honestly; the tradition corrected out loud, not in hiding.", "Manuscripts are conversations across centuries, not silent objects."] },
];

/* ---- study circles — seeded gathering places --------------------
   The rooms exist; their people arrive through real joining.
   Member counts belong to the room's own record, not to seed. ---- */
export type SeedGroup = {
  id: string; name: string; ar: string; host: string;
  kind: "Interest" | "Class" | "Institution"; about: string;
};

export const GROUPS: SeedGroup[] = [
  { id: "g1", name: "Morphology Circle", ar: "حلقة الصرف", host: "mk", kind: "Interest", about: "The scales of the verb, studied slowly — examples welcome, jargon optional." },
  { id: "g2", name: "Ḥifẓ Partners", ar: "رفقاء الحفظ", host: "sa", kind: "Interest", about: "Memorization partners who review together on a steady rhythm." },
  { id: "g3", name: "Sīrah Readers", ar: "قراء السيرة", host: "ya", kind: "Interest", about: "The life of the Prophet ﷺ, year by year, with the geography in view." },
  { id: "g4", name: "Bayt al-ʿUlūm Cohorts", ar: "بيت العلوم", host: "kr", kind: "Institution", about: "The institute's classrooms and their weekly gatherings." },
  { id: "g5", name: "Manuscript Notes", ar: "دفاتر المخطوطات", host: "kn", kind: "Interest", about: "Reading fragments honestly — what the leaf says, what it cannot." },
];

/* topics — the circle's living subjects. A topic exists because
   people write under it; a count would be a claim about hands
   that have not arrived yet. */
export const TAGS = ["#tafsir", "#hifz", "#arabic", "#seerah", "#fiqh", "#reflection"];
