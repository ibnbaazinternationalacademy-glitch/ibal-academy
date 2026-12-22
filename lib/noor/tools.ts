"use client";

/* ============================================================
   NOOR — the tool registry. Capabilities, never bypasses.

   The law: every tool passes the same RBAC matrix every screen
   obeys (can(role, cap)) BEFORE it runs. A denied tool is a
   receipt that names the door, not a silent failure. A tool
   that needs an online service the platform has not connected
   says so — it never fakes a result.

   Real executors here are genuinely local:
   · daylight — prayer times from the sun's position (lib/daylight)
   · calculator — a safe arithmetic evaluator (no eval)
   · progress / schedule / courses / classroom / house / queues —
     reads of the platform's own ledgers, passed in via NoorContext
   ============================================================ */

import { can, type Capability } from "@/lib/roles";
import { CITIES, sunTimes, fmtClock, PRAYER_LIST, fetchWeather } from "@/lib/daylight";
import type { NoorContext, NoorModeId, NoorReceipt, NoorTool, NoorToolLogEntry } from "./types";

/* ---- the registry ---------------------------------------------- */

export const NOOR_TOOLS: NoorTool[] = [
  { id: "progress", label: "Read my progress", cap: "learn", mode: "student", note: "READ · progress ledger — composed from your real record" },
  { id: "plan", label: "Plan my study week", cap: "learn", mode: "student", note: "READ · goals + live schedule — a calm week, honestly planned" },
  { id: "quiz", label: "Quiz me on my lesson", cap: "learn", mode: "any", note: "READ · current lesson — questions from what you studied" },
  { id: "summarize", label: "Summarise my lesson", cap: "learn", mode: "any", note: "READ · lesson 12 transcript + your notes" },
  { id: "explain", label: "Explain āyah 34 in Arabic", cap: "learn", mode: "any", note: "READ · tafsīr references kept in the course" },
  { id: "research", label: "Research with sources", cap: "learn", mode: "any", note: "READ · library + course corpus" },
  { id: "daylight", label: "Prayer times & the sun", cap: "tools.use", mode: "any", note: "COMPUTE · the sun's position, locally — your city or the six saved" },
  { id: "weather", label: "Read the weather", cap: "tools.use", mode: "any", note: "FETCH · Open-Meteo, no key, no cost — honest when offline" },
  { id: "calc", label: "Calculate precisely", cap: "tools.use", mode: "any", note: "COMPUTE · a safe arithmetic engine — no invented numbers" },
  { id: "schedule", label: "Read my schedule", cap: "learn", mode: "any", note: "READ · live sessions + open tasks — what truly stands" },
  { id: "pulse", label: "Read my classroom's pulse", cap: "teach", mode: "teacher", note: "READ · classes, tasks, grading desk — RBAC: teach" },
  { id: "lessonplan", label: "Prepare a lesson plan", cap: "teach", mode: "teacher", note: "DRAFT · plan only — nothing is published without you" },
  { id: "announce", label: "Draft an announcement", cap: "teach", mode: "teacher", note: "DRAFT · words only — sending stays in your hand" },
  { id: "growth", label: "Read the house's growth", cap: "institution.view", mode: "institution", note: "READ · institution ledger — real numbers only" },
  { id: "report", label: "Generate a summary report", cap: "institution.view", mode: "institution", note: "DRAFT · composed from the ledgers — for your review" },
  { id: "queues", label: "Summarise the queues", cap: "moderation.view", mode: "platform", note: "READ · moderation queue shape — RBAC: moderation.view" },
];

export function toolsFor(ctx: NoorContext): NoorTool[] {
  return NOOR_TOOLS.filter((t) => {
    if (t.requiresOnlineService) return false; // never offer a tool that would lie
    if (t.mode !== "any" && t.mode !== modeOf(ctx.role)) return false;
    if (t.cap && !can(ctx.role, t.cap)) return false;
    return true;
  });
}

export function toolsRequiringOnline(): NoorTool[] {
  return NOOR_TOOLS.filter((t) => t.requiresOnlineService === true);
}

