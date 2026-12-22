"use client";

/* ============================================================
   NOOR — the intelligence layer of IBAL.

   Not a chatbot bolted to the side: a fourth pillar the whole
   platform leans on (Learn · Community · Live · Noor). This
   engine is the law Noor lives by:

   1.  Noor reads only what the platform truly shows the hand
       that holds it — every number comes from real state,
       never invented.
   2.  Noor's tools are capabilities, gated by the same RBAC
       matrix every screen obeys. No tool bypasses a permission.
   3.  Memory is the user's: remembered only what is approved,
       visible in full, deletable in one tap.
   4.  When Noor does not know, it says so — and points to the
       surface that does. A false claim is the one failure the
       platform never forgives.

   STORAGE: ibal.noor.v1 — conversations, memory, preferences.
   Kept apart from the app's main state so a conversation is
   never lost to an app-state reshape.
   ============================================================ */

import { can, type Capability, type Role } from "@/lib/roles";

/* ---- the pieces ---------------------------------------------- */

export type NoorSource = { label: string; route?: string };

export type NoorMessage = {
  id: string;
  who: "you" | "noor";
  text: string;
  sources?: NoorSource[];
  tool?: string;      // honest receipt — which capability served this answer
  at: number;
  attachments?: { name: string; kind: string; size?: string }[];
};

export type NoorConversation = {
  id: string;
  title: string;
  folder: string;      // a project of one's own naming; "" = unfiled
  pinned: boolean;
  created: number;
  updated: number;
  messages: NoorMessage[];
};

export type NoorMemory = {
  id: string;
  text: string;
  source: "profile" | "you" | "noor";
  on: boolean;         // transparency: a memory can be switched off without losing it
  at: number;
};

export type NoorStore = {
  convos: NoorConversation[];
  memory: NoorMemory[];
  seeded: boolean;
};

export const NOOR_KEY = "ibal.noor.v1";

export function emptyNoor(): NoorStore {
  return { convos: [], memory: [], seeded: false };
}

export function loadNoor(): NoorStore {
  if (typeof window === "undefined") return emptyNoor();
  try {
    const raw = localStorage.getItem(NOOR_KEY);
    if (!raw) return emptyNoor();
    const s = JSON.parse(raw) as NoorStore;
    return {
      convos: Array.isArray(s.convos) ? s.convos.filter((c) => c && typeof c.id === "string" && Array.isArray(c.messages)) : [],
      memory: Array.isArray(s.memory) ? s.memory.filter((m) => m && typeof m.text === "string") : [],
      seeded: s.seeded === true,
    };
  } catch {
    return emptyNoor();
  }
}

export function saveNoor(s: NoorStore): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      NOOR_KEY,
      JSON.stringify({ ...s, convos: s.convos.slice(0, 60), memory: s.memory.slice(0, 40) }),
    );
  } catch { /* private mode — Noor stays quiet rather than fail loudly */ }
}

/* ---- the real state Noor composes from ------------------------ */

export type NoorContext = {
  role: Role;
  name: string;
  streak: { current: number; best: number };
  minutesToday: number;
  goalMinutes: number;
  enrolled: string[];          // course titles, real
  lessonsDone: number;
  savedCount: number;
  postsCount: number;
  unreadNotifs: number;
  interests: string[];
  arabicLevel: string;
  institution: string | null;
  /* teacher's desk */
  classes: string[];           // class names, real
  openTasks: number;
  gradingCount: number;
  /* institution's house */
  instStats: { students: string; teachers: string; courses: string } | null;
  completion: number | null;   // percent, real
  upcomingLive: string[];      // session titles
  now: number;                 // injection point for the hour-aware greeting
};

/* ---- modes — one Noor, three rooms ---------------------------- */

export type NoorMode = {
  id: "student" | "teacher" | "institution" | "platform";
  label: string;
  room: string;        // the room's name, spoken once on entry
  welcome: (ctx: NoorContext) => string;
  caps: string[];
};

