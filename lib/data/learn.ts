import type { Lesson } from "@/lib/data-core";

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

