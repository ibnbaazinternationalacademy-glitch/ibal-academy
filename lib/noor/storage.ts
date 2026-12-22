"use client";

/* ============================================================
   NOOR — persistence.
   Key ibal.noor.v1 (reserved since the ECOSYSTEM sprint).
   Holds the v2 shape; v1 payloads migrate silently on load.
   Limits evict old state rather than fail loudly — private
   modes and full disks keep Noor quiet, never broken.
   ============================================================ */

import type { NoorConversation, NoorMemory, NoorSettings, NoorStoreV2 } from "./types";

export const NOOR_KEY = "ibal.noor.v1";

export const LIMITS = { convos: 80, messages: 60, memory: 60, toolLog: 50 } as const;

export function defaultSettings(): NoorSettings {
  return {
    provider: "local",
    speed: "calm",
    showTimestamps: false,
    memoryEnabled: true,
    compact: false,
    openai: { baseUrl: "", apiKey: "", model: "gpt-4o-mini" },
  };
}

export function emptyNoor(): NoorStoreV2 {
  return {
    v: 2,
    convos: [],
    memory: [],
    seeded: false,
    settings: defaultSettings(),
    folders: ["study", "teaching", "house", "drafts"],
    toolLog: [],
    prompts: [],
    scratchpad: "",
    onboarded: false,
  };
}

/* ---- migration: v1 shape → v2 --------------------------------- */

function migrateConvo(c: Partial<NoorConversation>, i: number): NoorConversation | null {
  if (!c || typeof c.id !== "string" || !Array.isArray(c.messages)) return null;
  const now = Date.now();
  return {
    id: c.id,
    title: typeof c.title === "string" ? c.title : "A conversation",
    folder: typeof c.folder === "string" ? c.folder : "",
    tags: Array.isArray(c.tags) ? c.tags : [],
    pinned: c.pinned === true,
    favorite: c.favorite === true,
    archived: c.archived === true,
    temporary: c.temporary === true,
    mode: c.mode === "teacher" || c.mode === "institution" || c.mode === "platform" ? c.mode : "student",
    created: typeof c.created === "number" ? c.created : now - i,
    updated: typeof c.updated === "number" ? c.updated : now - i,
    messages: c.messages
      .filter((m) => m && typeof m.text === "string")
      .map((m) => ({
        ...m,
        rating: m.rating === "up" || m.rating === "down" ? m.rating : null,
      })),
  };
}

function migrateMemory(m: Partial<NoorMemory>): NoorMemory | null {
  if (!m || typeof m.text !== "string") return null;
  return {
    id: typeof m.id === "string" ? m.id : `m${Math.random().toString(36).slice(2)}`,
    text: m.text,
    source: m.source === "you" || m.source === "noor" || m.source === "conversation" ? m.source : "profile",
    scope: m.scope === "conversation" ? "conversation" : "permanent",
    on: m.on !== false,
    at: typeof m.at === "number" ? m.at : Date.now(),
  };
}

export function migrate(raw: unknown): NoorStoreV2 {
  const base = emptyNoor();
  if (!raw || typeof raw !== "object") return base;
  const s = raw as Partial<NoorStoreV2> & { convos?: unknown; memory?: unknown };
  const convos = Array.isArray(s.convos)
    ? (s.convos as Partial<NoorConversation>[]).map(migrateConvo).filter(Boolean).slice(0, LIMITS.convos)
    : [];
  const memory = Array.isArray(s.memory)
    ? (s.memory as Partial<NoorMemory>[]).map(migrateMemory).filter(Boolean).slice(0, LIMITS.memory)
    : [];
  return {
    v: 2,
    convos: convos as NoorConversation[],
    memory: memory as NoorMemory[],
    seeded: s.seeded === true,
    settings: { ...defaultSettings(), ...(typeof s.settings === "object" && s.settings ? s.settings : {}), openai: { ...defaultSettings().openai, ...(s.settings?.openai ?? {}) } },
    folders: Array.isArray(s.folders) && s.folders.length ? s.folders.filter((f) => typeof f === "string") : base.folders,
    toolLog: Array.isArray(s.toolLog) ? s.toolLog.slice(0, LIMITS.toolLog) : [],
    prompts: Array.isArray(s.prompts) ? s.prompts.filter((p) => p && typeof p.body === "string").slice(0, 60) : [],
    scratchpad: typeof s.scratchpad === "string" ? s.scratchpad.slice(0, 8000) : "",
    onboarded: s.onboarded === true,
  };
}

/* ---- load / save ------------------------------------------------ */

export function loadNoor(): NoorStoreV2 {
  if (typeof window === "undefined") return emptyNoor();
  try {
    const raw = localStorage.getItem(NOOR_KEY);
    if (!raw) return emptyNoor();
    return migrate(JSON.parse(raw));
  } catch {
    return emptyNoor();
  }
}

export function saveNoor(s: NoorStoreV2): void {
  if (typeof window === "undefined") return;
  try {
    const trimmed: NoorStoreV2 = {
      ...s,
      convos: s.convos.slice(0, LIMITS.convos).map((c) =>
        c.messages.length > LIMITS.messages ? { ...c, messages: c.messages.slice(-LIMITS.messages) } : c,
      ),
      memory: s.memory.slice(0, LIMITS.memory),
      toolLog: s.toolLog.slice(0, LIMITS.toolLog),
    };
    localStorage.setItem(NOOR_KEY, JSON.stringify(trimmed));
  } catch {
    /* private mode — Noor stays quiet rather than fail loudly */
  }
}

/* ---- export helpers ---------------------------------------------- */

export function exportAll(s: NoorStoreV2): string {
  return JSON.stringify({ ...s, exportedAt: new Date().toISOString() }, null, 2);
}

export function convoToMarkdown(c: NoorConversation): string {
  const head = `# ${c.title}\n\n_${new Date(c.created).toLocaleString()} · folder: ${c.folder || "unfiled"} · room: ${c.mode}_\n`;
  const body = c.messages
    .map((m) => {
      const who = m.who === "you" ? "You" : "Noor";
      const meta = [m.model, m.receipts?.length ? `tools: ${m.receipts.map((r) => r.tool).join(", ")}` : null, m.stopped ? "stopped" : null].filter(Boolean).join(" · ");
      return `## ${who}${meta ? `  \n<sub>${meta}</sub>` : ""}\n\n${m.text}`;
    })
    .join("\n\n---\n\n");
  return `${head}\n${body}\n`;
}

export function memoryToText(memory: NoorMemory[]): string {
  return memory
    .map((m) => `[${m.on ? "on" : "silenced"} · ${m.source} · ${new Date(m.at).toISOString().slice(0, 10)}] ${m.text}`)
    .join("\n");
}

/* ---- download (browser only) -------------------------------------- */

export function download(name: string, text: string, mime = "text/plain"): void {
  if (typeof window === "undefined") return;
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
