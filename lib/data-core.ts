/* ============================================================
   IBAL — the world. One source of truth for every screen.
   All content is original and realistic; Qur'ānic text is
   reproduced accurately; classical sources are named only
   where tradition itself names them.
   ============================================================ */

export type Person = {
  id: string;
  initials: string;
  name: string;
  ar: string;
  title: string;
  verified: boolean;
  students: string;
};


export type QuizQ = { q: string; options: string[]; correct: number; why: string };
export type Post = {
  id: string; author: string; time: string; body: string;
  likes: number; comments: number; tag?: string;
  media?: { kind: "art" | "audio" | "verse"; seed: string; label?: string; ar?: string };
  lessonRef?: string;
};
export type Group = {
  id: string; name: string; ar: string; host: string; members: string;
  posts: string; kind: "Interest" | "Class" | "Institution"; about: string; joined?: boolean;
};
export type LibItem = {
  id: string; title: string; author: string; kind: "Book" | "Research" | "Article" | "PDF" | "Audio";
  meta: string; progress?: number; seed: string;
};

export const PEOPLE: Record<string, Person> = {
  mk: { id: "mk", initials: "MK", name: "Maryam Khalil", ar: "مريم خليل", title: "Instructor of Arabic Morphology", verified: true, students: "12.4K" },
  ah: { id: "ah", initials: "AH", name: "Abdulrahman Haddad", ar: "عبد الرحمن حداد", title: "Tafsīr & Reflection", verified: true, students: "38.2K" },
  kr: { id: "kr", initials: "KR", name: "Kamal Rahman", ar: "كمال رحمن", title: "Fiqh of Worship", verified: true, students: "21.5K" },
  sa: { id: "sa", initials: "SA", name: "Sumayyah Aziz", ar: "سمية عزيز", title: "Qurʾān Memorization", verified: true, students: "9.8K" },
  ya: { id: "ya", initials: "YA", name: "Yusuf Adeyemi", ar: "يوسف أديمي", title: "Sīrah & History", verified: false, students: "6.4K" },
  lt: { id: "lt", initials: "LT", name: "Lina Tahiri", ar: "لينا طاهري", title: "Arabic Conversation", verified: false, students: "4.1K" },
  od: { id: "od", initials: "OD", name: "Omar Delić", ar: "عمر ديليتش", title: "ʿAqīdah & Thought", verified: true, students: "18.9K" },
  kn: { id: "kn", initials: "KN", name: "Khadija Rahmoun", ar: "خديجة رحمون", title: "Research & Manuscripts", verified: true, students: "7.7K" },
  zm: { id: "zm", initials: "ZM", name: "Zayd Mansour", ar: "زيد منصور", title: "Student of Morphology", verified: false, students: "312" },
  so: { id: "so", initials: "SO", name: "Sara Ouahbi", ar: "سارة واحبي", title: "Ḥadīth Sciences", verified: true, students: "15.6K" },
};

/* ---- courses ------------------------------------------------ */

export type Lesson = { id: string; n: number; title: string; min: number; state: "done" | "current" | "locked" };

export type Course = {
  id: string;
  title: string;
  ar: string;
  teacher: string; // person id
  category: string;
  lessonsCount: number;
  lessonMin: number;
  rating: string;
  students: string;
  level: string;
  lang: string;
  about: string;
  progress?: number; // enrolled %
  currentLesson?: number;
  enrolled?: boolean;
};

export const CATEGORIES = ["All", "Tafsīr", "Qurʾān", "Arabic", "Fiqh", "Sīrah", "ʿAqīdah", "Ḥadīth", "Research"];