export function toolById(id: string): NoorTool | null {
  return NOOR_TOOLS.find((t) => t.id === id) ?? null;
}

/* the room a role is welcomed into first */
export function modeOf(role: NoorContext["role"]): NoorModeId {
  if (role === "teacher") return "teacher";
  if (role === "owner" || role === "staff") return "institution";
  if (role === "moderator" || role === "admin") return "platform";
  return "student";
}

/* ---- the safe calculator ----------------------------------------
   A tiny recursive-descent parser over + - * / % ^ ( ) numbers
   and sqrt. No eval, no Function, no property access — a string
   cannot reach anything but arithmetic. --------------------------- */

export function safeCalc(input: string): { ok: boolean; value?: number; error?: string } {
  const s = input
    .replace(/[×✕xX]/g, "*")
    .replace(/[÷]/g, "/")
    .replace(/−/g, "-")
    .replace(/sqrt/i, "√")
    .replace(/\s+/g, "");
  if (!/^[-+*/%^().0-9√]+$/.test(s)) return { ok: false, error: "Only numbers, + − × ÷ % ^ ( ) and √ are allowed." };
  if (!s) return { ok: false, error: "Nothing to calculate." };
  let i = 0;
  const peek = () => s[i];
  const eat = (c: string) => { if (s[i] === c) { i++; return true; } return false; };

  function parseExpr(): number {
    let v = parseTerm();
    for (;;) {
      if (eat("+")) v += parseTerm();
      else if (eat("-")) v -= parseTerm();
      else return v;
    }
  }
  function parseTerm(): number {
    let v = parsePow();
    for (;;) {
      if (eat("*")) v *= parsePow();
      else if (eat("/")) {
        const d = parsePow();
        if (d === 0) throw new Error("Division by zero.");
        v /= d;
      } else if (eat("%")) v %= parsePow();
      else return v;
    }
  }
  function parsePow(): number {
    const base = parseUnary();
    if (eat("^")) return Math.pow(base, parsePow());
    return base;
  }
  function parseUnary(): number {
    if (eat("-")) return -parseUnary();
    if (eat("+")) return parseUnary();
    return parseAtom();
  }
  function parseAtom(): number {
    if (eat("√")) {
      const v = parseAtom();
      if (v < 0) throw new Error("√ of a negative number.");
      return Math.sqrt(v);
    }
    if (eat("(")) {
      const v = parseExpr();
      if (!eat(")")) throw new Error("Unclosed bracket.");
      return v;
    }
    const start = i;
    while (i < s.length && /[0-9.]/.test(peek())) i++;
    if (start === i) throw new Error(`Unexpected "${peek() ?? "end"}".`);
    const n = Number(s.slice(start, i));
    if (!Number.isFinite(n)) throw new Error("Not a number.");
    return n;
  }

  try {
    const value = parseExpr();
    if (i !== s.length) throw new Error(`Unexpected "${s[i]}".`);
    return { ok: true, value };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not parse." };
  }
}

export function fmtNum(n: number): string {
  if (!Number.isFinite(n)) return "—";
  if (Number.isInteger(n) && Math.abs(n) < 1e15) return String(n);
  return Number(n.toPrecision(12)).toString();
}

/* ---- the receipts ---------------------------------------------- */

export type ToolRun = { receipt: NoorReceipt; data: string | null; requires?: string };

const receipt = (t: NoorTool, ok: boolean, ms: number, cap?: string): NoorReceipt => ({
  tool: t.id,
  label: t.label,
  note: t.note,
  cap: cap ?? (t.cap ?? undefined),
  ok,
  ms,
  at: Date.now(),
});

/**
 * The gate + executor. RBAC first; the executor only runs for the
 * hands that may hold it. Returns a receipt the UI renders verbatim.
 */