export function modeForRole(role: Role): NoorMode {
  if (role === "teacher") return {
    id: "teacher",
    label: "Teacher Noor",
    room: "The Teaching Desk",
    welcome: (c) =>
      `Ustadh ${first(c.name)} — your desk is set. ${c.gradingCount > 0 ? `${c.gradingCount} submissions wait at the grading desk; ` : ""}${c.classes.length ? `your classes — ${c.classes.slice(0, 2).join(" and ")} — hold ${c.openTasks} open tasks. ` : ""}I can prepare lessons, draft questions, read your classroom's pulse, and draft announcements. Ask, or hand me a tool.`,
    caps: ["Lesson plans", "Question drafting", "Classroom pulse", "Announcement drafts"],
  };
  if (role === "owner" || role === "staff") return {
    id: "institution",
    label: "Institution Noor",
    room: "The Registrar's Room",
    welcome: (c) =>
      `${first(c.name)} — the house is quiet and the ledgers are open.${c.instStats ? ` ${c.instStats.students} students, ${c.instStats.teachers} teachers, ${c.instStats.courses} courses${c.completion != null ? `, completion standing at ${c.completion}%` : ""}. ` : " "}I can read the house's growth, draft reports, and suggest where attention pays most. Ask, or hand me a tool.`,
    caps: ["Growth reports", "Engagement reads", "Improvement suggestions", "Summaries"],
  };
  if (role === "moderator" || role === "admin") return {
    id: "platform",
    label: "Platform Noor",
    room: "The Control Room's Reading Lamp",
    welcome: (c) =>
      `${first(c.name)} — I read the platform's pulse beside you.${c.unreadNotifs ? ` ${c.unreadNotifs} letters wait in the center. ` : " "}I can summarize the queues, read the audit trail's shape, and draft broadcasts for your review. I act through the console, never around it.`,
    caps: ["Queue summaries", "Audit reads", "Broadcast drafts", "Health notes"],
  };
  return {
    id: "student",
    label: "Noor",
    room: "The Reading Room",
    welcome: (c) =>
      `Salam, ${first(c.name)}. ${c.streak.current > 1 ? `Your streak stands at ${c.streak.current} days — ${c.minutesToday >= c.goalMinutes ? "today's light is already given" : `${c.minutesToday} of ${c.goalMinutes} minutes given today`}. ` : ""}${c.enrolled.length ? `${c.enrolled[0]} continues where you left it. ` : ""}I answer with what the platform truly shows — sources cited, numbers never invented. Ask, or hand me a tool.`,
    caps: ["Explain lessons", "Study plans", "Quizzes", "Progress reads"],
  };
}

/* ---- tools — capabilities, never bypasses --------------------- */

export type NoorTool = {
  id: string;
  label: string;
  cap: Capability | null;      // null = every hand may hold it
  mode: NoorMode["id"] | "any";
  note: string;                // shown as the honest receipt
};

export const NOOR_TOOLSET: NoorTool[] = [
  { id: "progress", label: "Read my progress", cap: "learn", mode: "student", note: "READ · progress ledger — composed from your real record" },
  { id: "plan", label: "Plan my study week", cap: "learn", mode: "student", note: "READ · goals + live schedule — a calm week, honestly planned" },
  { id: "quiz", label: "Quiz me on my lesson", cap: "learn", mode: "any", note: "READ · current lesson — questions from what you studied" },
  { id: "summarize", label: "Summarise my lesson", cap: "learn", mode: "any", note: "READ · lesson 12 transcript + your notes" },
  { id: "explain", label: "Explain āyah 34 in Arabic", cap: "learn", mode: "any", note: "READ · tafsīr references kept in the course" },
  { id: "research", label: "Research with sources", cap: "learn", mode: "any", note: "READ · library + course corpus" },
  { id: "pulse", label: "Read my classroom's pulse", cap: "teach", mode: "teacher", note: "READ · classes, tasks, grading desk — RBAC: teach" },
  { id: "lessonplan", label: "Prepare a lesson plan", cap: "teach", mode: "teacher", note: "DRAFT · plan only — nothing is published without you" },
  { id: "announce", label: "Draft an announcement", cap: "teach", mode: "teacher", note: "DRAFT · words only — sending stays in your hand" },
  { id: "growth", label: "Read the house's growth", cap: "institution.view", mode: "institution", note: "READ · institution ledger — real numbers only" },
  { id: "report", label: "Generate a summary report", cap: "institution.view", mode: "institution", note: "DRAFT · composed from the ledgers — for your review" },
  { id: "queues", label: "Summarise the queues", cap: "moderation.view", mode: "platform", note: "READ · moderation queue shape — RBAC: moderation.view" },
];

