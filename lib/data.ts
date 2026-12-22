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

export const TRANSCRIPT = [
  { t: "00:41", text: "We ended last week at the eleventh verse — the sky held back, the rain withheld. Today the sūrah turns the lens." },
  { t: "02:17", text: "In verse 12, the sūrah gives water as the sign of life. Look at the word order — the verse does not say water exists; it says every living thing was made from it." },
  { t: "04:53", text: "The classical mufassirūn read this in two registers at once: literal mercy — and the light of revelation, descending like rain on ground that could not grow without it." },
  { t: "07:30", text: "al-Ṭabarī collects both readings and declines to choose. That restraint is itself a lesson in how to read." },
  { t: "09:12", text: "Notice what this does to the argument of the sūrah. The one who denies the Resurrection is asked to explain the softer miracle first: water becoming living flesh." },
  { t: "12:36", text: "Pause here — recite the verse once with me, then once on your own. Then we take the phrase 'every living thing' and ask what it includes." },
  { t: "15:04", text: "Ibn Kathīr notes the agreement of the exegetes that the verse encompasses plants and animals before it addresses the human being." },
  { t: "18:40", text: "So the verse plants humility. You are made of the same mercy as the garden. Hold that for the rest of the week." },
];

export type QuizQ = { q: string; options: string[]; correct: number; why: string };

export const QUIZ: QuizQ[] = [
  {
    q: "In verse 12, what does the sūrah present as the sign of life?",
    options: ["The night sky", "Water", "The palm tree", "Sleep"],
    correct: 1,
    why: "“And We made from water every living thing.” Water is the softer miracle the sūrah sets before the Resurrection.",
  },
  {
    q: "How do the classical mufassirūn generally read the water verse?",
    options: [
      "Only as literal rain",
      "Only as revelation",
      "In two registers — mercy and revelation",
      "As a prohibition on wastefulness",
    ],
    correct: 2,
    why: "al-Ṭabarī collects both readings — literal mercy and the light of revelation — and holds them together.",
  },
  {
    q: "What argument does the water sign serve in the sūrah?",
    options: [
      "It proves the existence of angels",
      "It softens the ground for the Resurrection",
      "It establishes inheritance law",
      "It explains the moon's phases",
    ],
    correct: 1,
    why: "The one who denies being raised again is first asked to explain water becoming living flesh.",
  },
  {
    q: "According to Ibn Kathīr, the phrase 'every living thing' first encompasses…",
    options: ["The believer", "Plants and animals", "The Prophets", "The angels"],
    correct: 1,
    why: "The exegetes agree the verse spans creation broadly before addressing the human being.",
  },
];

/* ---- social -------------------------------------------------- */

export type Post = {
  id: string; author: string; time: string; body: string;
  likes: number; comments: number; tag?: string;
  media?: { kind: "art" | "audio" | "verse"; seed: string; label?: string; ar?: string };
  lessonRef?: string;
};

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

export const LAB_CONVO: Conversation = {
  id: "c-lab", kind: "group", title: "The Laboratory Bench", members: 9,
  preview: "Every kind of message, on one bench", at: "now",
  messages: [
    { id: "lb1", who: "mk", kind: "text", text: "The bench holds every kind of speech we ship — try each one before it meets a real room.", at: "10:00" },
    { id: "lb2", who: "noor", kind: "summary", text: "", at: "10:02", summaryOf: "How to read this bench", points: [
      "Polls gather the room's voice; quizzes teach in place",
      "Voice notes carry speed, seeking and kept highlights",
      "Celebrations are light answers to real progress",
    ] },
    { id: "lb3", who: "me", kind: "poll", text: "", at: "10:04", poll: { q: "Which message kind feels most alive?", options: [
      { id: "voice", label: "The voice note", votes: 5 },
      { id: "quiz", label: "The quiz", votes: 3 },
      { id: "celebrate", label: "The celebration", votes: 8 },
    ] } },
    { id: "lb4", who: "od", kind: "quiz", text: "", at: "10:06", quiz: { q: "A celebration should feel…", options: ["Like a slot machine", "Like a held breath of light", "Like an alarm"], answer: 1, note: "Premium, never noisy — one moment, one language: rising sparks and an offer to keep the moment as a card." } },
    { id: "lb5", who: "noor", kind: "celebrate", text: "", at: "10:08", celebrate: { icon: "cap", head: "First live class hosted", note: "THE ROOM WAS FULL · THE WORDS ARE KEPT" } },
    { id: "lb6", who: "sa", kind: "video", text: "A clip from the halaqah — the Form VI moment.", at: "10:10", video: { label: "Halaqah — the mutual form", dur: "2:24", note: "FROM LAST NIGHT'S ROOM" } },
    { id: "lb7", who: "lt", kind: "voice", dur: 14, text: "Bench note: the waveform seeks, the speed bends time, the highlight stays.", summary: "Voice notes answer at any speed, seek to any breath, and keep highlights where Noor can find them.", at: "10:12" },
  ],
};