export const COURSES: Course[] = [
  {
    id: "mulk", title: "The Night Sūrah: Light in al-Mulk", ar: "سورة الملك", teacher: "ah",
    category: "Tafsīr", lessonsCount: 24, lessonMin: 48, rating: "4.9", students: "12.4K",
    level: "Foundation", lang: "AR + EN",
    about: "Verse by verse through the sūrah of stillness — sovereignty, sleep, and the signs that surround us every night. Noor traces each theme to the classical sources as you go.",
    progress: 64, currentLesson: 12, enrolled: true,
  },
  {
    id: "sarf", title: "Arabic Morphology: The Architecture of Words", ar: "علم الصرف", teacher: "mk",
    category: "Arabic", lessonsCount: 18, lessonMin: 42, rating: "4.8", students: "9.2K",
    level: "Foundation", lang: "AR + EN",
    about: "How Arabic builds meaning from three letters. Scales, patterns and the grammar of form — taught slowly, with weekly live halaqahs.",
    progress: 22, currentLesson: 4, enrolled: true,
  },
  {
    id: "fiqh", title: "Purification & Prayer: A Fiqh Foundation", ar: "فقه الطهارة والصلاة", teacher: "kr",
    category: "Fiqh", lessonsCount: 16, lessonMin: 38, rating: "4.9", students: "18.6K",
    level: "All levels", lang: "AR + EN",
    about: "The daily acts of worship, understood rather than memorised. Evidence first, difference second, practice always.",
  },
  {
    id: "seerah", title: "The Life of the Prophet ﷺ — Year by Year", ar: "السيرة النبوية", teacher: "ya",
    category: "Sīrah", lessonsCount: 30, lessonMin: 55, rating: "4.8", students: "22.1K",
    level: "All levels", lang: "EN",
    about: "Thirteen years of Makkah, ten of Madinah — the story told in its own chronology, with the geography and the sources in view.",
  },
  {
    id: "hifz", title: "Ḥifẓ Method: Memorize with Understanding", ar: "منهج الحفظ", teacher: "sa",
    category: "Qurʾān", lessonsCount: 12, lessonMin: 26, rating: "4.9", students: "7.4K",
    level: "Foundation", lang: "AR + EN",
    about: "A memorization system built on review rhythm, not repetition alone. Works for one juzʾ or thirty.",
  },
  {
    id: "aqidah", title: "Creed through Questions", ar: "العقيدة سؤالاً وجواباً", teacher: "od",
    category: "ʿAqīdah", lessonsCount: 14, lessonMin: 44, rating: "4.7", students: "9.8K",
    level: "Intermediate", lang: "EN",
    about: "The questions people actually ask, taken seriously and answered from the tradition's own reasoning.",
  },
  {
    id: "tajwid", title: "Tajwīd Studio: Read as Revealed", ar: "استوديو التجويد", teacher: "sa",
    category: "Qurʾān", lessonsCount: 20, lessonMin: 32, rating: "4.8", students: "11.2K",
    level: "Foundation", lang: "AR + EN",
    about: "Recitation practice with Noor listening beside you — articulation points, rhythm, and confidence.",
  },
  {
    id: "research", title: "Research Methods for Islamic Studies", ar: "مناهج البحث", teacher: "kn",
    category: "Research", lessonsCount: 10, lessonMin: 50, rating: "4.9", students: "5.1K",
    level: "Intermediate", lang: "EN",
    about: "From a question to a paper: source criticism, manuscript basics, and honest citation.",
  },
];

export const MULK_LESSONS: Lesson[] = [
  { id: "l10", n: 10, title: "The Opening Oath", min: 46, state: "done" },
  { id: "l11", n: 11, title: "Creation's Night Sky", min: 51, state: "done" },
  { id: "l12", n: 12, title: "Water as a Sign of Life", min: 48, state: "current" },
  { id: "l13", n: 13, title: "The Fruit and the Palm", min: 44, state: "locked" },
  { id: "l14", n: 14, title: "Layered Darknesses", min: 47, state: "locked" },
  { id: "l15", n: 15, title: "The Debate of the Disputers", min: 52, state: "locked" },
  { id: "l16", n: 16, title: "The Final Address", min: 45, state: "locked" },
];

