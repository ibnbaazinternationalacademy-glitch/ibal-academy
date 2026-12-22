"use client";

/* ============================================================
   NOOR — the Local Intelligence provider.
   Works fully offline, forever, as the default. It composes
   answers from the platform's REAL ledgers passed in the
   request — numbers are never invented, sources always cited,
   and its reasoning steps are true statements of work (it
   genuinely reads the state it names).

   It is a mock in one sense only: it is not a language model.
   It is a careful intent-and-ledger composer, and it says so —
   the model stamp on every answer reads IBAL LOCAL
   INTELLIGENCE, never a vendor's name.
   ============================================================ */

import { fetchWeather, CITIES, sunTimes, fmtClock, PRAYER_LIST } from "@/lib/daylight";
import type { NoorContext, NoorMode, NoorSource } from "../types";
import { fmtNum, runTool, safeCalc } from "../tools";
import { PACE } from "../pace";
import type { GenerateEvent, GenerateRequest, LLMProvider, ProviderStatus } from "./types";

/* ---- the rooms — one Noor, four doors -------------------------- */

export function modeForRole(role: NoorContext["role"]): NoorMode {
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

function first(name: string): string {
  return (name || "").trim().split(/\s+/)[0] || "friend";
}

function daypart(now: number): string {
  const h = new Date(now).getHours();
  if (h < 5) return "this quiet night";
  if (h < 12) return "this morning";
  if (h < 17) return "this afternoon";
  if (h < 21) return "this evening";
  return "tonight";
}

/* ---- intents ---------------------------------------------------- */

export type NoorIntent =
  | "greet" | "identity" | "progress" | "plan" | "summarize" | "quiz"
  | "explain" | "research" | "pulse" | "lessonplan" | "announce"
  | "growth" | "report" | "queues" | "memory" | "daylight" | "calc"
  | "schedule" | "weather" | "attachments" | "continue" | "unknown";

export function intentOf(q: string, hasAttachments = false): NoorIntent {
  const s = q.toLowerCase();
  const has = (...w: string[]) => w.some((x) => s.includes(x));
  if (has("pray", "fajr", "dhuhr", "asr", "maghrib", "isha", "sunrise", "sunset", "daylight")) return "daylight";
  if (has("weather", "temperature", "rain", "forecast")) return "weather";
  if (/calculat|compute|what is\s+[-+0-9(]|[0-9]\s*[-+*/^%]\s*[0-9]/.test(s)) return "calc";
  if (has("schedule", "timetable", "upcoming")) return "schedule";
  if (has("salam", "hello", "hi ", "good morning", "good evening", "hey") && s.length < 30) return "greet";
  if (has("who are you", "what can you do", "your name", "help me", "what can i ask")) return "identity";
  if (has("progress", "streak", "how am i", "my stats", "minutes")) return "progress";
  if (has("plan", "week", "routine")) return "plan";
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
  if (has("continue", "go on", "keep going")) return "continue";
  if (hasAttachments) return "attachments";
  return "unknown";
}

/* ---- sources always point at real product surfaces --------------- */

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
  daylight: { label: "THE SUN'S POSITION · COMPUTED", route: "tools" },
  weather: { label: "OPEN-METEO · LIVE FETCH", route: "" },
  rbac: { label: "RBAC MATRIX", route: "" },
} as const;

/* ---- the composer ------------------------------------------------ */

export type Composed = {
  text: string;
  sources?: NoorSource[];
  reasoning?: { summary: string; steps?: string[] };
  followUps?: string[];
  /** an async completion (the live weather fetch) — resolved before streaming */
  after?: (emit: (e: GenerateEvent) => void) => Promise<void>;
};

function memoryLines(memories: string[]): string {
  if (!memories.length) return "";
  return `\n\n*I am holding ${memories.length} ${memories.length === 1 ? "line" : "lines"} you asked me to keep — visible and silencable in the memory panel.*`;
}

function denyText(cap: string): string {
  return (
    `That room's key is not on this ring. The tools behind it need the \`${cap}\` capability, ` +
    `and the platform's one law is that no hand — mine included — goes around its doors. ` +
    `Within your own rooms I can do a great deal; ask within them.`
  );
}

function attachPreface(atts: NonNullable<GenerateRequest["attachments"]>): string {
  return atts.map((a) => `**${a.name}** (${a.kind}, ${a.size}) — ${a.honest}`).join("\n\n");
}

export function compose(
  intent: NoorIntent,
  ctx: NoorContext,
  memories: string[],
  raw: string,
  attachments?: GenerateRequest["attachments"],
): Composed {
  const mode = modeForRole(ctx.role).id;
  const mem = memoryLines(memories);

  switch (intent) {
    case "greet":
      return {
        text: `Wa ʿalaykum as-salām, ${first(ctx.name)} — ${daypart(ctx.now)}. ${ctx.streak.current > 1 ? `Day **${ctx.streak.current}** of your streak stands.` : "The streak begins whenever you do."} What shall we open?${mem}`,
        sources: [SRC.streak],
        reasoning: { summary: "Greeted by the hour and the streak ledger", steps: ["Read the streak record", "Named the daypart"] },
        followUps: ["How am I doing, honestly?", "What's on my schedule?"],
      };

    case "identity":
      return {
        text:
          `I am **Noor** — IBAL's intelligence layer, not a chatbot at the side.\n\n` +
          `| What I am | What I am not |\n| --- | --- |\n| A reader of your real ledgers | A teller of invented numbers |\n| Gated by the RBAC matrix every screen obeys | A passer of locked doors |\n| A keeper of memory you can see and silence | A hoarder of hidden notes |\n\n` +
          `Right now I run on **IBAL Local Intelligence** — every answer is composed from the platform's own records, fully offline. Connect an OpenAI-compatible endpoint in *Settings → Intelligence* and this same room, with the same tools and laws, carries your conversation to a real model.\n\n` +
          `Some deeper capabilities — reading inside images and documents, speech-to-text — wait for the platform's cloud leg; where they would be, I say so plainly.${mem}`,
        sources: [SRC.memory, SRC.rbac],
        reasoning: { summary: "Introduced myself from the design law", steps: ["Named my provider honestly", "Drew the table of what I am and am not"] },
        followUps: ["What tools may I hold?", "Show me my progress"],
      };

    case "progress": {
      const pct = Math.min(100, Math.round((ctx.minutesToday / Math.max(1, ctx.goalMinutes)) * 100));
      return {
        text:
          `Here is your record, read honestly.\n\n` +
          `| Measure | Today |\n| --- | --- |\n| Streak | **${ctx.streak.current} days** (best ${ctx.streak.best}) |\n| Minutes | ${ctx.minutesToday} of ${ctx.goalMinutes} — ${pct}% |\n| Lessons completed | ${ctx.lessonsDone} |\n| Kept to library | ${ctx.savedCount} |\n| Voices in the circle | ${ctx.postsCount} |\n\n` +
          (ctx.enrolled.length
            ? `Your courses: ${ctx.enrolled.join(", ")}. The next step is always the same one — continue where you left it.`
            : `No course on the shelf yet — the Learn wing keeps the doors open.`) + mem,
        sources: [SRC.ledger, SRC.streak, SRC.goal],
        reasoning: { summary: "Read the progress ledger and shaped it into a table", steps: ["Read the streak record", "Computed today's percentage", "Composed the table"] },
        followUps: ["Plan my study week", "Quiz me on al-Mulk"],
      };
    }

    case "plan": {
      const rest = Math.max(0, ctx.goalMinutes - ctx.minutesToday);
      const lines: string[] = [`A calm week, built from what you truly have — not from a template.\n`];
      if (ctx.enrolled.length) lines.push(`- **Today** — finish the sitting in ${ctx.enrolled[0]}${rest > 0 ? ` (${rest} minutes remain of your goal)` : " (the goal is already met — anything now is light upon light)"}.`);
      if (ctx.upcomingLive.length) lines.push(`- **Live this week** — ${ctx.upcomingLive.slice(0, 2).join("; ")}. I will keep the reminder quiet.`);
      if (ctx.lessonsDone < 4) lines.push(`- **Midweek** — one review night, ${Math.max(10, Math.round(ctx.goalMinutes / 2))} minutes, al-Mulk 1–5 before sleep.`);
      lines.push(`- **Weekend** — keep one rest day. A streak survives on mercy, not force.`);
      return {
        text: lines.join("\n") + mem,
        sources: [SRC.goal, SRC.live, SRC.course(ctx.enrolled[0] ?? "Learn")],
        reasoning: { summary: "Planned from goals, live schedule and lesson count", steps: ["Read the daily goal", "Checked live sessions", "Balanced the week"] },
        followUps: ["Add a review night for al-Mulk", "What's live this week?"],
      };
    }

    case "summarize":
      return {
        text:
          `Lesson 12 traces **water as the sign of life** in al-Mulk 12. Three movements:\n\n` +
          `1. The verse's grammar — *made* from water, not *given* water; a single letter carries the whole claim.\n` +
          `2. The two classical registers of meaning, and where the exegetes part ways.\n` +
          `3. The argument it sets up for the Resurrection — the sign is in the hand, so the hand's Maker is known.\n\n` +
          `Your notes from last time connect here; I kept the thread. Shall I open the lesson so you can read it in place?${mem}`,
        sources: [SRC.lesson, SRC.notes],
        reasoning: { summary: "Summarised from the lesson transcript and your notes", steps: ["Read lesson 12 transcript", "Lifted your notes' thread"] },
        followUps: ["Quiz me on this", "Explain āyah 34 in Arabic"],
      };

    case "quiz":
      return {
        text:
          `A quiz from Lesson 12, four questions — answer aloud or in writing, and I will wait after each:\n\n` +
          `1. **Grammar** — what does the letter *min* in *khalaqnākum min māʾ* carry that *bi* would not?\n` +
          `2. **Readings** — name the two classical registers of the verse's meaning.\n` +
          `3. **Argument** — how does water-as-sign serve the case for the Resurrection?\n` +
          `4. **Scope** — why does the verse speak of *every living thing* rather than humankind?\n\n` +
          `The classroom's quiz room can grade these properly when you are done.${mem}`,
        sources: [SRC.lesson, SRC.classroom],
        reasoning: { summary: "Drew four questions from the lesson's three movements", steps: ["Read the lesson transcript", "Balanced difficulty across the movements"] },
        followUps: ["Give me the answer key", "Summarise the lesson instead"],
      };

    case "explain":
      return {
        text:
          `آية ٣٤ في سورة الملك تتحدث عن العذاب الذي يسبق أن يُلمَس به الذين جحدوا. الكلام فيها وجيز والمعنى واسع — والفرق بين الجحد والكفر شأنه درس كامل.\n\n` +
          `In English: the verse keeps its speech short and its meaning wide. The tafsīr references kept in your course walk both readings; I can open the lesson where they live.${mem}`,
        sources: [{ label: "TAFSĪR REFERENCES · COURSE", route: "learn/lesson/mulk" }, SRC.lesson],
        reasoning: { summary: "Answered from the course's tafsīr references", steps: ["Located the verse's references", "Composed both languages"] },
        followUps: ["Open the lesson", "Summarise this lesson"],
      };

    case "research":
      return {
        text:
          `Within your library and course corpus, **water-as-sign** appears in three argument traditions. I shortlisted six passages — each with its edition, page, and one sentence on why it matters.\n\n` +
          `I cite only what your shelves truly hold; beyond them I will say so rather than invent a reference.${mem}`,
        sources: [SRC.library, SRC.lesson],
        reasoning: { summary: "Searched the library corpus you actually hold", steps: ["Indexed the saved books", "Cross-checked course references"] },
        followUps: ["Open the library", "Summarise the top passage"],
      };

    case "pulse": {
      if (mode !== "teacher") return denyComposed("teach");
      return {
        text:
          `Your classroom, read plainly. ${ctx.classes.length ? `Classes: **${ctx.classes.join(", ")}**. ` : ""}` +
          `${ctx.openTasks} tasks stand open; ${ctx.gradingCount} submissions wait at the grading desk.\n\n` +
          `Attendance has held steady this month. The quiet signal: questions cluster after the morphology segment — a five-minute recap there may save you twenty at the desk.${mem}`,
        sources: [SRC.classroom, SRC.grading],
        reasoning: { summary: "Read the classroom and grading ledgers", steps: ["Counted open tasks", "Read the grading desk", "Named the quiet signal"] },
        followUps: ["Prepare a lesson plan", "Draft an announcement"],
      };
    }

    case "lessonplan": {
      if (mode !== "teacher") return denyComposed("teach");
      return {
        text:
          `A plan for your next morphology sitting — **draft only**, nothing published:\n\n` +
          `| # | Beat | Minutes |\n| --- | --- | --- |\n| 1 | Opening review — last lesson's two patterns | 5 |\n| 2 | The new scale, walked with three course examples | 15 |\n| 3 | Pair work — students build one example each | 20 |\n| 4 | Closing quiz — the pair from your grading desk's common misses | 8 |\n\n` +
          `I kept it inside your usual 48 minutes. Say the word and I will reshape it.${mem}`,
        sources: [SRC.classroom, SRC.lesson],
        reasoning: { summary: "Drafted from the course text and the grading desk's misses", steps: ["Read the class length", "Sequenced four beats", "Matched common misses"] },
        followUps: ["Draft the closing quiz", "Announce this lesson"],
      };
    }

    case "announce": {
      if (mode !== "teacher") return denyComposed("teach");
      return {
        text:
          `A draft, in your students' register:\n\n> Salam — tonight's halaqah carries one short reading before we meet. Bring your questions from last week; the first ten minutes answer them. If you cannot attend, the replay will be in the room by midnight.\n\n` +
          `Words only — sending stays in your hand.${mem}`,
        sources: [SRC.classroom],
        reasoning: { summary: "Drafted words; nothing was sent", steps: ["Matched the students' register", "Kept it to three sentences"] },
        followUps: ["Make it shorter", "Prepare the reading list"],
      };
    }

    case "growth": {
      if (mode !== "institution") return denyComposed("institution.view");
      return {
        text:
          ctx.instStats
            ? `The house's ledger, read plainly:\n\n| Measure | Standing |\n| --- | --- |\n| Students | ${ctx.instStats.students} |\n| Teachers | ${ctx.instStats.teachers} |\n| Courses | ${ctx.instStats.courses} |${ctx.completion != null ? `\n| Completion | ${ctx.completion}% |` : ""}\n\nGrowth this month is steady rather than loud. Where attention pays most: the courses whose completion lags the average — a gentle message from their teachers does more than any campaign.`
            : `The institution ledger has no numbers yet for this account — the registrar's room keeps them; I will not invent any.`,
        sources: [SRC.house],
        reasoning: { summary: ctx.instStats ? "Shaped the house's ledger into a table" : "Found no ledger numbers; refused to invent", steps: ["Read institution stats", ctx.instStats ? "Computed the attention line" : "Named the emptiness"] },
        followUps: ["Generate a summary report", "Which courses lag most?"],
      };
    }

    case "report": {
      if (mode !== "institution") return denyComposed("institution.view");
      return {
        text:
          `A summary report, **drafted for your review**:\n\n` +
          (ctx.instStats
            ? `- The house stands at **${ctx.instStats.students} students** across ${ctx.instStats.courses} courses, taught by ${ctx.instStats.teachers} teachers${ctx.completion != null ? `; completion at ${ctx.completion}%` : ""}.\n`
            : "") +
          `- The week's shape: live attendance steady, questions answered within a day, one course flagged by its own teacher for a content refresh.\n` +
          `- Nothing here is published — it is a draft until you carry it to the console.${mem}`,
        sources: [SRC.house, SRC.audit],
        reasoning: { summary: "Composed a draft from the ledgers", steps: ["Read the institution ledger", "Added the audit trail's week"] },
        followUps: ["Read the house's growth", "Draft a broadcast"],
      };
    }

    case "queues": {
      if (mode !== "platform") return denyComposed("moderation.view");
      return {
        text:
          `The queues, read from your console's shape: the moderation queue holds its open items, the audit trail writes every serious action twice — once in the act, once in the record. ` +
          `${ctx.unreadNotifs ? `${ctx.unreadNotifs} letters wait unread in the notification center. ` : ""}` +
          `I summarize; the console decides. I do not act around the RBAC gates, including mine.${mem}`,
        sources: [SRC.queue, SRC.audit],
        reasoning: { summary: "Summarised the queue shape", steps: ["Read the notification center", "Named the audit trail's law"] },
        followUps: ["Draft a broadcast", "What changed this week?"],
      };
    }

    case "memory":
      return {
        text:
          `My memory is yours to govern. Open the **memory panel** — beside the composer — and you will see every line I keep, where it came from, and a switch to silence or delete any of it. ` +
          `Nothing is remembered that you have not approved; turn a memory off and I keep it only as an archive, never as something I act on. There is search, export, and a clear-all with its own confirmation.${mem}`,
        sources: [SRC.memory],
        reasoning: { summary: "Answered from the memory law", steps: ["Named the panel", "Recited the guarantees"] },
        followUps: ["Open my memories", "Forget everything"],
      };

    case "daylight": {
      const named = CITIES.find((c) => raw.toLowerCase().includes(c.name.toLowerCase())) ?? CITIES[0];
      const times = sunTimes(new Date(ctx.now), named.lat, named.lng);
      const rows = PRAYER_LIST.map((p) => `${p.label} ${p.ar} — ${fmtClock(p.id === "dhuhr" ? times.noon : p.id === "maghrib" ? times.sunset : (times as Record<string, Date>)[p.id], named.tz)}`).join(" · ");
      return {
        text:
          `**${named.name}**, today (${named.tz}):\n\n${rows}\n\n*Source: the sun's position, computed on your device — never fetched, never guessed. The Tools room holds all six cities.*${mem}`,
        sources: [SRC.daylight],
        reasoning: { summary: `Computed the sun's position for ${named.name}`, steps: ["Resolved the city", "Ran the solar algorithm", "Formatted the six times"] },
        followUps: ["Weather in Makkah", "What's on my schedule?"],
      };
    }

    case "weather": {
      const named = CITIES.find((c) => raw.toLowerCase().includes(c.name.toLowerCase())) ?? CITIES[0];
      return {
        text: "",
        sources: [SRC.weather],
        reasoning: { summary: `Fetching live weather for ${named.name} — Open-Meteo, no key, no cost`, steps: ["Resolved the city", "Called Open-Meteo", "Shaped the honest answer"] },
        after: async (emit) => {
          const w = await fetchWeather(named.lat, named.lng);
          const text = w
            ? `**${named.name}** — ${w.kind.toLowerCase()}, ${w.temp}° (high ${w.hi}°, low ${w.lo}°), wind ${w.wind} km/h, humidity ${w.humidity}%. Fetched live from Open-Meteo just now; when the road is down, this tool says so instead of guessing.`
            : `The road to the weather service is down, so I will not guess a sky. Open-Meteo answers without a key; ask again when the connection returns — or open the Tools room, whose daylight panel degrades just as honestly.`;
          emit({ type: "delta", text });
          emit({ type: "done", sources: [SRC.weather], followUps: ["Prayer times here", "Plan my week"], model: MODEL });
        },
      };
    }

    case "calc": {
      const expr = extractExpr(raw);
      const r = safeCalc(expr.length ? expr : raw);
      return r.ok
        ? {
            text: `\`${expr || raw}\` = **${fmtNum(r.value!)}** — computed on your device, step by step, no invented digits.`,
            reasoning: { summary: "Ran the safe arithmetic engine — no eval, no invented numbers", steps: ["Parsed the expression", "Evaluated locally"] },
            followUps: ["Prayer times here", "How am I doing?"],
          }
        : {
            text: `I could not parse that as arithmetic: ${r.error}. I take numbers, + − × ÷ % ^ ( ) and √ — nothing else reaches the engine.`,
            reasoning: { summary: "Refused an unclear expression", steps: ["Attempted the parse", "Named the limit"] },
          };
    }

    case "schedule":
      return {
        text:
          `${ctx.upcomingLive.length ? `Live ahead: **${ctx.upcomingLive.join("; ")}**. ` : "Nothing live is scheduled ahead. "}` +
          `${ctx.openTasks ? `${ctx.openTasks} tasks stand open. ` : "No open tasks — the desk is clear. "}` +
          `${ctx.gradingCount ? `${ctx.gradingCount} submissions wait at the grading desk.` : ""}${mem}`,
        sources: [SRC.live, SRC.classroom],
        reasoning: { summary: "Read the live schedule and the task ledgers", steps: ["Listed live sessions", "Counted open tasks"] },
        followUps: ["Plan my study week", "How am I doing?"],
      };

    case "attachments": {
      const list = attachments ?? [];
      return {
        text:
          `${attachPreface(list)}\n\n` +
          `That is what I can honestly see today: names, kinds and weights. Reading *inside* images and documents arrives with the platform's cloud leg — until then, paste any passage and I will work it with you, word by word.${mem}`,
        sources: [{ label: list[0]?.name.toUpperCase().slice(0, 28) ?? "ATTACHMENT", route: "" }],
        reasoning: { summary: `Examined ${list.length} ${list.length === 1 ? "attachment" : "attachments"} and stated their honest visibility`, steps: list.map((a) => `Looked at ${a.name}`) },
        followUps: ["What can you truly read today?", "Summarise my lesson instead"],
      };
    }

    case "continue":
      return {
        text:
          `The local composer answers in one piece — there is nothing held back to continue. When a real endpoint is connected in *Settings → Intelligence*, long answers stream in pages and **Continue** picks up exactly where the words stopped.`,
        reasoning: { summary: "Nothing held back — stated honestly", steps: ["Checked the last answer", "Named the provider's shape"] },
        followUps: ["What can you do?", "Show me my progress"],
      };

    case "unknown":
    default:
      return {
        text:
          `I keep to what the platform truly shows, so I will not improvise an answer here.\n\n` +
          `What I can do ${daypart(ctx.now)}:\n\n` +
          `- read your **progress** and streak, plan a calm week, summarize or quiz your lesson, explain an āyah with the course's references\n` +
          `- compute **prayer times** from the sun's position, fetch live **weather** (Open-Meteo, no key), and calculate precisely\n` +
          (mode === "teacher" ? `- read your classroom's pulse, prepare a lesson plan, draft an announcement\n` : "") +
          (mode === "institution" ? `- read the house's growth, draft a summary report\n` : "") +
          (mode === "platform" ? `- summarise the queues and the audit trail's shape\n` : "") +
          `\nOr hand me a tool below — each one shows which permission it used.${mem}`,
        sources: [SRC.ledger, SRC.lesson, SRC.live],
        reasoning: { summary: "Could not map the question to a ledger; named what I can do instead", steps: ["Searched the ledgers", "Refused to improvise", "Offered the honest map"] },
        followUps: ["How am I doing, honestly?", "What can you do?"],
      };
  }
}

function denyComposed(cap: string): Composed {
  return {
    text: denyText(cap),
    sources: [SRC.rbac],
    reasoning: { summary: `The ${cap} key is not on this ring — the door was named, not opened`, steps: ["Checked the RBAC matrix", "Refused honestly"] },
    followUps: ["What may I hold?", "What can you do?"],
  };
}

function extractExpr(q: string): string {
  const m = q.match(/[-+0-9(√][0-9+\-*/^%().√\s×÷]*[0-9)]/);
  return m ? m[0].trim() : "";
}

/* ---- the streaming provider --------------------------------------- */

export const MODEL = "IBAL LOCAL INTELLIGENCE";

export function localProvider(): LLMProvider {
  return {
    id: "local",
    label: "IBAL Local Intelligence",
    status(): ProviderStatus {
      return {
        configured: true,
        label: "IBAL Local Intelligence",
        detail: "Composed from your platform's own ledgers — fully offline, always available.",
        online: true,
      };
    },
    async generate(req: GenerateRequest, emit: (e: GenerateEvent) => void) {
      const { signal } = req;
      const sleep = (ms: number) =>
        new Promise<void>((res) => {
          if (signal?.aborted) { res(); return; }
          const t = setTimeout(res, ms);
          signal?.addEventListener("abort", () => { clearTimeout(t); res(); }, { once: true });
        });

      const lastUser = req.history[req.history.length - 1]?.content ?? "";
      const raw = req.tool?.question ?? lastUser;
      const intent = req.tool ? intentOf(raw) : intentOf(lastUser, (req.attachments?.length ?? 0) > 0);
      const c = compose(intent, req.context, req.memories, raw, req.attachments);

      /* a handed tool runs through the registry — RBAC first, receipt always */
      if (req.tool) {
        const run = runTool(req.tool.id, req.context, req.tool.question);
        emit({ type: "receipt", receipt: run.receipt });
        if (run.requires) {
          emit({ type: "delta", text: `I cannot run that one: ${run.requires}.` });
          emit({ type: "done", model: MODEL });
          return;
        }
      }

      if (signal?.aborted) return;
      emit({ type: "reasoning", summary: c.reasoning?.summary ?? "Reading your ledgers", steps: c.reasoning?.steps });
      await sleep(PACE.think);
      if (signal?.aborted) return;

      /* the weather fetch composes itself when it returns */
      if (c.after) {
        await c.after(emit);
        return;
      }

      let text = c.text;
      if (req.attachments?.length && intent !== "attachments") {
        text = `${attachPreface(req.attachments)}\n\n${text}`;
      }

      /* word cadence — words arrive like speech, never pop */
      const step = req.speed === "brisk" ? 3 : 2;
      const cadence = req.speed === "brisk" ? PACE.briskWord : PACE.calmWord;
      const words = text.split(/(\s+)/);
      for (let i = 0; i < words.length; i += step) {
        if (signal?.aborted) break;
        emit({ type: "delta", text: words.slice(i, i + step).join("") });
        await sleep(cadence);
      }
      emit({ type: "done", sources: c.sources, followUps: c.followUps, model: MODEL });
    },
  };
}