export const CONVERSATIONS: Conversation[] = [
  {
    id: "c-mk", kind: "dm", title: "Maryam Khalil", who: "mk", online: true, unread: 2,
    preview: "The mutual form finally makes sense — shukran!", at: "14:12", typing: "Maryam",
    messages: [
      { id: "m1", who: "mk", kind: "text", text: "Salaam Yusuf — did the Form VI example land?", at: "13:58" },
      { id: "m2", who: "me", kind: "text", text: "Almost. The تَفَاعَلَ scale still slips when I recite fast.", at: "14:00", receipt: "read" },
      { id: "m3", who: "mk", kind: "voice", dur: 23, text: "It slips because the ʿayn carries the rhythm — try slowing the middle radical. I recorded the pattern slowly:", summary: "Slowing the middle radical keeps the ʿayn's rhythm; practise with the Form VI drill at half speed, then full.", at: "14:03" },
      { id: "m4", who: "mk", kind: "doc", doc: { name: "Form VI drill — slow recitation.pdf", size: "1.2 MB" }, text: "", at: "14:04" },
      { id: "m5", who: "me", kind: "text", text: "This is exactly what I needed. Jazākallāhu khayran.", at: "14:06", reactions: { loved: 1 }, receipt: "read" },
      { id: "m6", who: "mk", kind: "sticker", stickerAr: "جَزَاكَ اللَّهُ خَيْرًا", text: "", at: "14:07" },
      { id: "m7", who: "mk", kind: "text", text: "The mutual form finally makes sense — shukran for studying with me!", at: "14:12", mentions: ["Yusuf"] },
    ],
  },
  {
    id: "c-g1", kind: "group", title: "Morphology Circle", ar: "حلقة الصرف", members: 14, online: true,
    preview: "Poll: when does the revision halaqah gather?", at: "14:05",
    messages: [
      { id: "g1", who: "mk", kind: "system", text: "Maryam pinned the scale تَفَاعَلَ to this circle", at: "12:10" },
      { id: "g2", who: "od", kind: "text", text: "I found three more examples in Sūrah Yā-Sīn — posting after ʿasr.", at: "13:40" },
      { id: "g3", who: "me", kind: "text", text: "Beautiful — add them to the shared deck?", at: "13:42", receipt: "read" },
      { id: "g4", who: "od", kind: "text", text: "Done. Page four, under the water verse.", at: "13:44", reactions: { amin: 2, beneficial: 3 } },
      { id: "g5", who: "noor", kind: "celebrate", text: "", at: "14:02", celebrate: { icon: "sparkles", head: "Maryam completed Sūrah al-Mulk", note: "FIVE ĀYĀT KEPT · THE CIRCLE'S TWELFTH NIGHT" } },
      { id: "g6", who: "mk", kind: "poll", text: "", at: "14:05", poll: { q: "When does the revision halaqah gather?", options: [
        { id: "fajr", label: "After fajr", votes: 4 },
        { id: "asr", label: "After ʿasr", votes: 3 },
        { id: "maghrib", label: "After maghrib", votes: 6 },
      ] } },
    ],
  },
  {
    id: "c-cl", kind: "classroom", title: "Arabic Morphology — Cohort 3", members: 34, muted: true,
    preview: "Ahmed Nur joined Cohort 3 — welcomed by the room", at: "14:01",
    messages: [
      { id: "cl1", who: "mk", kind: "text", text: "Tonight's halaqah opens at 20:00 — bring the drill sheet and one question of your own.", at: "11:02", pinned: true, reactions: { beneficial: 8 } },
      { id: "cl2", who: "zm", kind: "text", text: "Will the recording be up before Friday's quiz?", at: "11:20" },
      { id: "cl3", who: "mk", kind: "quiz", text: "", at: "12:04", quiz: { q: "In Form VI, the doer carries which vowel?", options: ["Fatḥa on the first radical", "Ḍamma on the ʿayn", "Kasra on the lām", "Sukūn throughout"], answer: 1, note: "Form VI places the ḍamma on the ʿayn — the same slot where Form III set its fatḥa. The middle radical is the engine." } },
      { id: "cl4", who: "noor", kind: "summary", text: "", at: "13:30", summaryOf: "Last night's halaqah · 46 minutes", points: [
        "The mutual meaning of تَفَاعَلَ — two hands, one work",
        "The ʿayn carries the rhythm; slow the middle radical",
        "Drill sheet page four: the water verse set",
      ] },
      { id: "cl5", who: "noor", kind: "celebrate", text: "", at: "14:01", celebrate: { icon: "users", head: "Ahmed Nur joined Cohort 3", note: "34 NOW WALK TOGETHER · WELCOMED BY THE ROOM" } },
    ],
  },
  {
    id: "c-inst", kind: "institution", title: "Bayt al-ʿUlūm — Announcements", members: 412,
    preview: "Dean's office: Semester registration closes Thursday", at: "09:30",
    messages: [
      { id: "i1", who: "kn", kind: "text", text: "Semester registration closes Thursday at maghrib. Late joins wait for the spring cohort.", at: "09:30", pinned: true },
      { id: "i2", who: "me", kind: "text", text: "Registered — alhamdulillah.", at: "09:41", receipt: "read" },
    ],
  },
  {
    id: "c-live", kind: "live", title: "Halaqah — Arabic Morphology", live: { room: "Hall of Letters", audience: 34 },
    preview: "Twelve nights — the circle's streak holds", at: "now",
    messages: [
      { id: "l1", who: "zm", kind: "text", text: "Salaam — is the recording kept for the week?", at: "14:04" },
      { id: "l2", who: "noor", kind: "text", text: "I have kept the تَفَاعَلَ example at 14:02 in the key points.", at: "14:08" },
      { id: "l3", who: "noor", kind: "summary", text: "", at: "14:09", summaryOf: "The room's key points · 14:02 onward", points: [
        "The تَفَاعَلَ example — kept at 14:02",
        "Thursday's quiz covers Forms V and VI",
        "The recording stays until next Thursday",
      ] },
      { id: "l4", who: "noor", kind: "celebrate", text: "", at: "14:10", celebrate: { icon: "flame", head: "Twelve nights — the circle's streak", note: "NO ONE BROKE THE CHAIN THIS WEEK" } },
    ],
  },
  {
    id: "c-sa", kind: "dm", title: "Sumayyah Aziz", who: "sa", online: false, unread: 0,
    preview: "Sumayyah finished Juzʾ ʿAmma review — the chain holds", at: "TUE",
    messages: [
      { id: "s1", who: "me", kind: "text", text: "The review chain is set — ten pages a day, partnered pages first.", at: "MON", receipt: "read" },
      { id: "s2", who: "sa", kind: "voice", dur: 31, text: "Perfect. I will recite my ten after fajr and leave you a voice note each morning.", summary: "A daily chain: her ten pages after fajr, one voice note each morning, partnered pages first.", at: "TUE" },
      { id: "s3", who: "sa", kind: "video", text: "The margin note, on camera — pause at 0:40 for the chain mark.", at: "TUE", video: { label: "Juzʾ ʿAmma — page 582", dur: "1:12", note: "FROM THIS MORNING'S RECITATION" } },
      { id: "s4", who: "noor", kind: "celebrate", text: "", at: "TUE", celebrate: { icon: "moon", head: "Sumayyah finished Juzʾ ʿAmma review", note: "PARTNERED PAGES FIRST · THE CHAIN HOLDS" } },
    ],
  },
  {
    id: "c-ah", kind: "dm", title: "Abdulrahman Haddad", who: "ah", online: true, muted: true,
    preview: "Sticker · آمين", at: "MON",
    messages: [
      { id: "a1", who: "me", kind: "image", text: "The margin note we discussed — Sūrah al-Burūj, āyah 9.", at: "SUN", receipt: "read" },
      { id: "a2", who: "ah", kind: "sticker", stickerAr: "آمِين", text: "", at: "MON" },
    ],
  },
  {
    id: "c-lt", kind: "dm", title: "Lina Tahiri", who: "lt", online: false, archived: true,
    preview: "You: See you after the reading room", at: "FRI",
    messages: [
      { id: "lt1", who: "me", kind: "text", text: "See you after the reading room — bring the short text.", at: "FRI", receipt: "read" },
    ],
  },
];