export const POSTS: Post[] = [
  {
    id: "po1", author: "mk", time: "2H", likes: 128, comments: 24, tag: "halaqah",
    body: "We memorised three lines tonight and I understood, for the first time, why the sūrah opens with light. Noor gathered tonight's session into notes while we spoke — the summary is attached below.",
    media: { kind: "audio", seed: "mk1", label: "Reflection — 0:48" },
  },
  {
    id: "po2", author: "ya", time: "5H", likes: 342, comments: 56, tag: "seerah",
    body: "Year Three of the Call: the small night gathers. What strikes me each retelling is how few people were in the room — and how the room never closed.",
    media: { kind: "art", seed: "seerah-night", label: "Dār al-Arqam · a reconstruction" },
  },
  {
    id: "po3", author: "sa", time: "1D", likes: 96, comments: 12, tag: "hifz",
    body: "The fifteen-minute night rule: review yesterday's page before you sleep and the page stops running away from you. Noor now nudges me at the time I actually review — not the time I plan to.",
  },
  {
    id: "po4", author: "od", time: "1D", likes: 211, comments: 48, tag: "aqidah",
    body: "A question from Thursday's class worth keeping: what does ʿubūdiyyah mean beyond worship? We traced it through the names. Full answer in Lesson 9.",
    lessonRef: "aqidah",
  },
  {
    id: "po5", author: "lt", time: "2D", likes: 154, comments: 18, tag: "arabic",
    body: "Today's pair that confuses everyone: خَافَ (to fear) and خَافَضَ (to lower). One letter moves meaning by a whole valley. Save this card.",
    media: { kind: "verse", seed: "lt5", ar: "خَافَ · خَافَضَ", label: "Morphology card · 14 saved" },
  },
  {
    id: "po6", author: "kr", time: "2D", likes: 76, comments: 9, tag: "fiqh",
    body: "Tonight after ʿishāʾ: Zakāh Q&A, live. Bring your own numbers — we calculate three real cases together, slowly.",
    lessonRef: "live",
  },
  {
    id: "po7", author: "kn", time: "3D", likes: 88, comments: 9, tag: "research",
    body: "Fragment of the week: a Maghribī mushaf leaf, eighth century, where the copyist corrected his own vowel twice. Manuscripts have moods too.",
    media: { kind: "art", seed: "manuscript", label: "Fragment study · Library" },
  },
  {
    id: "po8", author: "ah", time: "4D", likes: 264, comments: 33, tag: "tafsir",
    body: "“Light upon light.” Some nights the verse is description; some nights it is instruction. Lesson 12 sits in between.",
    lessonRef: "mulk",
  },
];

export const STORIES = [
  { id: "s1", author: "mk", label: "Halaqah notes" },
  { id: "s2", author: "sa", label: "Ḥifẓ sprint" },
  { id: "s3", author: "ya", label: "Sīrah night" },
  { id: "s4", author: "lt", label: "Word of the day" },
  { id: "s5", author: "od", label: "Class recap" },
  { id: "s6", author: "kn", label: "Fragment" },
  { id: "s7", author: "kr", label: "Tonight live" },
  { id: "s8", author: "zm", label: "My review" },
];

export const COMMENTS = [
  { id: "cm1", author: "zm", time: "1H", body: "Same realisation last winter. Noor's source notes took me to the tafsīr of al-Qurṭubī — worth reading after tonight.", likes: 18 },
  { id: "cm2", author: "so", time: "34M", body: "The session summary saved me — I had to leave early. The way it kept everyone's names is beautiful.", likes: 7 },
  { id: "cm3", author: "ya", time: "12M", body: "Adding this to the Sīrah circle resources. The connection to the verses of light is real.", likes: 3 },
];

export const HASHTAGS = [
  { tag: "#tafsir", posts: "2.4K" },
  { tag: "#hifz", posts: "1.8K" },
  { tag: "#arabic", posts: "3.1K" },
  { tag: "#seerah", posts: "1.2K" },
  { tag: "#fiqh", posts: "980" },
  { tag: "#reflection", posts: "4.6K" },
];

