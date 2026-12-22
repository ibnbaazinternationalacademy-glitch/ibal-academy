import type { Conversation, Msg, MsgKind, PollOption } from "@/lib/data-core";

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