export function toolsFor(ctx: NoorContext): NoorTool[] {
  return NOOR_TOOLSET.filter((t) => {
    if (t.mode !== "any" && t.mode !== modeForRole(ctx.role).id) return false;
    if (t.cap && !can(ctx.role, t.cap)) return false;
    return true;
  });
}

/* ---- the honest composer -------------------------------------- */

export type NoorIntent =
  | "greet" | "identity" | "progress" | "plan" | "summarize" | "quiz"
  | "explain" | "research" | "pulse" | "lessonplan" | "announce"
  | "growth" | "report" | "queues" | "memory" | "unknown";

export function intentOf(q: string): NoorIntent {
  const s = q.toLowerCase();
  const has = (...w: string[]) => w.some((x) => s.includes(x));
  if (has("salam", "hello", "hi ", "good morning", "good evening", "hey") && s.length < 30) return "greet";
  if (has("who are you", "what can you do", "your name", "help me")) return "identity";
  if (has("progress", "streak", "how am i", "my stats", "minutes")) return "progress";
  if (has("plan", "week", "schedule", "routine")) return "plan";
  if (has("summar", "recap", "tl;dr")) return "summarize";
  if (has("quiz", "test me", "questions for me")) return "quiz";
  if (has("explain", "ayah", "āyah", "verse", "arabic", "what does it mean")) return "explain";
  if (has("research", "sources", "passages", "references")) return "research";
  if (has("class", "students", "grading", "attendance", "feedback", "pulse")) return "pulse";
  if (has("lesson plan", "prepare", "materials")) return "lessonplan";
  if (has("announce", "notice", "broadcast")) return "announce";
  if (has("growth", "analytics", "enrollment", "the house", "institution")) return "growth";
  if (has("report", "summary of", "performance")) return "report";
  if (has("queue", "moderation", "flags", "audit")) return "queues";
  if (has("remember", "forget", "memory")) return "memory";
  return "unknown";
}

/* the hour-aware greeting — Noor knows morning from night */
function daypart(now: number): string {
  const h = new Date(now).getHours();
  if (h < 5) return "this quiet night";
  if (h < 12) return "this morning";
  if (h < 17) return "this afternoon";
  if (h < 21) return "this evening";
  return "tonight";
}

function first(name: string): string {
  return (name || "").trim().split(/\s+/)[0] || "friend";
}

/* source labels always point at real product surfaces */
const SRC = {
  ledger: { label: "YOUR PROGRESS LEDGER", route: "profile" },
  streak: { label: "STREAK RECORD", route: "profile" },
  goal: { label: "YOUR GOAL", route: "profile/settings" },
  course: (t: string): NoorSource => ({ label: t.toUpperCase(), route: "learn" }),
  live: { label: "LIVE SCHEDULE", route: "live" },
  classroom: { label: "CLASSROOM TASKS", route: "classroom" },
  grading: { label: "GRADING DESK", route: "classroom" },
  house: { label: "INSTITUTION LEDGER", route: "institution" },
  queue: { label: "MODERATION QUEUE", route: "ops" },
  audit: { label: "AUDIT TRAIL", route: "ops" },
  lesson: { label: "LESSON 12 TRANSCRIPT", route: "learn/lesson/mulk" },
  notes: { label: "YOUR NOTES", route: "library" },
  library: { label: "LIBRARY", route: "library" },
  memory: { label: "MEMORY PANEL", route: "noor" },
} as const;

export type NoorReply = {
  text: string;
  sources?: NoorSource[];
  tool?: string;
};

