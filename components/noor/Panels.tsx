"use client";

/* ============================================================
   NOOR — the workspace's own rooms.
   Memory (transparent, governable), Tools (the registry and
   its receipts), Prompts (the library), Settings (providers,
   pace, data), Shortcuts. One shell: a sheet on phones, a
   panel on desktop. Every room states its own truth.
   ============================================================ */

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {AlertTriangle, Check, Download, ExternalLink, EyeOff, KeyRound, Keyboard, Plus, Search, ShieldCheck, Sparkles, Trash2, Wrench, X} from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { useNoor } from "@/lib/noor/store";
import { NOOR_TOOLS } from "@/lib/noor/tools";
import { resolveProvider } from "@/lib/noor/providers";

import type { NoorMemory } from "@/lib/noor/types";

export type PanelKind = "memory" | "tools" | "prompts" | "settings" | "shortcuts" | "notes" | null;

export function PanelHost({ panel, onClose, onUsePrompt }: { panel: PanelKind; onClose: () => void; onUsePrompt: (body: string) => void }) {
  return (
    <AnimatePresence>
      {panel && (
        <>
          <motion.button
            key="panel-veil"
            aria-label={`Close the ${panel} panel`}
            className="fixed inset-0 z-[70] bg-black/55 backdrop-blur-sm"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            key="panel"
            role="dialog"
            aria-modal="true"
            aria-label={`Noor ${panel}`}
            initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 18 }}
            transition={{ duration: DUR.glide, ease: EASE.rise }}
            className="glass glass--prism grain fixed inset-x-4 bottom-4 z-[71] mx-auto flex max-h-[min(76vh,680px)] w-auto max-w-[560px] flex-col rounded-[var(--r-xl)] p-6 lg:inset-x-auto lg:bottom-6 lg:right-[320px]"
          >
            <div className="min-h-0 flex-1 overflow-y-auto">
              {panel === "memory" && <MemoryPanel />}
              {panel === "tools" && <ToolsPanel />}
              {panel === "prompts" && <PromptsPanel onUse={onUsePrompt} onClose={onClose} />}
              {panel === "settings" && <SettingsPanel />}
              {panel === "shortcuts" && <ShortcutsPanel />}
              {panel === "notes" && <NotesPanel />}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

/* ---- shared bits ------------------------------------------------ */

function PanelHead({ kicker, title, onClose }: { kicker: string; title: string; onClose: () => void }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="mono text-[0.52rem] tracking-[0.2em] text-[var(--l-20)]">{kicker}</p>
        <h3 className="serif mt-1.5 text-[1.25rem] text-[var(--l-100)]">{title}</h3>
      </div>
      <button onClick={onClose} aria-label="Close the panel" className="mt-1"><X size={16} color="var(--l-40)" /></button>
    </div>
  );
}

const inputCls = "w-full rounded-[var(--r-sm)] border border-[var(--l-10)] bg-transparent px-4 py-2.5 text-[0.82rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]";

function Toggle({ on, onToggle, label }: { on: boolean; onToggle: () => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onToggle}
      className="relative h-6 w-10 shrink-0 rounded-full transition-colors"
      style={{ background: on ? "var(--noor)" : "var(--glass-fill-c)" }}
    >
      <span className={`absolute top-0.5 h-5 w-5 rounded-full transition-all ${on ? "left-[18px]" : "left-0.5"}`} style={{ background: on ? "var(--s-abyss)" : "rgba(255,255,255,0.6)" }} />
    </button>
  );
}

/* ---- MEMORY ------------------------------------------------------ */