/* ---- groups -------------------------------------------------- */

export type Group = {
  id: string; name: string; ar: string; host: string; members: string;
  posts: string; kind: "Interest" | "Class" | "Institution"; about: string; joined?: boolean;
};

export const GROUPS: Group[] = [
  { id: "g1", name: "Morphology Circle", ar: "حلقة الصرف", host: "mk", members: "1,240", posts: "38 this week", kind: "Class", about: "Weekly scales, shared decks, and questions that arrive at midnight. Study group of the morphology course.", joined: true },
  { id: "g2", name: "Ḥifẓ Partners", ar: "رفاق الحفظ", host: "sa", members: "2,100", posts: "51 this week", kind: "Interest", about: "Daily review sprints with partners matched to your pace and your plan.", joined: true },
  { id: "g3", name: "Bayt al-ʿUlūm — Cohort 7", ar: "بيت العلوم", host: "kn", members: "412", posts: "12 this week", kind: "Institution", about: "The institute's home on IBAL: cohorts, announcements, resources, and office hours.", joined: false },
  { id: "g4", name: "Arabic Reading Room", ar: "مكتبة القراءة", host: "lt", members: "860", posts: "22 this week", kind: "Interest", about: "One short text a week — read aloud together, line by line, no rush.", joined: false },
  { id: "g5", name: "Sīrah Book Club", ar: "نادي السيرة", host: "ya", members: "312", posts: "9 this week", kind: "Interest", about: "A chapter a fortnight, one question each. Slow reading of the Prophet's ﷺ life.", joined: false },
  { id: "g6", name: "Research & Manuscripts", ar: "البحث والمخطوطات", host: "kn", members: "540", posts: "17 this week", kind: "Interest", about: "Fragment studies, source criticism, and honest citation practice.", joined: false },
];

export const GROUP_THREADS = [
  { id: "t1", author: "zm", title: "Form V — when does تـ actually add reflexivity?", body: "I understand the scale, but the meaning shift feels loose. Anyone have examples that finally made it click?", replies: 14, time: "2H" },
  { id: "t2", author: "lt", title: "Weekly text #38 is up — a letter from al-Jāḥiẓ", body: "Short, funny, and every noun declension we covered this month appears in the first paragraph.", replies: 8, time: "6H" },
  { id: "t3", author: "mk", title: "Office hours moved to Thursday", body: "Same time, same room. This week we review assignment two submissions first, then open questions.", replies: 3, time: "1D" },
];

export const GROUP_RESOURCES = [
  { id: "rs1", title: "Scales Reference Deck — Forms I–X", kind: "PDF · 24 pages" },
  { id: "rs2", title: "Assignment Two — Brief & Rubric", kind: "DOC · 3 pages" },
  { id: "rs3", title: "Session 14 — Noor Summary", kind: "NOTES · auto-generated" },
  { id: "rs4", title: "Vocabulary Set: Verbs of Motion", kind: "DECK · 64 cards" },
];

export const GROUP_EVENTS = [
  { id: "ev1", title: "Live halaqah — Forms V & VI", when: "Tonight · 20:00", going: "34 going" },
  { id: "ev2", title: "Reading Room: al-Jāḥiẓ aloud", when: "Sat · 17:00", going: "22 going" },
];

/* ---- library ------------------------------------------------- */

export type LibItem = {
  id: string; title: string; author: string; kind: "Book" | "Research" | "Article" | "PDF" | "Audio";
  meta: string; progress?: number; seed: string;
};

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

export const READER_PARAGRAPHS = [
  "Every science the Muslims carried across centuries began as a question addressed to a text. Morphology began this way too: someone reading aloud noticed that meaning did not change where the letters changed — and did change where the pattern changed.",
  "The scholar's first instrument was therefore not the dictionary but the ear. Patterns were weighed before they were written. A scale such as كَتَبَ · كِتَاب · كَاتِب was not invented; it was observed, the way a tide is observed, and only later given rules.",
  "This is why the tradition insists on listening before abstracting. The student who memorises the ten forms without hearing a hundred verbs has built a shelf for books that do not exist. The forms are containers; the language fills them.",
  "When we say meaning is invariant, we do not mean it is frozen. The pattern carries a direction of meaning — an intensity, an attempt, a becoming — the way a river bed gives the water a direction without containing a single drop.",
];

/* ---- qurʾān -------------------------------------------------- */

export type Ayah = { n: number; ar: string; en: string };

export type SurahMeta = { n: number; name: string; ar: string; en: string; ayahs: number; juz: number; ready?: boolean };

/* the whole Book, indexed. `ready` marks the sūrahs typeset in
   this build — the reader serves them in full; the rest resolve
   to an honest "not yet typeset" page rather than a wrong one. */
