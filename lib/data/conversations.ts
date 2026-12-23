import type { Conversation, Msg, PollOption } from "@/lib/data-core";

/* ============================================================
   THE HONESTY LAW OF CONVERSATIONS (zero-trust contract):
   - No fabricated DMs. A direct conversation is created when a
     real person actually writes to another — never seeded.
   - Class channels may carry the seed faculty's real content:
     announcements a teacher genuinely "posts" as platform
     content. No replies from students who do not exist, no
     votes cast by nobody, no reactions from thin air.
   - Polls and quizzes open at zero votes; the room fills them.
   ============================================================ */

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
      { id: "voice", label: "The voice note", votes: 0 },
      { id: "quiz", label: "The quiz", votes: 0 },
      { id: "celebrate", label: "The celebration", votes: 0 },
    ] } },
    { id: "lb4", who: "od", kind: "quiz", text: "", at: "10:06", quiz: { q: "A celebration should feel…", options: ["Like a slot machine", "Like a held breath of light", "Like an alarm"], answer: 1, note: "Premium, never noisy — one moment, one language: rising sparks and an offer to keep the moment as a card." } },
    { id: "lb5", who: "noor", kind: "celebrate", text: "", at: "10:08", celebrate: { icon: "cap", head: "First live class hosted", note: "THE ROOM WAS FULL · THE WORDS ARE KEPT" } },
    { id: "lb6", who: "sa", kind: "video", text: "A clip from the halaqah — the Form VI moment.", at: "10:10", video: { label: "Halaqah — the mutual form", dur: "2:24", note: "FROM LAST NIGHT'S ROOM" } },
    { id: "lb7", who: "lt", kind: "voice", dur: 14, text: "Bench note: the waveform seeks, the speed bends time, the highlight stays.", summary: "Voice notes answer at any speed, seek to any breath, and keep highlights where Noor can find them.", at: "10:12" },
  ],
};

/* class channels — the seed faculty's own rooms. They open with
   the teacher's real content and sit quiet until real hands
   arrive. Unread badges: none. Nothing pretends to have been
   said by anyone. */
export const CONVERSATIONS: Conversation[] = [
  {
    id: "c-cl", kind: "classroom", title: "Arabic Morphology — The Classroom", members: 0,
    preview: "The teacher's desk and the cohort's room", at: "open",
    messages: [
      { id: "cl1", who: "mk", kind: "text", text: "Ahlan — this room is yours and mine. Weekly halaqahs open here; bring the drill sheet and one question of your own. I answer after class, every week.", at: "open", pinned: true },
    ],
  },
  {
    id: "c-g1", kind: "group", title: "Morphology Circle", ar: "حلقة الصرف", members: 0,
    preview: "A study circle for the scales of the verb", at: "open",
    messages: [
      { id: "g0", who: "mk", kind: "text", text: "This circle gathers everyone studying ṣarf. Share your examples, ask what you cannot name yet, and answer generously — the scales reward patience.", at: "open", pinned: true },
      { id: "g1", who: "mk", kind: "poll", text: "", at: "open", poll: { q: "When should the weekly revision halaqah gather?", options: [
        { id: "fajr", label: "After fajr", votes: 0 },
        { id: "asr", label: "After ʿasr", votes: 0 },
        { id: "maghrib", label: "After maghrib", votes: 0 },
      ] } },
    ],
  },
];