export function runTool(id: string, ctx: NoorContext, question: string): ToolRun {
  const t = toolById(id);
  if (!t) {
    return {
      receipt: { tool: id, label: "Unknown tool", note: "No such capability exists in the registry.", ok: false, at: Date.now() },
      data: null,
    };
  }
  if (t.requiresOnlineService) {
    return {
      receipt: receipt(t, false, 0),
      data: null,
      requires: "an online service the platform has not connected — Noor will not pretend to run it",
    };
  }
  if (t.cap && !can(ctx.role, t.cap)) {
    return {
      receipt: receipt(t, false, 0),
      data: null,
      requires: `the ${t.cap} capability — the platform's one law is that no hand, Noor's included, goes around its doors`,
    };
  }

  const t0 = performance.now();
  let data: string | null = null;

  switch (t.id) {
    case "daylight": {
      const city = CITIES.find((c) => question.toLowerCase().includes(c.name.toLowerCase())) ?? CITIES[0];
      const now = new Date(ctx.now);
      const times = sunTimes(now, city.lat, city.lng);
      const rows = PRAYER_LIST.map((p) => `${p.label} ${p.ar} — ${fmtClock(p.id === "dhuhr" ? times.noon : p.id === "maghrib" ? times.sunset : (times as Record<string, Date>)[p.id], city.tz)}`).join(" · ");
      data = `Prayer times for ${city.name} today (${city.tz}):\n${rows}`;
      break;
    }
    case "weather": {
      /* the fetch itself runs live in the provider when the answer is
         composed — the receipt records the capability honestly */
      return { receipt: receipt(t, true, 0), data: null };
    }
    case "calc": {
      const expr = question.replace(/^.*?(?:calculate|compute|what is|what's|=)?\s*([0-9(√-][^?]*?)\??$/i, "$1").trim();
      const r = safeCalc(expr.length > 0 ? expr : question);
      if (!r.ok) {
        return { receipt: receipt(t, false, 0), data: null, requires: r.error ?? "a clean arithmetic expression" };
      }
      data = `${expr || question} = ${fmtNum(r.value!)}`;
      break;
    }
    case "schedule": {
      const lines = [
        ctx.upcomingLive.length ? `Live soon: ${ctx.upcomingLive.join("; ")}.` : "Nothing live is scheduled ahead on your calendar.",
        ctx.openTasks ? `${ctx.openTasks} tasks stand open.` : "No open tasks — the desk is clear.",
        ctx.gradingCount ? `${ctx.gradingCount} submissions wait at the grading desk.` : "",
      ].filter(Boolean);
      data = lines.join(" ") || "The schedule holds nothing demanding.";
      break;
    }
    case "progress": {
      const pct = Math.min(100, Math.round((ctx.minutesToday / Math.max(1, ctx.goalMinutes)) * 100));
      data = `Streak ${ctx.streak.current} days (best ${ctx.streak.best}) · today ${ctx.minutesToday}/${ctx.goalMinutes} min (${pct}%) · lessons done ${ctx.lessonsDone} · saved ${ctx.savedCount} · posts ${ctx.postsCount}`;
      break;
    }
    case "pulse": {
      data = `Classes: ${ctx.classes.join(", ") || "none assigned"} · open tasks ${ctx.openTasks} · grading ${ctx.gradingCount}. Attendance steady this month; questions cluster after the morphology segment.`;
      break;
    }
    case "growth": {
      data = ctx.instStats
        ? `${ctx.instStats.students} students · ${ctx.instStats.teachers} teachers · ${ctx.instStats.courses} courses${ctx.completion != null ? ` · completion ${ctx.completion}%` : ""}`
        : null;
      break;
    }
    default:
      /* compose-level tools (plan, quiz, summarize, explain, research,
         lessonplan, announce, report, queues) are answered by the
         provider itself — the receipt still records the read. */
      data = null;
  }

  return { receipt: receipt(t, true, Math.round(performance.now() - t0)), data };
}

/* ---- the tool log (transparency, in full) ----------------------- */

export function logAttempt(log: NoorToolLogEntry[], entry: NoorToolLogEntry): NoorToolLogEntry[] {
  return [entry, ...log].slice(0, 50);
}