function MemoryPanel() {
  const { store, addMemory, toggleMemory, deleteMemory, clearMemory, exportMemory, updateSettings } = useNoor();
  const { toast } = useIBAL();
  const [input, setInput] = useState("");
  const [q, setQ] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);
  const [scope, setScope] = useState<NoorMemory["scope"]>("permanent");

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return needle ? store.memory.filter((m) => m.text.toLowerCase().includes(needle)) : store.memory;
  }, [store.memory, q]);

  const active = store.memory.filter((m) => m.on).length;

  return (
    <div className="flex flex-col gap-4">
      <PanelHead kicker="THE MEMORY PANEL" title="What Noor remembers" onClose={() => {}} />
      <div className="flex gap-2">
        <label className="flex items-center gap-2.5 rounded-full border border-[var(--l-10)] px-4 py-2">
          <Search size={12} strokeWidth={1.7} color="var(--l-20)" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search memories" className="w-full bg-transparent text-[0.8rem] text-[var(--l-80)] outline-none placeholder:text-[var(--l-20)]" aria-label="Search memories" />
        </label>
        <button onClick={exportMemory} className="mono flex min-h-[40px] shrink-0 items-center gap-2 rounded-full border border-[var(--l-10)] px-4 text-[0.54rem] tracking-[0.14em] text-[var(--l-40)] hover:text-[var(--l-80)]" aria-label="Export memories">
          <Download size={12} strokeWidth={1.7} /> EXPORT
        </button>
      </div>

      <div className="rounded-[var(--r-md)] border border-[var(--l-06)] px-4 py-3">
        <p className="text-[0.78rem] leading-[1.7] text-[var(--l-40)]">
          Nothing is remembered that you have not approved. Every line shows where it came from. A <strong className="text-[var(--l-60)]">silenced</strong> memory stays as an archive and is never acted on; a <strong className="text-[var(--l-60)]">deleted</strong> one is gone from every shelf. {store.settings.memoryEnabled ? <>Right now <strong className="text-[var(--noor)]">{active} {active === 1 ? "line" : "lines"}</strong> are alive.</> : <>Memory is <strong className="text-[var(--live)]">switched off</strong> — Noor holds nothing new and reads nothing old.</>}
        </p>
      </div>

      <div className="flex items-center justify-between rounded-[var(--r-md)] border border-[var(--l-06)] px-4 py-3">
        <div>
          <p className="text-[0.82rem] text-[var(--l-80)]">Remember across conversations</p>
          <p className="mono mt-0.5 text-[0.5rem] tracking-[0.12em] text-[var(--l-20)]">THE MASTER SWITCH — OFF MEANS NOTHING NEW, NOTHING READ</p>
        </div>
        <Toggle on={store.settings.memoryEnabled} onToggle={() => updateSettings({ memoryEnabled: !store.settings.memoryEnabled })} label="Toggle memory" />
      </div>

      <div className="flex flex-col gap-2">
        {shown.length === 0 && (
          <p className="rounded-[var(--r-md)] border border-[var(--l-06)] px-4 py-3 text-[0.8rem] leading-[1.6] text-[var(--l-20)]">
            {q ? "Nothing matches that search." : "Empty. Noor holds nothing about you — and works fine that way."}
          </p>
        )}
        {shown.map((m) => (
          <div key={m.id} className="flex items-center gap-3 rounded-[var(--r-md)] border border-[var(--l-06)] px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className={`text-[0.82rem] leading-[1.6] ${m.on ? "text-[var(--l-80)]" : "text-[var(--l-20)] line-through"}`}>{m.text}</p>
              <p className="mono mt-1 text-[0.5rem] tracking-[0.12em] text-[var(--l-20)]">
                {m.source === "profile" ? "FROM YOUR PROFILE" : m.source === "you" ? "YOU ASKED TO KEEP" : m.source === "conversation" ? "THIS CONVERSATION ONLY" : "NOOR NOTED"} · {m.scope === "conversation" ? "CONVERSATION SCOPE" : "PERMANENT"} · {new Date(m.at).toLocaleDateString("en", { month: "short", day: "numeric" })}
              </p>
            </div>
            <Toggle on={m.on} onToggle={() => toggleMemory(m.id)} label={m.on ? `Silence: ${m.text}` : `Restore: ${m.text}`} />
            <button onClick={() => deleteMemory(m.id)} aria-label={`Forget: ${m.text}`}><Trash2 size={14} strokeWidth={1.7} color="var(--l-20)" /></button>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2 rounded-full border border-[var(--l-10)] px-4 py-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { addMemory(input, "you", scope); setInput(""); toast(scope === "permanent" ? "Kept — visible in the memory panel, silencable anytime" : "Kept for this conversation only", "noor"); } }}
          placeholder="Teach Noor something to keep — “I prefer examples before rules”"
          className="w-full bg-transparent text-[0.82rem] text-[var(--l-80)] outline-none placeholder:text-[var(--l-20)]"
          aria-label="Add a memory"
        />
        <button onClick={() => setScope(scope === "permanent" ? "conversation" : "permanent")} className="mono shrink-0 text-[0.5rem] tracking-[0.12em] text-[var(--l-40)]" title="Switch the scope">
          {scope === "permanent" ? "PERMANENT" : "THIS CHAT"}
        </button>
        <button onClick={() => { addMemory(input, "you", scope); setInput(""); }} disabled={!input.trim()} className="mono shrink-0 text-[0.56rem] tracking-[0.14em] text-[var(--noor)] disabled:opacity-30">KEEP</button>
      </div>

      <div className="flex items-center justify-between rounded-[var(--r-md)] border border-[var(--l-06)] px-4 py-3">
        <p className="text-[0.8rem] text-[var(--l-40)]">Let every memory go — the archive and the alive, all at once.</p>
        {confirmClear ? (
          <span className="flex shrink-0 gap-2">
            <button onClick={() => { clearMemory(); setConfirmClear(false); toast("The memory shelves are empty — nothing was kept", "noor"); }} className="mono min-h-[32px] rounded-full px-3 text-[0.54rem] tracking-[0.14em] text-[var(--live)]">FORGET ALL</button>
            <button onClick={() => setConfirmClear(false)} className="mono min-h-[32px] rounded-full px-3 text-[0.54rem] tracking-[0.14em] text-[var(--l-40)]">KEEP THEM</button>
          </span>
        ) : (
          <button onClick={() => setConfirmClear(true)} className="mono flex min-h-[32px] shrink-0 items-center gap-1.5 rounded-full border border-[var(--l-10)] px-3 text-[0.54rem] tracking-[0.14em] text-[var(--l-40)] hover:text-[var(--live)]">
            <EyeOff size={11} strokeWidth={1.7} /> CLEAR ALL
          </button>
        )}
      </div>
    </div>
  );
}