export const SURAHS: SurahMeta[] = [
  { n: 1, name: "al-Fātiḥah", ar: "الفاتحة", en: "The Opening", ayahs: 7, juz: 1, ready: true },
  { n: 2, name: "al-Baqarah", ar: "البقرة", en: "The Cow", ayahs: 286, juz: 1, ready: true },
  { n: 3, name: "Āl ʿImrān", ar: "آل عمران", en: "Family of Imran", ayahs: 200, juz: 3 },
  { n: 4, name: "an-Nisāʾ", ar: "النساء", en: "The Women", ayahs: 176, juz: 4 },
  { n: 5, name: "al-Māʾidah", ar: "المائدة", en: "The Table Spread", ayahs: 120, juz: 6 },
  { n: 6, name: "al-Anʿām", ar: "الأنعام", en: "The Cattle", ayahs: 165, juz: 7 },
  { n: 7, name: "al-Aʿrāf", ar: "الأعراف", en: "The Heights", ayahs: 206, juz: 8 },
  { n: 8, name: "al-Anfāl", ar: "الأنفال", en: "The Spoils of War", ayahs: 75, juz: 9 },
  { n: 9, name: "at-Tawbah", ar: "التوبة", en: "The Repentance", ayahs: 129, juz: 10 },
  { n: 10, name: "Yūnus", ar: "يونس", en: "Jonah", ayahs: 109, juz: 11 },
  { n: 11, name: "Hūd", ar: "هود", en: "Hud", ayahs: 123, juz: 11 },
  { n: 12, name: "Yūsuf", ar: "يوسف", en: "Joseph", ayahs: 111, juz: 12 },
  { n: 13, name: "ar-Raʿd", ar: "الرعد", en: "The Thunder", ayahs: 43, juz: 13 },
  { n: 14, name: "Ibrāhīm", ar: "إبراهيم", en: "Abraham", ayahs: 52, juz: 13 },
  { n: 15, name: "al-Ḥijr", ar: "الحجر", en: "The Rocky Tract", ayahs: 99, juz: 14 },
  { n: 16, name: "an-Naḥl", ar: "النحل", en: "The Bee", ayahs: 128, juz: 14 },
  { n: 17, name: "al-Isrāʾ", ar: "الإسراء", en: "The Night Journey", ayahs: 111, juz: 15 },
  { n: 18, name: "al-Kahf", ar: "الكهف", en: "The Cave", ayahs: 110, juz: 15 },
  { n: 19, name: "Maryam", ar: "مريم", en: "Mary", ayahs: 98, juz: 16 },
  { n: 20, name: "Ṭā-Hā", ar: "طه", en: "Ta-Ha", ayahs: 135, juz: 16 },
  { n: 21, name: "al-Anbiyāʾ", ar: "الأنبياء", en: "The Prophets", ayahs: 112, juz: 17 },
  { n: 22, name: "al-Ḥajj", ar: "الحج", en: "The Pilgrimage", ayahs: 78, juz: 17 },
  { n: 23, name: "al-Muʾminūn", ar: "المؤمنون", en: "The Believers", ayahs: 118, juz: 18 },
  { n: 24, name: "an-Nūr", ar: "النور", en: "The Light", ayahs: 64, juz: 18 },
  { n: 25, name: "al-Furqān", ar: "الفرقان", en: "The Criterion", ayahs: 77, juz: 18 },
  { n: 26, name: "ash-Shuʿarāʾ", ar: "الشعراء", en: "The Poets", ayahs: 227, juz: 19 },
  { n: 27, name: "an-Naml", ar: "النمل", en: "The Ant", ayahs: 93, juz: 19 },
  { n: 28, name: "al-Qaṣaṣ", ar: "القصص", en: "The Stories", ayahs: 88, juz: 20 },
  { n: 29, name: "al-ʿAnkabūt", ar: "العنكبوت", en: "The Spider", ayahs: 69, juz: 20 },
  { n: 30, name: "ar-Rūm", ar: "الروم", en: "The Romans", ayahs: 60, juz: 21 },
  { n: 31, name: "Luqmān", ar: "لقمان", en: "Luqman", ayahs: 34, juz: 21 },
  { n: 32, name: "as-Sajdah", ar: "السجدة", en: "The Prostration", ayahs: 30, juz: 21 },
  { n: 33, name: "al-Aḥzāb", ar: "الأحزاب", en: "The Combined Forces", ayahs: 73, juz: 21 },
  { n: 34, name: "Sabaʾ", ar: "سبأ", en: "Sheba", ayahs: 54, juz: 22 },
  { n: 35, name: "Fāṭir", ar: "فاطر", en: "Originator", ayahs: 45, juz: 22 },
  { n: 36, name: "Yā-Sīn", ar: "يس", en: "Ya-Sin", ayahs: 83, juz: 22 },
  { n: 37, name: "aṣ-Ṣāffāt", ar: "الصافات", en: "Those Who Set the Ranks", ayahs: 182, juz: 23 },
  { n: 38, name: "Ṣād", ar: "ص", en: "Sad", ayahs: 88, juz: 23 },
  { n: 39, name: "az-Zumar", ar: "الزمر", en: "The Groups", ayahs: 75, juz: 23 },
  { n: 40, name: "Ghāfir", ar: "غافر", en: "The Forgiver", ayahs: 85, juz: 24 },
  { n: 41, name: "Fuṣṣilat", ar: "فصلت", en: "Explained in Detail", ayahs: 54, juz: 24 },
  { n: 42, name: "ash-Shūrā", ar: "الشورى", en: "The Consultation", ayahs: 53, juz: 25 },
  { n: 43, name: "az-Zukhruf", ar: "الزخرف", en: "Ornaments of Gold", ayahs: 89, juz: 25 },
  { n: 44, name: "ad-Dukhān", ar: "الدخان", en: "The Smoke", ayahs: 59, juz: 25 },
  { n: 45, name: "al-Jāthiyah", ar: "الجاثية", en: "The Crouching", ayahs: 37, juz: 25 },
  { n: 46, name: "al-Aḥqāf", ar: "الأحقاف", en: "The Wind-Curved Sandhills", ayahs: 35, juz: 26 },
  { n: 47, name: "Muḥammad", ar: "محمد", en: "Muhammad", ayahs: 38, juz: 26 },
  { n: 48, name: "al-Fatḥ", ar: "الفتح", en: "The Victory", ayahs: 29, juz: 26 },
  { n: 49, name: "al-Ḥujurāt", ar: "الحجرات", en: "The Rooms", ayahs: 18, juz: 26 },
  { n: 50, name: "Qāf", ar: "ق", en: "Qaf", ayahs: 45, juz: 26 },
  { n: 51, name: "adh-Dhāriyāt", ar: "الذاريات", en: "The Winnowing Winds", ayahs: 60, juz: 26 },
  { n: 52, name: "aṭ-Ṭūr", ar: "الطور", en: "The Mount", ayahs: 49, juz: 27 },
  { n: 53, name: "an-Najm", ar: "النجم", en: "The Star", ayahs: 62, juz: 27 },
  { n: 54, name: "al-Qamar", ar: "القمر", en: "The Moon", ayahs: 55, juz: 27 },
  { n: 55, name: "ar-Raḥmān", ar: "الرحمن", en: "The Beneficent", ayahs: 78, juz: 27 },
  { n: 56, name: "al-Wāqiʿah", ar: "الواقعة", en: "The Inevitable", ayahs: 96, juz: 27 },
  { n: 57, name: "al-Ḥadīd", ar: "الحديد", en: "The Iron", ayahs: 29, juz: 27 },
  { n: 58, name: "al-Mujādilah", ar: "المجادلة", en: "The Pleading Woman", ayahs: 22, juz: 28 },
  { n: 59, name: "al-Ḥashr", ar: "الحشر", en: "The Exile", ayahs: 24, juz: 28 },
  { n: 60, name: "al-Mumtaḥanah", ar: "الممتحنة", en: "She Who is Tested", ayahs: 13, juz: 28 },
  { n: 61, name: "aṣ-Ṣaff", ar: "الصف", en: "The Ranks", ayahs: 14, juz: 28 },
  { n: 62, name: "al-Jumuʿah", ar: "الجمعة", en: "The Congregation", ayahs: 11, juz: 28 },
  { n: 63, name: "al-Munāfiqūn", ar: "المنافقون", en: "The Hypocrites", ayahs: 11, juz: 28 },
  { n: 64, name: "at-Taghābun", ar: "التغابن", en: "The Mutual Disillusion", ayahs: 18, juz: 28 },
  { n: 65, name: "aṭ-Ṭalāq", ar: "الطلاق", en: "The Divorce", ayahs: 12, juz: 28 },
  { n: 66, name: "at-Taḥrīm", ar: "التحريم", en: "The Prohibition", ayahs: 12, juz: 28 },
  { n: 67, name: "al-Mulk", ar: "الملك", en: "The Sovereignty", ayahs: 30, juz: 29, ready: true },
  { n: 68, name: "al-Qalam", ar: "القلم", en: "The Pen", ayahs: 52, juz: 29 },
  { n: 69, name: "al-Ḥāqqah", ar: "الحاقة", en: "The Reality", ayahs: 52, juz: 29 },
  { n: 70, name: "al-Maʿārij", ar: "المعارج", en: "The Ascensions", ayahs: 44, juz: 29 },
  { n: 71, name: "Nūḥ", ar: "نوح", en: "Noah", ayahs: 28, juz: 29 },
  { n: 72, name: "al-Jinn", ar: "الجن", en: "The Jinn", ayahs: 28, juz: 29 },
  { n: 73, name: "al-Muzzammil", ar: "المزمل", en: "The Enshrouded One", ayahs: 20, juz: 29 },
  { n: 74, name: "al-Muddaththir", ar: "المدثر", en: "The Cloaked One", ayahs: 56, juz: 29 },
  { n: 75, name: "al-Qiyāmah", ar: "القيامة", en: "The Resurrection", ayahs: 40, juz: 29 },
  { n: 76, name: "al-Insān", ar: "الإنسان", en: "The Man", ayahs: 31, juz: 29 },
  { n: 77, name: "al-Mursalāt", ar: "المرسلات", en: "The Emissaries", ayahs: 50, juz: 29 },
  { n: 78, name: "an-Nabaʾ", ar: "النبأ", en: "The Tidings", ayahs: 40, juz: 30 },
  { n: 79, name: "an-Nāziʿāt", ar: "النازعات", en: "Those Who Drag Forth", ayahs: 46, juz: 30 },
  { n: 80, name: "ʿAbasa", ar: "عبس", en: "He Frowned", ayahs: 42, juz: 30 },
  { n: 81, name: "at-Takwīr", ar: "التكوير", en: "The Overthrowing", ayahs: 29, juz: 30 },
  { n: 82, name: "al-Infiṭār", ar: "الانفطار", en: "The Cleaving", ayahs: 19, juz: 30 },
  { n: 83, name: "al-Muṭaffifīn", ar: "المطففين", en: "The Defrauding", ayahs: 36, juz: 30 },
  { n: 84, name: "al-Inshiqāq", ar: "الانشقاق", en: "The Sundering", ayahs: 25, juz: 30 },
  { n: 85, name: "al-Burūj", ar: "البروج", en: "The Mansions of the Stars", ayahs: 22, juz: 30 },
  { n: 86, name: "aṭ-Ṭāriq", ar: "الطارق", en: "The Morning Star", ayahs: 17, juz: 30 },
  { n: 87, name: "al-Aʿlā", ar: "الأعلى", en: "The Most High", ayahs: 19, juz: 30 },
  { n: 88, name: "al-Ghāshiyah", ar: "الغاشية", en: "The Overwhelming", ayahs: 26, juz: 30 },
  { n: 89, name: "al-Fajr", ar: "الفجر", en: "The Dawn", ayahs: 30, juz: 30 },
  { n: 90, name: "al-Balad", ar: "البلد", en: "The City", ayahs: 20, juz: 30 },
  { n: 91, name: "ash-Shams", ar: "الشمس", en: "The Sun", ayahs: 15, juz: 30 },
  { n: 92, name: "al-Layl", ar: "الليل", en: "The Night", ayahs: 21, juz: 30 },
  { n: 93, name: "aḍ-Ḍuḥā", ar: "الضحى", en: "The Morning Hours", ayahs: 11, juz: 30 },
  { n: 94, name: "ash-Sharḥ", ar: "الشرح", en: "The Relief", ayahs: 8, juz: 30 },
  { n: 95, name: "at-Tīn", ar: "التين", en: "The Fig", ayahs: 8, juz: 30 },
  { n: 96, name: "al-ʿAlaq", ar: "العلق", en: "The Clot", ayahs: 19, juz: 30 },
  { n: 97, name: "al-Qadr", ar: "القدر", en: "The Power", ayahs: 5, juz: 30 },
  { n: 98, name: "al-Bayyinah", ar: "البينة", en: "The Clear Proof", ayahs: 8, juz: 30 },
  { n: 99, name: "az-Zalzalah", ar: "الزلزلة", en: "The Earthquake", ayahs: 8, juz: 30 },
  { n: 100, name: "al-ʿĀdiyāt", ar: "العاديات", en: "The Courser", ayahs: 11, juz: 30 },
  { n: 101, name: "al-Qāriʿah", ar: "القارعة", en: "The Calamity", ayahs: 11, juz: 30 },
  { n: 102, name: "at-Takāthur", ar: "التكاثر", en: "The Rivalry", ayahs: 8, juz: 30 },
  { n: 103, name: "al-ʿAṣr", ar: "العصر", en: "The Declining Day", ayahs: 3, juz: 30 },
  { n: 104, name: "al-Humazah", ar: "الهمزة", en: "The Traducer", ayahs: 9, juz: 30 },
  { n: 105, name: "al-Fīl", ar: "الفيل", en: "The Elephant", ayahs: 5, juz: 30 },
  { n: 106, name: "Quraysh", ar: "قريش", en: "Quraysh", ayahs: 4, juz: 30 },
  { n: 107, name: "al-Māʿūn", ar: "الماعون", en: "The Small Kindnesses", ayahs: 7, juz: 30 },
  { n: 108, name: "al-Kawthar", ar: "الكوثر", en: "The Abundance", ayahs: 3, juz: 30 },
  { n: 109, name: "al-Kāfirūn", ar: "الكافرون", en: "The Disbelievers", ayahs: 6, juz: 30 },
  { n: 110, name: "an-Naṣr", ar: "النصر", en: "The Divine Support", ayahs: 3, juz: 30 },
  { n: 111, name: "al-Masad", ar: "المسد", en: "The Palm Fiber", ayahs: 5, juz: 30 },
  { n: 112, name: "al-Ikhlāṣ", ar: "الإخلاص", en: "Sincerity", ayahs: 4, juz: 30 },
  { n: 113, name: "al-Falaq", ar: "الفلق", en: "The Daybreak", ayahs: 5, juz: 30 },
  { n: 114, name: "an-Nās", ar: "الناس", en: "Mankind", ayahs: 6, juz: 30 },
];