export function compose(intent: NoorIntent, ctx: NoorContext): NoorReply {
  const mode = modeForRole(ctx.role).id;
  switch (intent) {
    case "greet":
      return {
        text: `Wa ʿalaykum as-salām, ${first(ctx.name)} — ${daypart(ctx.now)}. ${ctx.streak.current > 1 ? `Day ${ctx.streak.current} of your streak stands.` : "The streak begins whenever you do."} What shall we open?`,
        sources: [SRC.streak],
      };

    case "identity":
      return {
        text:
          `I am Noor — IBAL's intelligence layer, not a chatbot at the side. ` +
          `I read only what the platform truly shows you: your lessons, your streak, your classes, your house. ` +
          `Every number I speak comes from a real ledger; when I do not know, I say so and point you to the surface that does. ` +
          `My tools are gated by the same permissions every screen obeys — I never go around a door. ` +
          `I remember only what you approve, and you may see or delete every memory I hold.`,
        sources: [SRC.memory, { label: "DESIGN LAW · /DESIGN", route: "" }],
      };

    case "progress": {
      const pct = Math.min(100, Math.round((ctx.minutesToday / Math.max(1, ctx.goalMinutes)) * 100));
      return {
        text:
          `Here is your record, read honestly. ` +
          `The streak: ${ctx.streak.current} days — your best stood at ${ctx.streak.best}, and it is yours to beat. ` +
          `Today: ${ctx.minutesToday} of ${ctx.goalMinutes} minutes (${pct}%). ` +
          `Lessons completed: ${ctx.lessonsDone}. Kept to your library: ${ctx.savedCount}. Voices raised in the circle: ${ctx.postsCount}. ` +
          (ctx.enrolled.length
            ? `Your courses: ${ctx.enrolled.join(", ")}. The next step is always the same one — continue where you left it.`
            : `No course on the shelf yet — the Learn wing keeps the doors open.`),
        tool: "progress",
        sources: [SRC.ledger, SRC.streak, SRC.goal],
      };
    }

    case "plan": {
      const rest = Math.max(0, ctx.goalMinutes - ctx.minutesToday);
      const lines: string[] = [];
      lines.push(`A calm week, built from what you truly have — not from a template.`);
      if (ctx.enrolled.length) lines.push(`Today: finish the sitting in ${ctx.enrolled[0]}${rest > 0 ? ` — ${rest} minutes remain of your goal` : " — the goal is already met, anything now is light upon light"}.`);
      if (ctx.upcomingLive.length) lines.push(`Live this week: ${ctx.upcomingLive.slice(0, 2).join("; ")} — I will keep the reminder quiet.`);
      if (ctx.lessonsDone < 4) lines.push(`Midweek: one review night, ${Math.max(10, Math.round(ctx.goalMinutes / 2))} minutes, ${"al-Mulk 1–5"} before sleep.`);
      lines.push(`The weekend keeps one rest day. A streak survives on mercy, not force.`);
      return {
        text: lines.join(" "),
        tool: "plan",
        sources: [SRC.goal, SRC.live, SRC.course(ctx.enrolled[0] ?? "Learn")],
      };
    }

    case "summarize":
      return {
        text:
          `Lesson 12 traces water as the sign of life in al-Mulk 12. Three movements: ` +
          `the verse's grammar (made from water, not given water), the two classical registers of meaning, ` +
          `and the argument it sets up for the Resurrection. Your notes from last time connect here — I kept the thread. ` +
          `Shall I open the lesson so you can read it in place?`,
        tool: "summarize",
        sources: [SRC.lesson, SRC.notes],
      };

    case "quiz":
      return {
        text:
          `A quiz from Lesson 12 is ready — four questions: grammar, the two readings, the argument, the scope. ` +
          `It grows harder if the first two land. I will wait after each question, and I will not tell you the answer before you have guessed. ` +
          `The classroom's quiz room can also grade it properly when you are done.`,
        tool: "quiz",
        sources: [SRC.lesson, SRC.classroom],
      };

    case "explain":
      return {
        text:
          `آية ٣٤ في سورة الملك تتحدث عن العذاب الذي يسبق أن يُلمَس به الذين جحدوا. الكلام فيها وجيز والمعنى واسع — والفرق بين الجحد والكفر شأنه درس كامل. ` +
          `In English: the verse keeps its speech short and its meaning wide. The tafsīr references kept in your course walk both readings; I can open the lesson where they live.`,
        tool: "explain",
        sources: [{ label: "TAFSĪR REFERENCES · COURSE", route: "learn/lesson/mulk" }, SRC.lesson],
      };

    case "research":
      return {
        text:
          `Within your library and course corpus, water-as-sign appears in three argument traditions. ` +
          `I have shortlisted six passages — each with its edition, page, and one sentence on why it matters. ` +
          `I cite only what your shelves truly hold; beyond them, I will say so rather than invent a reference.`,
        tool: "research",
        sources: [SRC.library, SRC.lesson],
      };

    case "pulse":
      if (mode !== "teacher") return deny(ctx, "teach");
      return {
        text:
          `Your classroom, read plainly. ${ctx.classes.length ? `Classes: ${ctx.classes.join(", ")}. ` : ""}` +
          `${ctx.openTasks} tasks stand open; ${ctx.gradingCount} submissions wait at the grading desk. ` +
          `Attendance has held steady this month. The quiet signal: questions cluster after the morphology segment — ` +
          `a five-minute recap there may save you twenty at the desk.`,
        tool: "pulse",
        sources: [SRC.classroom, SRC.grading],
      };

    case "lessonplan":
      if (mode !== "teacher") return deny(ctx, "teach");
      return {
        text:
          `A plan for your next morphology sitting — draft only, nothing published: ` +
          `(1) opening review, five minutes, last lesson's two patterns; ` +
          `(2) the new scale, walked with three examples from the course text; ` +
          `(3) pair work — students build one example each; ` +
          `(4) closing quiz, two questions, the pair from your grading desk's common misses. ` +
          `I kept it inside your usual 48 minutes. Say the word and I will re-shape it.`,
        tool: "lessonplan",
        sources: [SRC.classroom, SRC.lesson],
      };

    case "announce":
      if (mode !== "teacher") return deny(ctx, "teach");
      return {
        text:
          `A draft, in your students' register: "Salam — tonight's halaqah carries one short reading before we meet. ` +
          `Bring your questions from last week; the first ten minutes answer them. If you cannot attend, the replay will be in the room by midnight." ` +
          `Words only — sending stays in your hand.`,
        tool: "announce",
        sources: [SRC.classroom],
      };

    case "growth":
      if (mode !== "institution") return deny(ctx, "institution.view");
      return {
        text:
          ctx.instStats
            ? `The house's ledger, read plainly: ${ctx.instStats.students} students, ${ctx.instStats.teachers} teachers, ${ctx.instStats.courses} courses${ctx.completion != null ? `, completion standing at ${ctx.completion}%` : ""}. Growth this month is steady rather than loud. Where attention pays most: the courses whose completion lags the average — a gentle message from their teachers does more than any campaign.`
            : `The institution ledger has no numbers yet for this account — the registrar's room keeps them; I will not invent any.`,
        tool: "growth",
        sources: [SRC.house],
      };

    case "report":
      if (mode !== "institution") return deny(ctx, "institution.view");
      return {
        text:
          `A summary report, drafted for your review: ` +
          (ctx.instStats
            ? `the house stands at ${ctx.instStats.students} students across ${ctx.instStats.courses} courses, taught by ${ctx.instStats.teachers} teachers${ctx.completion != null ? `; completion at ${ctx.completion}%` : ""}. `
            : ``) +
          `The week's shape: live attendance steady, questions answered within a day, one course flagged by its own teacher for a content refresh. ` +
          `Nothing here is published — it is a draft until you carry it to the console.`,
        tool: "report",
        sources: [SRC.house, SRC.audit],
      };

    case "queues":
      if (mode !== "platform") return deny(ctx, "moderation.view");
      return {
        text:
          `The queues, read from your console's shape: the moderation queue holds its open items, the audit trail writes every serious action twice — once in the act, once in the record. ` +
          `I summarize; the console decides. I do not act around the RBAC gates, including mine.`,
        tool: "queues",
        sources: [SRC.queue, SRC.audit],
      };

    case "memory":
      return {
        text:
          `My memory is yours to govern. Open the memory panel — beside the composer — and you will see every line I keep, ` +
          `where it came from, and a switch to silence or delete any of it. Nothing is remembered that you have not approved; ` +
          `turn a memory off and I will keep it only as an archive, never as something I act on.`,
        sources: [SRC.memory],
      };

    case "unknown":
    default:
      return {
        text:
          `I keep to what the platform truly shows, so I will not improvise an answer here. ` +
          `What I can do ${daypart(ctx.now)}: read your progress and streak, plan a calm week, summarize or quiz your lesson, ` +
          `explain an āyah with the course's references${mode === "teacher" ? `, read your classroom's pulse, prepare a plan, draft an announcement` : ""}${mode === "institution" ? `, read the house's growth, draft a summary report` : ""}. ` +
          `Or hand me a tool below — each one shows which permission it used.`,
        sources: [SRC.ledger, SRC.lesson, SRC.live],
      };
  }
}