export const REELS = [
  { id: "r1", author: "sa", caption: "Thirty seconds on the rhythm of review — why the night beats the morning.", tag: "ḤIFẓ · 0:32", likes: 1843, comments: 92, summary: ["Review before sleep anchors the day — the mind repeats it in the night.", "Ten fresh minutes beat forty tired ones; end while the heart is willing.", "Pair every new page with the page before it — chains, not islands."] },
  { id: "r2", author: "mk", caption: "One pattern, three meanings. The scale كَتَبَ · كِتَاب · كَاتِب in half a minute.", tag: "ARABIC · 0:28", likes: 2211, comments: 148, summary: ["The verb carries the act, the noun its fruit, the participle its doer.", "One root, three rooms — recognise the shared letters and the meanings follow.", "Drill: take any root you know and build its three rooms aloud."] },
  { id: "r3", author: "ya", caption: "The valley of Ṭāʾif, told from the stones' point of view.", tag: "SĪRAH · 0:41", likes: 3120, comments: 203, summary: ["The stones remember what the narrators soften — mercy entered a hostile valley.", "The angel of the mountains offered destruction; the Prophet ﷺ chose hope instead.", "Sometimes endurance, not victory, is the story's turning point."] },
  { id: "r4", author: "kn", caption: "What a single vowel correction in an old mushaf tells us about its copyist.", tag: "RESEARCH · 0:36", likes: 968, comments: 41, summary: ["A corrected vowel is a reader's fingerprint — care made visible.", "Copyists marked doubt honestly; the tradition corrected out loud, not in hiding.", "Manuscripts are conversations across centuries, not silent objects."] },
];

/* ---- live ---------------------------------------------------- */

export type LiveSession = {
  id: string; title: string; teacher: string; when: string;
  status: "live" | "soon" | "later"; registered: string; room: string;
  note: string;
};

export const LIVE: LiveSession[] = [
  { id: "lv1", title: "Halaqah — Arabic Morphology", teacher: "mk", when: "LIVE · 14:22", status: "live", registered: "34 gathered", room: "Hall of Letters", note: "Weekly morphology circle — scales of the verb, forms V and VI tonight." },
  { id: "lv2", title: "Fiqh of Zakāh — Open Q&A", teacher: "kr", when: "Tonight · 20:30", status: "soon", registered: "214 registered", room: "Hall of Practice", note: "Three real cases calculated together. Bring your own numbers." },
  { id: "lv3", title: "Tafsīr Circle: Sūrah al-Burūj", teacher: "ah", when: "Tomorrow · 18:00", status: "later", registered: "96 registered", room: "Hall of Reflection", note: "The sūrah of the burned sky-road — story, structure, and the oath that opens it." },
  { id: "lv4", title: "Sīrah Night: The Year of Sorrow", teacher: "ya", when: "Friday · 21:00", status: "later", registered: "312 registered", room: "Main Hall", note: "The tenth year of the Call, read slowly, with the sources in view." },
];

/* ---- host platform: scheduled events, hands, session truth ---- */

export type HostEvent = {
  id: string;
  title: string;
  host: string; // person id
  room: string;
  when: string;         // display
  startsIn: number;     // minutes until the door opens (for countdown)
  audience: "everyone" | "institution" | "followers";
  registered: number;
  remindeds: number;
  note: string;
};

export const HOST_EVENTS: HostEvent[] = [
  { id: "he1", title: "Fiqh of Zakāh — Open Q&A", host: "kr", room: "Hall of Practice", when: "Tonight · 20:30", startsIn: 38, audience: "everyone", registered: 214, remindeds: 187, note: "Three real cases calculated together. Bring your own numbers." },
  { id: "he2", title: "Tafsīr Circle: Sūrah al-Burūj", host: "ah", room: "Hall of Reflection", when: "Tomorrow · 18:00", startsIn: 1290, audience: "institution", registered: 96, remindeds: 74, note: "The sūrah of the burned sky-road — story, structure, and the oath that opens it." },
  { id: "he3", title: "Sīrah Night: The Year of Sorrow", host: "ya", room: "Main Hall", when: "Friday · 21:00", startsIn: 5140, audience: "followers", registered: 312, remindeds: 205, note: "The tenth year of the Call, read slowly, with the sources in view." },
];