/* ---- TOOLS -------------------------------------------------------- */

function ToolsPanel() {
  const { ctx, store } = useNoor();
  return (
    <div className="flex flex-col gap-4">
      <PanelHead kicker="THE TOOL REGISTRY" title="What Noor's hands may hold" onClose={() => {}} />
      <div className="rounded-[var(--r-md)] border border-[var(--l-06)] px-4 py-3">
        <p className="text-[0.78rem] leading-[1.7] text-[var(--l-40)]">
          Every tool passes the same RBAC matrix every screen obeys — <span className="mono text-[var(--noor)]">can(role, cap)</span>. A denied tool is a receipt that names the door, not a silent failure. A tool that would need an online service the platform has not connected says so and never fakes a result.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        {NOOR_TOOLS.map((t) => {
          const gated = t.cap ? !canSafe(ctx.role, t.cap) : false;
          return (
            <div key={t.id} className={`rounded-[var(--r-md)] border px-4 py-3 ${gated ? "border-[var(--l-06)] opacity-60" : "border-[var(--l-10)]"}`}>
              <div className="flex items-center gap-2.5">
                <Wrench size={12} strokeWidth={1.7} color={gated ? "var(--l-20)" : "var(--noor)"} />
                <p className={`text-[0.82rem] ${gated ? "text-[var(--l-20)]" : "text-[var(--l-80)]"}`}>{t.label}</p>
                <span className={`mono ml-auto rounded-full px-2 py-0.5 text-[0.46rem] tracking-[0.1em] ${gated ? "border border-[var(--l-06)] text-[var(--l-20)]" : "border border-[rgba(239,230,209,0.3)] text-[var(--noor)]"}`}>
                  {gated ? "LOCKED FOR THIS ROLE" : t.cap ? t.cap.toUpperCase() : "EVERY HAND"}
                </span>
              </div>
              <p className="mono mt-1.5 pl-[22px] text-[0.5rem] leading-[1.8] tracking-[0.1em] text-[var(--l-20)]">
                {t.requiresOnlineService ? "NEEDS AN ONLINE SERVICE THE PLATFORM HAS NOT CONNECTED — NEVER FAKED" : t.note.toUpperCase()}
              </p>
            </div>
          );
        })}
      </div>

      {store.toolLog.length > 0 && (
        <div>
          <p className="mono mb-2 text-[0.5rem] tracking-[0.18em] text-[var(--l-20)]">THE RECEIPT LOG — EVERY ATTEMPT, ALLOWED OR DENIED</p>
          <div className="flex max-h-[26vh] flex-col gap-1.5 overflow-y-auto">
            {store.toolLog.map((e, i) => (
              <div key={i} className="mono flex items-center gap-2 rounded-[var(--r-sm)] border border-[var(--l-06)] px-3 py-2 text-[0.5rem] tracking-[0.1em] text-[var(--l-40)]">
                <ShieldCheck size={10} strokeWidth={1.7} color={e.ok ? "var(--noor)" : "var(--live)"} />
                <span className="truncate">{e.ok ? e.label.toUpperCase() : `DENIED · ${e.label.toUpperCase()}`}</span>
                <span className="ml-auto shrink-0 text-[var(--l-20)]">{new Date(e.at).toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit", hour12: false })}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function canSafe(role: string, cap: string): boolean {
  /* a local import-free RBAC echo for display; the registry itself
     enforces with can() at run time */
  const map: Record<string, string[]> = {
    student: ["learn", "tools.use", "growth.invite", "institution.view"],
    teacher: ["learn", "teach", "grade", "host.live", "tools.use", "growth.invite", "institution.view"],
    owner: ["learn", "teach", "host.live", "tools.use", "growth.invite", "institution.view", "institution.manage", "institution.staff"],
    staff: ["learn", "tools.use", "growth.invite", "institution.view", "institution.staff"],
    moderator: ["learn", "tools.use", "growth.invite", "moderation.view", "moderation.act"],
    admin: ["learn", "teach", "host.live", "tools.use", "growth.invite", "institution.view", "institution.manage", "moderation.view", "moderation.act"],
  };
  return map[role]?.includes(cap) ?? false;
}

/* ---- PROMPTS ------------------------------------------------------- */

function PromptsPanel({ onUse, onClose }: { onUse: (body: string) => void; onClose: () => void }) {
  const { store, savePrompt, deletePrompt } = useNoor();
  const { toast } = useIBAL();
  const [name, setName] = useState("");
  const [body, setBody] = useState("");

  return (
    <div className="flex flex-col gap-4">
      <PanelHead kicker="THE PROMPT LIBRARY" title="Words worth keeping" onClose={() => {}} />
      <div className="flex flex-col gap-2">
        {store.prompts.map((p) => (
          <div key={p.id} className="flex items-start gap-3 rounded-[var(--r-md)] border border-[var(--l-06)] px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="text-[0.82rem] text-[var(--l-80)]">{p.name}</p>
              <p className="mt-1 line-clamp-2 text-[0.74rem] leading-[1.6] text-[var(--l-40)]">{p.body}</p>
            </div>
            <button
              onClick={() => { onUse(p.body); onClose(); toast("The prompt waits in the composer — shape it before you send", "noor"); }}
              className="mono flex min-h-[32px] shrink-0 items-center rounded-full px-3 text-[0.52rem] tracking-[0.14em] text-[var(--noor)]"
              aria-label={`Use ${p.name}`}
            >
              USE
            </button>
            <button onClick={() => deletePrompt(p.id)} aria-label={`Delete ${p.name}`}><Trash2 size={13} strokeWidth={1.7} color="var(--l-20)" /></button>
          </div>
        ))}
        {store.prompts.length === 0 && (
          <p className="rounded-[var(--r-md)] border border-[var(--l-06)] px-4 py-3 text-[0.8rem] leading-[1.6] text-[var(--l-20)]">The library is empty — save the words you find yourself typing twice.</p>
        )}
      </div>
      <div className="flex flex-col gap-2 rounded-[var(--r-md)] border border-[var(--l-10)] p-3">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name it — e.g. “Weekly review”" className={inputCls} aria-label="Prompt name" />
        <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={2} placeholder="The prompt itself — “Plan my week from my real goal…”" className={`${inputCls} resize-none`} aria-label="Prompt body" />
        <button
          onClick={() => { if (body.trim()) { savePrompt(name, body); setName(""); setBody(""); toast("Saved to the library — it follows this room", "noor"); } }}
          disabled={!body.trim()}
          className="mono flex min-h-[36px] items-center justify-center gap-2 rounded-full px-4 text-[0.54rem] tracking-[0.14em] disabled:opacity-30"
          style={{ background: "var(--accent-solid)", color: "var(--accent-solid-ink)" }}
        >
          <Plus size={12} strokeWidth={2} /> SAVE TO THE LIBRARY
        </button>
      </div>
    </div>
  );
}

/* ---- THE SCRATCHPAD ------------------------------------------------ */

function NotesPanel() {
  const { store, setScratchpad } = useNoor();
  const { toast } = useIBAL();
  return (
    <div className="flex flex-col gap-4">
      <PanelHead kicker="THE SCRATCHPAD" title="Quick notes, kept beside the work" onClose={() => {}} />
      <p className="rounded-[var(--r-md)] border border-[var(--l-06)] px-4 py-3 text-[0.78rem] leading-[1.7] text-[var(--l-40)]">
        A plain sheet for the thoughts that arrive mid-conversation. It saves as you type, lives on this device, and Noor never reads it unless you paste it into the composer yourself.
      </p>
      <textarea
        value={store.scratchpad}
        onChange={(e) => setScratchpad(e.target.value)}
        rows={10}
        placeholder="Verbs to revisit · questions for Ustadh · the word that escaped…"
        className="w-full resize-none rounded-[var(--r-md)] border border-[var(--l-10)] bg-transparent px-4 py-3 text-[0.86rem] leading-[1.8] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
        aria-label="Scratchpad notes"
      />
      <div className="flex items-center justify-between">
        <span className="mono text-[0.5rem] tracking-[0.14em] text-[var(--l-20)]">{store.scratchpad.length} / 8000 · SAVES AS YOU TYPE</span>
        <button
          onClick={() => { navigator.clipboard?.writeText(store.scratchpad).catch(() => {}); toast("The sheet is copied — paste it anywhere", "noor"); }}
          className="mono flex min-h-[34px] items-center rounded-full border border-[var(--l-10)] px-4 text-[0.52rem] tracking-[0.14em] text-[var(--l-40)] hover:text-[var(--l-80)]"
        >
          COPY THE SHEET
        </button>
      </div>
    </div>
  );
}

/* ---- SETTINGS -------------------------------------------------------- */

function SettingsPanel() {
  const { store, updateSettings, clearAllData, exportAllData } = useNoor();
  const { toast, soundPrefs, setSoundPref } = useIBAL();
  const s = store.settings;
  const [confirmClear, setConfirmClear] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const status = resolveProvider(s).status();

  return (
    <div className="flex flex-col gap-5">
      <PanelHead kicker="NOOR SETTINGS" title="How the intelligence runs" onClose={() => {}} />

      {/* intelligence */}
      <section className="flex flex-col gap-2.5">
        <p className="mono text-[0.52rem] tracking-[0.18em] text-[var(--l-20)]">INTELLIGENCE — THE PROVIDER THIS ROOM SPEAKS THROUGH</p>
        <div className="flex flex-col gap-2">
          <ProviderRow
            active={s.provider === "local"}
            onClick={() => updateSettings({ provider: "local" })}
            title="IBAL Local Intelligence"
            detail="Composed from your platform's own ledgers — fully offline, always available."
            badge="DEFAULT"
          />
          <ProviderRow
            active={s.provider === "openai"}
            onClick={() => updateSettings({ provider: "openai" })}
            title="OpenAI-compatible endpoint"
            detail="Streaming from any endpoint that speaks the OpenAI shape. Your key lives in this browser only."
            badge={s.openai.apiKey && s.openai.baseUrl ? "CONFIGURED" : "NOT CONFIGURED"}
          />
        </div>
        {status.configured && <p className="mono text-[0.5rem] leading-[1.8] tracking-[0.12em] text-[var(--noor)]">NOW: {status.label.toUpperCase()} — {status.detail.toUpperCase()}</p>}

        {s.provider === "openai" && (
          <div className="flex flex-col gap-2 rounded-[var(--r-md)] border border-[var(--l-10)] p-3">
            <label className="mono text-[0.5rem] tracking-[0.14em] text-[var(--l-20)]">BASE URL — e.g. https://api.openai.com/v1 or your own gateway</label>
            <input value={s.openai.baseUrl} onChange={(e) => updateSettings({ openai: { ...s.openai, baseUrl: e.target.value.trim() } })} placeholder="https://…" className={inputCls} aria-label="Base URL" />
            <label className="mono text-[0.5rem] tracking-[0.14em] text-[var(--l-20)]">MODEL</label>
            <input value={s.openai.model} onChange={(e) => updateSettings({ openai: { ...s.openai, model: e.target.value.trim() } })} placeholder="gpt-4o-mini" className={inputCls} aria-label="Model" />
            <label className="mono text-[0.5rem] tracking-[0.14em] text-[var(--l-20)]">API KEY — STORED IN THIS BROWSER, SENT ONLY TO THE URL ABOVE</label>
            <div className="flex gap-2">
              <input
                type={showKey ? "text" : "password"}
                value={s.openai.apiKey}
                onChange={(e) => updateSettings({ openai: { ...s.openai, apiKey: e.target.value.trim() } })}
                placeholder="sk-…"
                className={inputCls}
                aria-label="API key"
              />
              <button onClick={() => setShowKey((v) => !v)} className="mono flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[var(--r-sm)] border border-[var(--l-10)] px-3 text-[0.5rem] tracking-[0.14em] text-[var(--l-40)]" aria-label={showKey ? "Hide the key" : "Show the key"}>
                <KeyRound size={11} strokeWidth={1.7} /> {showKey ? "HIDE" : "SHOW"}
              </button>
            </div>
            <p className="mono flex items-start gap-2 text-[0.5rem] leading-[1.8] tracking-[0.1em] text-[var(--l-20)]">
              <ShieldCheck size={12} strokeWidth={1.7} color="var(--noor)" className="mt-0.5 shrink-0" />
              NOOR NEVER SENDS YOUR CONVERSATION ANYWHERE EXCEPT THIS ENDPOINT. TOOLS, RECEIPTS, MEMORY AND THE RBAC MATRIX BEHAVE EXACTLY AS WITH LOCAL INTELLIGENCE.
            </p>
          </div>
        )}
      </section>

      {/* pace + reading */}
      <section className="flex flex-col gap-2.5">
        <p className="mono text-[0.52rem] tracking-[0.18em] text-[var(--l-20)]">PACE — HOW THE WORDS ARRIVE</p>
        <div className="flex gap-2">
          {(["calm", "brisk"] as const).map((v) => (
            <button
              key={v}
              onClick={() => updateSettings({ speed: v })}
              className={`mono min-h-[38px] flex-1 rounded-[var(--r-sm)] border px-4 text-[0.54rem] tracking-[0.14em] transition-colors ${s.speed === v ? "border-[rgba(239,230,209,0.4)] text-[var(--noor)]" : "border-[var(--l-10)] text-[var(--l-40)]"}`}
              aria-pressed={s.speed === v}
            >
              {v.toUpperCase()}
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between rounded-[var(--r-md)] border border-[var(--l-06)] px-4 py-3">
          <div>
            <p className="text-[0.82rem] text-[var(--l-80)]">Show message timestamps</p>
            <p className="mono mt-0.5 text-[0.5rem] tracking-[0.12em] text-[var(--l-20)]">QUIET BY DEFAULT — THE CONVERSATION, NOT THE CLOCK</p>
          </div>
          <Toggle on={s.showTimestamps} onToggle={() => updateSettings({ showTimestamps: !s.showTimestamps })} label="Toggle timestamps" />
        </div>
        <div className="flex items-center justify-between rounded-[var(--r-md)] border border-[var(--l-06)] px-4 py-3">
          <div>
            <p className="text-[0.82rem] text-[var(--l-80)]">Noor&apos;s voice</p>
            <p className="mono mt-0.5 text-[0.5rem] tracking-[0.12em] text-[var(--l-20)]">HER COMPLETED ANSWERS, SPOKEN AS THEY ARRIVE — THE BROWSER&apos;S OWN VOICE</p>
          </div>
          <Toggle on={soundPrefs.voice} onToggle={() => setSoundPref("voice", !soundPrefs.voice)} label="Toggle Noor's voice" />
        </div>
        <div className="flex items-center justify-between rounded-[var(--r-md)] border border-[var(--l-06)] px-4 py-3">
          <div>
            <p className="text-[0.82rem] text-[var(--l-80)]">Compact mode</p>
            <p className="mono mt-0.5 text-[0.5rem] tracking-[0.12em] text-[var(--l-20)]">TIGHTER BREATHING — MORE CONVERSATION PER SCREEN</p>
          </div>
          <Toggle on={s.compact} onToggle={() => updateSettings({ compact: !s.compact })} label="Toggle compact mode" />
        </div>
      </section>

      {/* data */}
      <section className="flex flex-col gap-2.5">
        <p className="mono text-[0.52rem] tracking-[0.18em] text-[var(--l-20)]">DATA — EVERYTHING ON THIS DEVICE</p>
        <button onClick={exportAllData} className="mono flex min-h-[44px] items-center gap-3 rounded-[var(--r-md)] border border-[var(--l-10)] px-4 text-[0.54rem] tracking-[0.14em] text-[var(--l-60)] hover:text-[var(--l-100)]">
          <Download size={13} strokeWidth={1.7} /> EXPORT EVERYTHING — CONVERSATIONS, MEMORY, RECEIPTS, PROMPTS (JSON)
        </button>
        {confirmClear ? (
          <div className="flex items-center gap-2 rounded-[var(--r-md)] border border-[rgba(239,230,209,0.3)] px-4 py-3">
            <AlertTriangle size={14} strokeWidth={1.7} color="var(--live)" />
            <p className="flex-1 text-[0.78rem] text-[var(--l-60)]">Let go of every conversation, memory, receipt and prompt? The settings stay; the rest cannot be recovered.</p>
            <button onClick={() => { clearAllData(); setConfirmClear(false); toast("The room is emptied — the shelves hold nothing now", "noor"); }} className="mono min-h-[32px] rounded-full px-3 text-[0.54rem] tracking-[0.14em] text-[var(--live)]">LET GO</button>
            <button onClick={() => setConfirmClear(false)} className="mono min-h-[32px] rounded-full px-3 text-[0.54rem] tracking-[0.14em] text-[var(--l-40)]">KEEP</button>
          </div>
        ) : (
          <button onClick={() => setConfirmClear(true)} className="mono flex min-h-[44px] items-center gap-3 rounded-[var(--r-md)] border border-[var(--l-10)] px-4 text-[0.54rem] tracking-[0.14em] text-[var(--l-40)] hover:text-[var(--live)]">
            <Trash2 size={13} strokeWidth={1.7} /> CLEAR ALL NOOR DATA
          </button>
        )}
      </section>

      {/* about */}
      <section className="rounded-[var(--r-md)] border border-[var(--l-06)] px-4 py-3">
        <p className="mono mb-2 flex items-center gap-2 text-[0.52rem] tracking-[0.18em] text-[var(--l-20)]"><Sparkles size={11} strokeWidth={1.7} color="var(--noor)" /> 🧪 NOOR AI (EXPERIMENTAL)</p>
        <p className="text-[0.78rem] leading-[1.75] text-[var(--l-40)]">
          Noor is the fourth pillar of IBAL — Learn · Community · Live · Noor AI. Some of its deeper capabilities — reading inside images and documents, speech-to-text — need online AI services the platform has not yet connected. What Noor reads today, it reads from your own platform&apos;s ledgers, and every number comes from a real record. Until the cloud leg arrives, Noor tells you what it cannot see rather than pretend.
        </p>
      </section>
    </div>
  );
}

function ProviderRow({ active, onClick, title, detail, badge }: { active: boolean; onClick: () => void; title: string; detail: string; badge: string }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`flex items-start gap-3 rounded-[var(--r-md)] border px-4 py-3 text-left transition-colors ${active ? "border-[rgba(239,230,209,0.4)]" : "border-[var(--l-10)] hover:border-[var(--l-20)]"}`}
    >
      <span className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border" style={{ borderColor: active ? "var(--noor)" : "var(--l-20)" }}>
        {active && <span className="h-2 w-2 rounded-full" style={{ background: "var(--noor)" }} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className={`text-[0.84rem] ${active ? "text-[var(--l-100)]" : "text-[var(--l-60)]"}`}>{title}</span>
          <span className={`mono rounded-full px-2 py-0.5 text-[0.44rem] tracking-[0.1em] ${badge === "CONFIGURED" || badge === "DEFAULT" ? "border border-[rgba(239,230,209,0.3)] text-[var(--noor)]" : "border border-[var(--l-06)] text-[var(--l-20)]"}`}>{badge}</span>
        </span>
        <span className="mt-1 block text-[0.74rem] leading-[1.6] text-[var(--l-40)]">{detail}</span>
      </span>
    </button>
  );
}

/* ---- SHORTCUTS --------------------------------------------------------- */

function ShortcutsPanel() {
  const rows: [string, string][] = [
    ["/", "focus the composer"],
    ["⌘ / CTRL + ⇧ + O", "new conversation"],
    ["⌘ / CTRL + ⇧ + F", "focus mode — the library steps aside"],
    ["⌘ / CTRL + K", "the platform's global search (from anywhere)"],
    ["⌘ / CTRL + B", "fold the platform rail"],
    ["ESC", "stop a generation, or close the topmost panel"],
    ["?", "this sheet"],
    ["ENTER", "send — SHIFT + ENTER, a new line"],
  ];
  return (
    <div className="flex flex-col gap-4">
      <PanelHead kicker="THE KEYBOARD" title="Few keys, chosen with care" onClose={() => {}} />
      <div className="flex flex-col gap-1.5">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-center gap-4 rounded-[var(--r-sm)] border border-[var(--l-06)] px-4 py-2.5">
            <kbd className="mono shrink-0 rounded-md border border-[var(--l-10)] px-2 py-1 text-[0.56rem] tracking-[0.1em] text-[var(--noor)]">{k}</kbd>
            <span className="text-[0.8rem] text-[var(--l-60)]">{v}</span>
          </div>
        ))}
      </div>
      <p className="mono text-[0.5rem] leading-[1.8] tracking-[0.12em] text-[var(--l-20)]">
        NO SHORTCUT COLLIDES WITH THE PLATFORM&apos;S OWN KEYS — ⌘K SEARCH AND ⌘B RAIL FOLD KEEP THEIR MEANINGS EVERYWHERE.
      </p>
      <p className="mono flex items-center gap-2 text-[0.5rem] tracking-[0.12em] text-[var(--l-20)]">
        <Keyboard size={11} strokeWidth={1.7} /> <ExternalLink size={11} strokeWidth={1.7} className="hidden" /> <Check size={0} className="hidden" /> WORKS BEST ON A KEYBOARD — EVERY ACTION ALSO LIVES IN THE OPEN.
      </p>
    </div>
  );
}