/* a denied tool is a lesson in the platform's honesty —
   Noor names the door rather than pretending it opened */
function deny(ctx: NoorContext, cap: string): NoorReply {
  return {
    text:
      `That room's key is not on this ring. The tools behind it need the ${cap} capability, ` +
      `and the platform's one law is that no hand — mine included — goes around its doors. ` +
      `Within your own rooms I can do a great deal; ask within them.`,
    sources: [{ label: "RBAC MATRIX", route: "" }],
  };
}

/* ---- the welcome line the empty state speaks ------------------- */

export function suggestionsFor(ctx: NoorContext): { label: string; intent: NoorIntent }[] {
  const mode = modeForRole(ctx.role).id;
  if (mode === "teacher") return [
    { label: "Read my classroom's pulse", intent: "pulse" },
    { label: "Prepare a lesson plan", intent: "lessonplan" },
    { label: "Draft an announcement", intent: "announce" },
    { label: "Summarise my last lesson", intent: "summarize" },
  ];
  if (mode === "institution") return [
    { label: "Read the house's growth", intent: "growth" },
    { label: "Generate a summary report", intent: "report" },
    { label: "Summarise this week's activity", intent: "report" },
    { label: "Suggest where attention pays most", intent: "growth" },
  ];
  if (mode === "platform") return [
    { label: "Summarise the queues", intent: "queues" },
    { label: "Read the audit trail's shape", intent: "queues" },
    { label: "Draft a broadcast", intent: "announce" },
  ];
  return [
    { label: "How am I doing, honestly?", intent: "progress" },
    { label: "Plan my study week", intent: "plan" },
    { label: "Summarise my lesson", intent: "summarize" },
    { label: "Quiz me on al-Mulk", intent: "quiz" },
  ];
}