/* the raised hands, seen from the host's chair */
export const HOST_HANDS = [
  { id: "zm", n: "Zayd Mansour", note: "Wants to read his translation", min: 2 },
  { id: "so", n: "Sara Ouahbi", note: "Question on the salam exchange", min: 1 },
];

/* what a session leaves behind — the honest numbers, kept once */
export const SESSION_STATS = {
  title: "Halaqah — Arabic Morphology",
  duration: 46,
  registered: 34,
  attended: 29,
  peak: 27,
  avgMinutes: 38,
  reactions: 214,
  questions: 12,
  polls: 1,
  replaySaved: 19,
  timeline: [12, 22, 26, 27, 25, 24, 22, 21], // concurrent, per 6-minute band
  attendees: [
    { id: "zm", n: "Zayd Mansour", min: 46, spoke: true },
    { id: "so", n: "Sara Ouahbi", min: 44, spoke: false },
    { id: "ya", n: "Yusuf Adeyemi", min: 41, spoke: true },
    { id: "lt", n: "Lina Tahiri", min: 39, spoke: false },
    { id: "od", n: "Omar Delić", min: 31, spoke: false },
  ],
};

export const LIVE_CHAT = [
  { id: "c1", who: "zm", text: "Salaam — is the recording kept for the week?" },
  { id: "c2", who: "so", text: "Yes, replay appears within the hour. Chapters too." },
  { id: "c3", who: "ya", text: "The form VI example at 14:02 — could you repeat it?" },
  { id: "c4", who: "lt", text: "Noor pinned the scale to the class notes 🌓" },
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

/* ---- the laboratory bench — every message kind in one room,
       shown in the design lab so nothing reaches production
       before it has been held and turned over ------------------- */

export const LIBRARY: LibItem[] = [
  { id: "b1", title: "The Invariance of Meaning", author: "M. al-Amin", kind: "Book", meta: "Morphology primer · 240 pages", progress: 62, seed: "lib1" },
  { id: "b2", title: "Tafsīr al-Mulk: A Reader's Companion", author: "IBAL Press", kind: "PDF", meta: "Study guide · 96 pages", progress: 24, seed: "lib2" },
  { id: "a1", title: "Sīrah Audio — The Year of Sorrow", author: "Yusuf Adeyemi", kind: "Audio", meta: "Episode 9 · 42 min", progress: 40, seed: "lib3" },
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

export const NOOR_ANSWERS: Record<string, { text: string; sources: string[] }> = {
  default: {
    text: "I have gathered three passages on this. In verse 12 the sūrah sets water before resurrection — the softer miracle first. al-Ṭabarī holds the literal and the figurative readings together; Ibn Kathīr records the exegetes' agreement that the verse spans all living things; al-Qurṭubī adds the reflection that mercy, like rain, precedes the growth it causes.",
    sources: ["AL-ṬABARĪ", "AL-QURṬUBĪ", "IBN KATHĪR"],
  },
  summarize: {
    text: "Lesson 12 traces water as the sign of life in al-Mulk 12. Three movements: the verse's grammar (made from water, not given water), the two classical registers of meaning, and the argument it sets up for the Resurrection. Your notes from last time connect here — I kept the thread.",
    sources: ["LESSON 12", "YOUR NOTES", "CLASS RECORDING"],
  },
  plan: {
    text: "Here is a calm week. Monday: finish Lesson 12 (48 min). Tuesday: morphology halaqah — I will take notes. Wednesday: review night, al-Mulk 1–5, fifteen minutes before sleep. Thursday: office hours with your two questions. Friday: Sīrah Night, no notes required — listen. Saturday: quiz. Sunday: rest; I will keep the streak for you.",
    sources: ["YOUR GOALS", "LIVE SCHEDULE", "ḤIFẒ PLAN"],
  },
  quiz: {
    text: "A four-question quiz from Lesson 12 is ready — grammar, readings, argument, scope. It grows harder if the first two land. I will wait after each question, and I will not tell you the answer before you have guessed.",
    sources: ["LESSON 12", "CLASS NOTES"],
  },
  doc: {
    text: "I have read the 24-page deck. It covers the ten scales with examples and three exam-style exercises at the end. Two things stand out: the form VII section contradicts the deck on page 9 — the deck is right; and the exercises are harder than the course quiz, which is a good sign.",
    sources: ["DECK · 24 PAGES", "COURSE SYLLABUS"],
  },
  research: {
    text: "Across the classical corpus, water-as-sign appears in three distinct argument traditions. I have shortlisted six passages, each with the page, the edition, and one sentence on why it matters. The fragment from al-Qurṭubī is the one most course quizzes draw from.",
    sources: ["6 PASSAGES", "3 EDITIONS", "2 MANUSCRIPTS"],
  },
  ayah: {
    text: "آية ٣٤ في سورة الملك تتحدث عن العذاب الذي يسبق أن يُلمَس به الذين جحدوا. الكلام فيها وجيز والمعنى واسع — والفرق بين الجحد والكفر شأنه درس كامل. هل أفتح لك تفسير الطبري على هذه الآية؟",
    sources: ["TAFSĪR AL-ṬABARĪ", "GRAMMAR NOTES"],
  },
};

/* ---- notifications & messages -------------------------------- */

export const NOTIFS = [
  { id: "n1", kind: "noor", title: "Noor kept your streak", body: "Fifteen minutes of review logged while you slept. al-Mulk 1–5 now stands at three of five.", time: "07:12" },
  { id: "n2", kind: "live", title: "Halaqah starts in 30 minutes", body: "Arabic Morphology — Hall of Letters. Your seat is held for ten minutes after it opens.", time: "19:30" },
  { id: "n3", kind: "social", title: "Zayd Mansour replied to you", body: "“Thursday after Maghrib works. I will bring the deck you shared.”", time: "2H" },
  { id: "n4", kind: "learn", title: "Certificate unlocked", body: "Tajwīd Foundation — completed with distinction. It is waiting in your profile.", time: "1D" },
  { id: "n5", kind: "social", title: "Maryam Khalil posted in Morphology Circle", body: "“Form V — when does تـ actually add reflexivity?” Three replies since.", time: "2H" },
  { id: "n6", kind: "learn", title: "Assignment 2 feedback ready", body: "Ustadh Kamal left four annotations. The rubric moved you from Good to Excellent on evidence.", time: "1D" },
];

export const MESSAGES = [
  { id: "m1", who: "zm", snippet: "Shall we review lesson 12 before Thursday?", time: "2M", unread: true },
  { id: "m2", who: "lt", snippet: "Noor's notes from the halaqah are attached.", time: "1H", unread: false },
  { id: "m3", who: "ah", snippet: "Jazakallahu khayran — see you in class.", time: "3H", unread: false },
];

/* ---- classroom ----------------------------------------------- */

export const TEACHER_COURSES = [
  { id: "tc1", title: "Arabic Morphology — Cohort 7", students: 86, progress: 71, next: "Live halaqah · tonight 20:00" },
  { id: "tc2", title: "Arabic Foundations — Weekend", students: 154, progress: 58, next: "Assignment 2 closes Friday" },
  { id: "tc3", title: "Reading Room: al-Jāḥiẓ", students: 61, progress: 83, next: "Weekly text posts Saturday" },
];

export const ASSIGNMENTS = [
  { id: "as1", title: "Assignment 2 — Scales in Context", due: "Friday", submitted: 64, of: 86, graded: 41 },
  { id: "as2", title: "Reading response — al-Jāḥiẓ letter", due: "Next Tue", submitted: 12, of: 61, graded: 0 },
];

export const STUDENT_TASKS = [
  { id: "st1", label: "Quiz — Lesson 12 (al-Mulk)", meta: "Learn · 4 questions", due: "Today", done: false },
  { id: "st2", label: "Assignment 2 — Scales in Context", meta: "Classroom · 800 words", due: "Friday", done: false },
  { id: "st3", label: "Review al-Mulk 1–5", meta: "Qurʾān · 15 min", due: "Tonight", done: true },
];

export const TEACHER_QUESTIONS = [
  { id: "q1", who: "zm", text: "Is form VII always middle-voice, or can it take a direct object?" },
  { id: "q2", who: "so", text: "Could we extend the assignment deadline one day for cohort 7?" },
];

/* ---- institution --------------------------------------------- */

export const INSTITUTION = {
  id: "inst", name: "Bayt al-ʿUlūm Institute", ar: "بيت العلوم", est: "Est. 1998",
  about: "A teaching institute for Arabic and the classical sciences — small cohorts, long patience, and teachers who answer questions after class.",
  stats: [["2,400", "STUDENTS"], ["34", "TEACHERS"], ["18", "COURSES"], ["4", "EVENTS"]],
  courses: ["sarf", "fiqh", "aqidah", "research"],
  events: [
    { id: "ie1", title: "Open lecture: How to read a manuscript", when: "Sun · 18:00" },
    { id: "ie2", title: "Cohort 8 applications close", when: "Jan 12" },
  ],
  admin: {
    pending: 5, newStudents: 38, completion: 78, attendance: 91,
    requests: [
      { id: "rq1", who: "Faisal N.", what: "Applied — Arabic Foundations" },
      { id: "rq2", who: "Hana S.", what: "Applied — Morphology Cohort 8" },
      { id: "rq3", who: "Bilal K.", what: "Teacher verification" },
    ],
  },
};

/* ---- profile -------------------------------------------------- */

export const ACHIEVEMENTS = [
  { id: "ac1", label: "Twelve nights", note: "12-day streak" },
  { id: "ac2", label: "First light", note: "First certificate" },
  { id: "ac3", label: "The Opening", note: "al-Fātiḥah mastered" },
  { id: "ac4", label: "Thirty lessons", note: "30 lessons done" },
  { id: "ac5", label: "Gathered", note: "10 halaqahs" },
  { id: "ac6", label: "Voice", note: "First post" },
];

export const CERTIFICATES = [
  { id: "cert1", title: "Tajwīd Foundation", issuer: "Nūr Academy", date: "November 2026", note: "Completed with distinction" },
  { id: "cert2", title: "Arabic Morphology I", issuer: "Bayt al-ʿUlūm Institute", date: "December 2026", note: "Cohort 7 · Grade: Excellent" },
];

/* ---- the circle's light · this week's class board ---------------
   Cohort 7's shared week — other hands' minutes are the world's
   state, as conversations and posts are. Your own row is never
   seeded: it is computed from the record of days you made. */
export const CIRCLE_WEEK: { id: string; minutes: number }[] = [
  { id: "mk", minutes: 342 },
  { id: "kn", minutes: 318 },
  { id: "od", minutes: 296 },
  { id: "ya", minutes: 244 },
  { id: "lt", minutes: 231 },
  { id: "sa", minutes: 208 },
  { id: "ah", minutes: 189 },
  { id: "kr", minutes: 154 },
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
  seatsExpected: number;
  institutions: string;
  languages: string;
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
  seatsExpected: 1200,
  institutions: "14",
  languages: "3",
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

/* ============================================================
   THE PLATFORM'S OWN RECORDS — operations center data.
   Users, institutions, the moderation queue, security signals
   and the health of the whole house. Every action taken on
   these records is written to the audit trail.
   ============================================================ */