export const FATIHAH: Ayah[] = [
  { n: 1, ar: "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ", en: "In the name of Allah, the Most Gracious, the Most Merciful." },
  { n: 2, ar: "ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ", en: "All praise is due to Allah, Lord of the worlds." },
  { n: 3, ar: "ٱلْرَّحْمَٰنِ ٱلرَّحِيمِ", en: "The Most Gracious, the Most Merciful." },
  { n: 4, ar: "مَٰلِكِ يَوْمِ ٱلدِّينِ", en: "Master of the Day of Judgement." },
  { n: 5, ar: "إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ", en: "You alone we worship, and You alone we ask for help." },
  { n: 6, ar: "ٱهْدِنَا ٱلصِّرَٰطَ ٱلْمُسْتَقِيمَ", en: "Guide us along the straight path." },
  { n: 7, ar: "صِرَٰطَ ٱلَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ ٱلْمَغْضُوبِ عَلَيْهِمْ وَلَا ٱلضَّآلِّينَ", en: "The path of those You have blessed — not of those who earned anger, nor of those who went astray." },
];

export const MULK_AYAHS: Ayah[] = [
  { n: 1, ar: "تَبَٰرَكَ ٱلَّذِى بِيَدِهِ ٱلْمُلْكُ وَهُوَ عَلَىٰ كُلِّ شَىْءٍ قَدِيرٌ", en: "Blessed is He in whose hand is the sovereignty, and He is capable of all things." },
  { n: 2, ar: "ٱلَّذِى خَلَقَ ٱلْمَوْتَ وَٱلْحَيَوٰةَ لِيَبْلُوَكُمْ أَيُّكُمْ أَحْسَنُ عَمَلًا ۚ وَهُوَ ٱلْعَزِيزُ ٱلْغَفُورُ", en: "He who created death and life to test which of you is best in deed — and He is the Mighty, the Forgiving." },
  { n: 3, ar: "ٱلَّذِى خَلَقَ سَبْعَ سَمَٰوَٰتٍ طِبَاقًا ۚ مَّا تَرَىٰ فِى خَلْقِ ٱلرَّحْمَٰنِ مِن تَفَٰوُتٍ", en: "He who created seven heavens in layers — you see no inconsistency in the creation of the Most Gracious." },
  { n: 4, ar: "ثُمَّ ٱرْجِعِ ٱلْبَصَرَ كَرْتَيْنِ يَنقَلِبْ إِلَيْكَ ٱلْبَصَرُ خَاسِئًا وَهُوَ حَسِيرٌ", en: "Then return your gaze twice — it will come back to you humbled and weary." },
  { n: 5, ar: "وَلَقَدْ زَيَّنَّا ٱلسَّمَاءَ ٱلدُّنْيَا بِمَصَٰبِيحَ وَجَعَلْنَٰهَا رُجُومًا لِّلشَّيَٰطِينِ", en: "And We adorned the nearest heaven with lamps, and made them a means against the devils." },
];