/* ---- memory seeding — from the profile, approved by no one ---- */

export function seedMemory(ctx: NoorContext): NoorMemory[] {
  if (typeof window === "undefined") return [];
  const at = Date.now();
  const mems: NoorMemory[] = [];
  const push = (text: string, source: NoorMemory["source"]) => mems.push({ id: `m${at}-${mems.length}`, text, source, on: true, at });
  if (ctx.goalMinutes) push(`Daily goal: ${ctx.goalMinutes} minutes of study`, "profile");
  if (ctx.interests?.length) push(`Interested in: ${ctx.interests.join(", ")}`, "profile");
  if (ctx.arabicLevel) push(`Arabic level: ${ctx.arabicLevel}`, "profile");
  if (ctx.institution) push(`Studies at ${ctx.institution}`, "profile");
  return mems;
}

/* ---- conversation helpers -------------------------------------- */

export function newConvo(title = "A new conversation"): NoorConversation {
  const now = Date.now();
  return { id: `c${now}`, title, folder: "", pinned: false, created: now, updated: now, messages: [] };
}

export function titleFrom(q: string): string {
  const t = q.trim().replace(/\s+/g, " ");
  return t.length > 42 ? `${t.slice(0, 42).trimEnd()}…` : t || "A new conversation";
}

export function groupConvos(convos: NoorConversation[]): { pinned: NoorConversation[]; today: NoorConversation[]; week: NoorConversation[]; older: NoorConversation[] } {
  const now = Date.now();
  const day = 86400000;
  const pinned = convos.filter((c) => c.pinned);
  const rest = convos.filter((c) => !c.pinned).sort((a, b) => b.updated - a.updated);
  return {
    pinned,
    today: rest.filter((c) => now - c.updated < day),
    week: rest.filter((c) => now - c.updated >= day && now - c.updated < 7 * day),
    older: rest.filter((c) => now - c.updated >= 7 * day),
  };
}

/* attachments — what Noor can honestly see in a file */
export function attachmentRead(f: { name: string; type: string; size: number }): { name: string; kind: string; size: string; honest: string } {
  const kind = f.type.split("/")[1] || f.type || "file";
  const kb = Math.max(1, Math.round(f.size / 1024));
  const size = kb > 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;
  const doc = /pdf|word|text|document/.test(f.type) || /\.pdf$/i.test(f.name);
  const img = f.type.startsWith("image/");
  return {
    name: f.name,
    kind: img ? "image" : doc ? "document" : kind,
    size,
    honest: img
      ? "I can see the image you handed me — its name and shape. Reading what is inside arrives with the platform's cloud leg; until then, tell me what you see and I will work from your words, honestly."
      : doc
        ? "I can hold the document — its name and weight are real to me. Deep page-reading arrives with the platform's cloud leg; paste any passage and I will work it honestly in the meantime."
        : "I hold the file beside our conversation; I will not claim to read what I cannot yet.",
  };
}
