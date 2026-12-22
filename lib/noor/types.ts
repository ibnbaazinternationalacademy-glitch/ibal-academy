"use client";

/* ============================================================
   NOOR — the shared vocabulary.
   Every module in lib/noor speaks these types; the UI in
   components/noor consumes them through the store's hook.
   ============================================================ */

import type { Capability, Role } from "@/lib/roles";

/* ---- the real state Noor composes from (read-only ledgers) ---- */

export type NoorContext = {
  role: Role;
  name: string;
  streak: { current: number; best: number };
  minutesToday: number;
  goalMinutes: number;
  enrolled: string[];
  lessonsDone: number;
  savedCount: number;
  postsCount: number;
  unreadNotifs: number;
  interests: string[];
  arabicLevel: string;
  institution: string | null;
  /* teacher's desk */
  classes: string[];
  openTasks: number;
  gradingCount: number;
  /* institution's house */
  instStats: { students: string; teachers: string; courses: string } | null;
  completion: number | null;
  upcomingLive: string[];
  now: number;
};

/* ---- the rooms ------------------------------------------------ */

export type NoorModeId = "student" | "teacher" | "institution" | "platform";

export type NoorMode = {
  id: NoorModeId;
  label: string;
  room: string;
  welcome: (ctx: NoorContext) => string;
  caps: string[];
};

/* ---- messages -------------------------------------------------- */

export type NoorSource = { label: string; route?: string };

export type NoorAttachment = {
  id: string;
  name: string;
  kind: "image" | "document" | "pdf" | "text" | "markdown" | "code" | "video" | "audio" | "voice" | "file";
  size: string;
  mime: string;
  honest: string;
  preview?: string;   // data URL — images only, already compressed
};

export type NoorReceipt = {
  tool: string;
  label: string;
  note: string;
  cap?: string;
  ok: boolean;
  ms?: number;
  at: number;
};

export type NoorReasoning = { summary: string; steps?: string[] };

export type NoorMessage = {
  id: string;
  who: "you" | "noor";
  text: string;
  at: number;
  sources?: NoorSource[];
  receipts?: NoorReceipt[];
  reasoning?: NoorReasoning;
  attachments?: NoorAttachment[];
  model?: string;
  stopped?: boolean;
  edited?: boolean;
  rating?: "up" | "down" | null;
  followUps?: string[];
};

/* ---- conversations --------------------------------------------- */

export type NoorConversation = {
  id: string;
  title: string;
  folder: string;
  tags: string[];
  pinned: boolean;
  favorite: boolean;
  archived: boolean;
  temporary: boolean;
  mode: NoorModeId;
  created: number;
  updated: number;
  messages: NoorMessage[];
};

/* ---- memory ------------------------------------------------------ */

export type NoorMemory = {
  id: string;
  text: string;
  source: "profile" | "you" | "noor" | "conversation";
  scope: "permanent" | "conversation";
  on: boolean;
  at: number;
};

/* ---- tools -------------------------------------------------------- */

export type NoorTool = {
  id: string;
  label: string;
  cap: Capability | null;
  mode: NoorModeId | "any";
  note: string;
  /** true → the tool needs an online service the platform has not connected */
  requiresOnlineService?: boolean;
};

/* ---- providers ------------------------------------------------------ */

export type NoorProviderId = "local" | "openai";

export type NoorSettings = {
  provider: NoorProviderId;
  speed: "calm" | "brisk";
  showTimestamps: boolean;
  memoryEnabled: boolean;
  compact: boolean;
  openai: { baseUrl: string; apiKey: string; model: string };
};

/* ---- the store ------------------------------------------------------- */

export type NoorToolLogEntry = NoorReceipt & { question: string };

export type NoorStoreV2 = {
  v: 2;
  convos: NoorConversation[];
  memory: NoorMemory[];
  seeded: boolean;
  settings: NoorSettings;
  folders: string[];
  toolLog: NoorToolLogEntry[];
  prompts: NoorSavedPrompt[];
  scratchpad: string;
  onboarded: boolean;
};

/* ---- the prompt library ------------------------------------------------ */

export type NoorSavedPrompt = { id: string; name: string; body: string; mode: NoorModeId | "any" };