export const KURSI: Ayah[] = [
  { n: 255, ar: "ٱللَّهُ لَا إِلَٰهَ إِلَّا هُوَ ٱلْحَىُّ ٱلْقَيُّومُ ۚ لَا تَأْخُذُهُۥ سِنَةٌ وَلَا نَوْمٌ ۚ لَهُۥ مَا فِى ٱلسَّمَٰوَٰتِ وَمَا فِى ٱلْأَرْضِ", en: "Allah — there is no deity except Him, the Ever-Living, the Sustainer. Neither drowsiness overtakes Him nor sleep. To Him belongs whatever is in the heavens and the earth." },
];

export const MEMORIZE_PLAN = [
  { id: "mp1", label: "al-Fātiḥah", ar: "الفاتحة", state: "Mastered", pct: 100 },
  { id: "mp2", label: "al-Mulk · 1–5", ar: "الملك", state: "3 / 5", pct: 60 },
  { id: "mp3", label: "Ayat al-Kursī", ar: "آية الكرسي", state: "Queued", pct: 0 },
];

/* ---- noor ---------------------------------------------------- */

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

export const INTEREST_OPTIONS = [
  "Tafsīr", "Qurʾān", "Arabic", "Fiqh", "Sīrah", "ʿAqīdah", "Ḥadīth", "Ḥifẓ", "History", "Research", "Tajwīd", "Duʿāʾ",
];

