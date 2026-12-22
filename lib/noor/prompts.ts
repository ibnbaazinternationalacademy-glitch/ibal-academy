"use client";

/* ============================================================
   NOOR — role-aware prompts.
   The suggested first words a room offers, the prompt-library
   seeds each role is born with, and the templates both. Every
   suggestion is one Noor can answer honestly today.
   ============================================================ */

import type { NoorContext, NoorModeId, NoorSavedPrompt } from "./types";
import { modeOf } from "./tools";

export function suggestionsFor(ctx: NoorContext): { label: string; hint: string }[] {
  const mode = modeOf(ctx.role);
  if (mode === "teacher") return [
    { label: "Read my classroom's pulse", hint: "classes, tasks, the grading desk" },
    { label: "Prepare a lesson plan", hint: "a draft, shaped to your sitting" },
    { label: "Draft an announcement", hint: "words only — sending stays yours" },
    { label: "Prayer times in Makkah", hint: "computed from the sun, offline" },
  ];
  if (mode === "institution") return [
    { label: "Read the house's growth", hint: "the ledger, shaped into a table" },
    { label: "Generate a summary report", hint: "a draft for your review" },
    { label: "Where does attention pay most?", hint: "completion against the average" },
    { label: "Prayer times today", hint: "computed from the sun, offline" },
  ];
  if (mode === "platform") return [
    { label: "Summarise the queues", hint: "the moderation shape, read plainly" },
    { label: "Read the audit trail's law", hint: "every serious action, twice written" },
    { label: "Draft a broadcast", hint: "words only — the console decides" },
    { label: "Prayer times today", hint: "computed from the sun, offline" },
  ];
  return [
    { label: "How am I doing, honestly?", hint: "your ledger, as a table" },
    { label: "Plan my study week", hint: "a calm week from real numbers" },
    { label: "Summarise my lesson", hint: "lesson 12, three movements" },
    { label: "Quiz me on al-Mulk", hint: "four questions, one at a time" },
  ];
}

/* the prompt library — seeds per room, saved prompts on top */
export function seedPrompts(mode: NoorModeId): NoorSavedPrompt[] {
  const common: NoorSavedPrompt[] = [
    { id: "s-common-1", name: "Explain with sources", body: "Explain this with every source named, and tell me what you cannot see.", mode: "any" },
    { id: "s-common-2", name: "Make me a quiz", body: "Quiz me on what I studied — four questions, one at a time, and wait for my answer.", mode: "any" },
    { id: "s-common-3", name: "Prayer times", body: "Prayer times in Makkah today.", mode: "any" },
  ];
  const per: Record<NoorModeId, NoorSavedPrompt[]> = {
    student: [
      { id: "s-stu-1", name: "Calm week plan", body: "Plan my study week from my real goal and live schedule — one rest day included.", mode: "student" },
      { id: "s-stu-2", name: "Honest progress read", body: "How am I doing, honestly? Show the table.", mode: "student" },
    ],
    teacher: [
      { id: "s-tea-1", name: "Lesson plan draft", body: "Prepare a lesson plan for my next morphology sitting — draft only.", mode: "teacher" },
      { id: "s-tea-2", name: "Announcement draft", body: "Draft a short announcement for tonight's halaqah — words only, I will send it.", mode: "teacher" },
    ],
    institution: [
      { id: "s-ins-1", name: "Growth report draft", body: "Generate a summary report of the house this week — draft, for my review.", mode: "institution" },
      { id: "s-ins-2", name: "Attention line", body: "Where does attention pay most right now?", mode: "institution" },
    ],
    platform: [
      { id: "s-pla-1", name: "Queue summary", body: "Summarise the moderation queues' shape.", mode: "platform" },
      { id: "s-pla-2", name: "Broadcast draft", body: "Draft a platform broadcast for review.", mode: "platform" },
    ],
  };
  return [...per[mode], ...common];
}

/* memory seeding — from the profile, approved by no one */
export function seedMemory(ctx: NoorContext): import("./types").NoorMemory[] {
  const at = Date.now();
  const mems: import("./types").NoorMemory[] = [];
  const push = (text: string, source: "profile") => mems.push({ id: `m${at}-${mems.length}`, text, source, scope: "permanent", on: true, at });
  if (ctx.goalMinutes) push(`Daily goal: ${ctx.goalMinutes} minutes of study`, "profile");
  if (ctx.interests?.length) push(`Interested in: ${ctx.interests.join(", ")}`, "profile");
  if (ctx.arabicLevel) push(`Arabic level: ${ctx.arabicLevel}`, "profile");
  if (ctx.institution) push(`Studies at ${ctx.institution}`, "profile");
  return mems;
}

/* ---- conversation helpers --------------------------------------- */

export function titleFrom(q: string): string {
  const t = q.trim().replace(/\s+/g, " ");
  return t.length > 42 ? `${t.slice(0, 42).trimEnd()}…` : t || "A new conversation";
}

export function groupConvos(convos: import("./types").NoorConversation[]): {
  pinned: import("./types").NoorConversation[];
  favorite: import("./types").NoorConversation[];
  today: import("./types").NoorConversation[];
  week: import("./types").NoorConversation[];
  older: import("./types").NoorConversation[];
} {
  const now = Date.now();
  const day = 86400000;
  const live = convos.filter((c) => !c.archived);
  const rest = live.filter((c) => !c.pinned).sort((a, b) => b.updated - a.updated);
  return {
    pinned: live.filter((c) => c.pinned).sort((a, b) => b.updated - a.updated),
    favorite: live.filter((c) => c.favorite && !c.pinned).sort((a, b) => b.updated - a.updated),
    today: rest.filter((c) => now - c.updated < day),
    week: rest.filter((c) => now - c.updated >= day && now - c.updated < 7 * day),
    older: rest.filter((c) => now - c.updated >= 7 * day),
  };
}
