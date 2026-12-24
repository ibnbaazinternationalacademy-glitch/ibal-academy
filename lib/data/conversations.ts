import type { Conversation } from "@/lib/data-core";

/* ============================================================
   THE HONESTY LAW OF CONVERSATIONS (production contract):
   - No fabricated DMs. A direct conversation is created when a
     real person actually writes to another — never seeded.
   - No class channels, no group rooms, no polls, no quizzes
     until real hands create them.
   - The messaging surface renders the server's own rooms
     (store.serverConvs) and shows an honest empty state when
     no conversation exists.
   ============================================================ */

export const CONVERSATIONS: Conversation[] = [];

/* ============================================================
   THE LABORATORY BENCH — isolated demo, never production.
   This one conversation exists only inside the gated /design
   laboratory (private, fail-closed behind middleware, noindex),
   where it showcases every message kind the chat system can
   render. It is never rendered by any production route, and it
   is labeled as a bench. Production reads only CONVERSATIONS
   (empty) and the server's own rooms.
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