export const ARABIC_LEVELS = [
  { id: "beginner", label: "Reading slowly", note: "Letters and vowels are new" },
  { id: "reading", label: "Reading with ease", note: "I follow but want depth" },
  { id: "fluent", label: "Fluent", note: "Give me the classical texts" },
];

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

export type PlatformUser = {
  id: string;
  name: string;
  ar: string;
  initials: string;
  role: "student" | "teacher" | "owner" | "staff" | "moderator" | "admin";
  email: string;
  institution: string | null;
  joined: string;
  lastSeen: string;
  status: "active" | "frozen" | "suspended" | "banned";
  courses: number;
  flags: number; // reports against this account
  note?: string;
};

export const PLATFORM_USERS: PlatformUser[] = [
  { id: "pu1", name: "Faisal Nurdeen", ar: "فيصل نوردين", initials: "FN", role: "student", email: "faisal.n@mail.com", institution: "Bayt al-ʿUlūm Institute", joined: "Aug 2026", lastSeen: "2m ago", status: "active", courses: 4, flags: 0 },
  { id: "pu2", name: "Hana Suleiman", ar: "هنة سليمان", initials: "HS", role: "student", email: "hana.s@mail.com", institution: null, joined: "Sep 2026", lastSeen: "1h ago", status: "active", courses: 2, flags: 0 },
  { id: "pu3", name: "Bilal Keshavjee", ar: "بلال كشافجي", initials: "BK", role: "teacher", email: "bilal.k@mail.com", institution: "Bayt al-ʿUlūm Institute", joined: "Mar 2026", lastSeen: "14m ago", status: "active", courses: 3, flags: 0, note: "Verification documents pending review" },
  { id: "pu4", name: "Zayd Mansour", ar: "زيد منصور", initials: "ZM", role: "student", email: "zayd.m@mail.com", institution: null, joined: "Oct 2026", lastSeen: "Just now", status: "active", courses: 5, flags: 1, note: "One report — language in a live chat; resolved with a warning" },
  { id: "pu5", name: "Aisha Bakr", ar: "عائشة بكر", initials: "AB", role: "owner", email: "aisha@nooracademy.org", institution: "Nūr Academy", joined: "Jan 2026", lastSeen: "3h ago", status: "active", courses: 12, flags: 0 },
  { id: "pu6", name: "Tariq Azmi", ar: "طارق عزمي", initials: "TA", role: "student", email: "tariq.a@mail.com", institution: null, joined: "Nov 2026", lastSeen: "6d ago", status: "frozen", courses: 1, flags: 2, note: "Frozen — shared unlicensed scans of copyrighted tafsīr" },
  { id: "pu7", name: "Waleed Sarsi", ar: "وليد سرسي", initials: "WS", role: "student", email: "waleed.s@mail.com", institution: null, joined: "Jul 2026", lastSeen: "22d ago", status: "suspended", courses: 2, flags: 5, note: "Suspended 7 days — repeated live-room disruption after warnings" },
  { id: "pu8", name: "Imran Vohra", ar: "عمران وهره", initials: "IV", role: "teacher", email: "imran.v@mail.com", institution: "Nūr Academy", joined: "Feb 2026", lastSeen: "1d ago", status: "active", courses: 6, flags: 0 },
  { id: "pu9", name: "Salma Idrisi", ar: "سلمى إدريسي", initials: "SI", role: "staff", email: "salma@baytulum.org", institution: "Bayt al-ʿUlūm Institute", joined: "Apr 2026", lastSeen: "32m ago", status: "active", courses: 0, flags: 0 },
  { id: "pu10", name: "Ghaith Mallah", ar: "غيث ملاه", initials: "GM", role: "student", email: "ghaith.m@mail.com", institution: null, joined: "Dec 2025", lastSeen: "3mo ago", status: "banned", courses: 0, flags: 9, note: "Banned — credential fraud: sold access tokens" },
];

export type PlatformInstitution = {
  id: string;
  name: string;
  ar: string;
  plan: "open" | "campus" | "charter";
  teachers: number;
  students: number;
  courses: number;
  verified: boolean;
  verifiedWhen: string | null;
  storage: string;
  storageCap: string;
  health: number; // 0-100
};

export const PLATFORM_INSTITUTIONS: PlatformInstitution[] = [
  { id: "pi1", name: "Bayt al-ʿUlūm Institute", ar: "بيت العلوم", plan: "campus", teachers: 34, students: 2400, courses: 18, verified: true, verifiedWhen: "Mar 2026", storage: "412 GB", storageCap: "1 TB", health: 94 },
  { id: "pi2", name: "Nūr Academy", ar: "أكاديمية نور", plan: "charter", teachers: 61, students: 8900, courses: 44, verified: true, verifiedWhen: "Nov 2025", storage: "1.2 TB", storageCap: "2 TB", health: 91 },
  { id: "pi3", name: "Miḥrāb Learning Circle", ar: "محراب", plan: "open", teachers: 6, students: 410, courses: 7, verified: false, verifiedWhen: null, storage: "48 GB", storageCap: "100 GB", health: 88 },
  { id: "pi4", name: "Maqāṣid Institute", ar: "معهد مقاصد", plan: "campus", teachers: 22, students: 1500, courses: 15, verified: true, verifiedWhen: "Jun 2026", storage: "240 GB", storageCap: "1 TB", health: 96 },
];

export type ModReport = {
  id: string;
  kind: "post" | "live-chat" | "profile" | "group" | "reel" | "message";
  what: string;
  who: string;
  against: string;
  reason: string;
  priority: "low" | "normal" | "high" | "critical";
  state: "open" | "reviewing" | "resolved";
  when: string;
  excerpt?: string;
};

export const MOD_QUEUE: ModReport[] = [
  { id: "mq1", kind: "live-chat", what: "Disruption in Arabic Morphology halaqah", who: "Lina T.", against: "Waleed Sarsi", reason: "Repeated off-topic links after two warnings", priority: "high", state: "open", when: "12m ago", excerpt: "\u201cjoin my channel for free courses\u201d — posted 4×" },
  { id: "mq2", kind: "post", what: "Copyrighted scans shared in Circle", who: "Sumayyah A.", against: "Tariq Azmi", reason: "Unlicensed reproduction of a published tafsīr", priority: "high", state: "open", when: "1h ago", excerpt: "18 pages photographed from a print edition" },
  { id: "mq3", kind: "profile", what: "Impersonation claim", who: "Kamal R.", against: "@ustadh_kamal_free", reason: "Pretends to be a verified teacher", priority: "critical", state: "open", when: "2h ago", excerpt: "Bio copies Kamal Rahman's; solicits payments" },
  { id: "mq4", kind: "group", what: "Group description violates policy", who: "Auto-flag", against: "Debates & Polemics", reason: "Description invites sectarian attacks", priority: "normal", state: "reviewing", when: "5h ago" },
  { id: "mq5", kind: "message", what: "Harassment report in DMs", who: "Sara O.", against: "(hidden)", reason: "Pressure to move off-platform", priority: "normal", state: "resolved", when: "1d ago", excerpt: "Resolved — warning issued, messages preserved" },
  { id: "mq6", kind: "reel", what: "Weak-ḥadīth circulated as sound", who: "Yusuf A.", against: "Reel #4821", reason: "Attribution error — the reporter asks for a correction", priority: "low", state: "open", when: "1d ago", excerpt: "Creator responsive; likely fix, not removal" },
];

export type SecuritySignal = {
  id: string;
  kind: string;
  detail: string;
  level: "info" | "watch" | "alert";
  when: string;
  state: "open" | "tracking" | "cleared";
};

export const SECURITY_SIGNALS: SecuritySignal[] = [
  { id: "ss1", kind: "Credential stuffing", detail: "6 failed logins on one account from two regions within 4 minutes", level: "watch", when: "40m ago", state: "tracking" },
  { id: "ss2", kind: "Token resale pattern", detail: "Access pattern suggests shared credentials — 3 simultaneous sessions, 3 countries", level: "alert", when: "2h ago", state: "open" },
  { id: "ss3", kind: "Scraping", detail: "One IP pulled 4,800 library pages in an hour — pattern inconsistent with reading", level: "watch", when: "1d ago", state: "tracking" },
  { id: "ss4", kind: "Payment anomaly", detail: "Card testing pattern blocked at the door — 22 attempts, 0 succeeded", level: "info", when: "2d ago", state: "cleared" },
];

export const PLATFORM_HEALTH = {
  uptime: "99.98%",
  fcp: "0.28s",
  errors24h: 7,
  errorRate: "0.003%",
  activeSessions: 3120,
  liveNow: 9,
  storageUsed: "18.4 TB",
  storageCap: "40 TB",
  queueDepth: 14,
  regions: [
    { name: "MENA", load: 62 },
    { name: "Europe", load: 41 },
    { name: "West Africa", load: 33 },
    { name: "South-East Asia", load: 57 },
    { name: "Americas", load: 28 },
  ],
};

export const PLATFORM_METRICS_7D = [
  { day: "Mon", students: 41000, minutes: 184000 },
  { day: "Tue", students: 42300, minutes: 191000 },
  { day: "Wed", students: 41800, minutes: 187500 },
  { day: "Thu", students: 43900, minutes: 205000 },
  { day: "Fri", students: 46500, minutes: 231000 },
  { day: "Sat", students: 48200, minutes: 244000 },
  { day: "Sun", students: 47100, minutes: 238000 },
];

export const FLAG_LABELS: Record<string, { label: string; note: string }> = {
  "social.reels": { label: "Shorts (reels)", note: "The 30-second knowledge format" },
  "noor.voice": { label: "Noor's voice", note: "Spoken answers beside written ones" },
  "community.reactions": { label: "Word reactions", note: "Loved · Amīn · Beneficial · Beautiful" },
  "live.polls": { label: "Live polls", note: "Polls inside live rooms" },
  "live.qa": { label: "Live Q&A", note: "Question queue for hosts" },
  "tools.weather": { label: "Weather tools", note: "Location-aware weather and daylight" },
  "growth.invite": { label: "Invite engine", note: "Share cards and referral tracking" },
};

export const AUDIT_SEED: { at: string; actor: string; actorRole: string; action: string; target: string; detail?: string }[] = [
  { at: "2026-12-22T09:41:00Z", actor: "Idris Karim", actorRole: "admin", action: "feature flag", target: "live.qa → on", detail: "Enabled for all institutions" },
  { at: "2026-12-21T18:22:00Z", actor: "Sufyan Q.", actorRole: "moderator", action: "content removed", target: "Post #9912", detail: "Copyrighted scans; reporter notified" },
  { at: "2026-12-21T14:03:00Z", actor: "Idris Karim", actorRole: "admin", action: "account suspended", target: "Waleed Sarsi", detail: "7 days — live-room disruption" },
  { at: "2026-12-20T11:47:00Z", actor: "Aisha Bakr", actorRole: "owner", action: "invitation sent", target: "3 teachers", detail: "Nūr Academy winter cohort" },
  { at: "2026-12-19T08:15:00Z", actor: "System", actorRole: "admin", action: "broadcast", target: "All users", detail: "Maintenance window announced" },
];

export const REFERRAL_STATS = {
  invitesSent: 23,
  joined: 9,
  pending: 14,
  students: 5,
  teachers: 2,
  institutions: 2,
  topInvitedBy: "YOU",
  shareMilestones: [
    { id: "sm1", title: "30 lessons completed", when: "Dec 2026", claim: "Thirty lessons of light, kept." },
    { id: "sm2", title: "12-night streak", when: "Ongoing", claim: "Twelve nights in a row — the chain holds." },
    { id: "sm3", title: "al-Fātiḥah mastered", when: "Nov 2026", claim: "The Opening, learned to the letter." },
  ],
};
