# NOOR ARCHITECTURE
### The intelligence layer of IBAL — module map, contracts, and the road to a real LLM

```
┌──────────────────────────────────────────────────────────────────────────┐
│  components/noor/                    — the room (UI, no vendor knowledge)│
│    NoorWorkspace.tsx   shell · modes · shortcuts · onboarding · delight │
│    Library.tsx         conversations: folders/tags/favorites/archive    │
│    Composer.tsx        input · attachments · voice · tools · temp chat  │
│    Message.tsx         markdown · receipts · reasoning · actions        │
│    Markdown.tsx        premium renderer (tables, code, math-lite, RTL)  │
│    Panels.tsx          memory · tools · prompts · settings · shortcuts  │
│    NoorOrb.tsx         the presence (shared with the whole platform)    │
└──────────────────────────────┬───────────────────────────────────────────┘
                               │ useNoor()
┌──────────────────────────────▼───────────────────────────────────────────┐
│  lib/noor/store.tsx                — the React layer                     │
│    NoorProvider · conversations/memory/settings state · ask/stop/      │
│    regenerate/continue/fork/edit · persistence (ibal.noor.v1, v2 shape)│
└──────────────────────────────┬───────────────────────────────────────────┘
                               │ runTurn()
┌──────────────────────────────▼───────────────────────────────────────────┐
│  lib/noor/engine.ts               — the conversation engine              │
│    prompt assembly (mode + memory + context + ledgers) → provider      │
│    event pump (reasoning → receipts → deltas → done) → AbortSignal     │
└──────────────────────────────┬───────────────────────────────────────────┘
                               │ LLMProvider interface
┌──────────────────────────────▼───────────────────────────────────────────┐
│  lib/noor/providers/              — the seam where a real LLM lands      │
│    types.ts    LLMProvider · GenerateRequest · GenerateEvent · status   │
│    local.ts    Local Intelligence — honest composer over real ledgers   │
│    openai.ts   OpenAICompatibleProvider — real SSE streaming, any       │
│                base_url/model/key configured on-device                  │
│    index.ts    registry · resolution · status roll-up                   │
└──────────────────────────────┬───────────────────────────────────────────┘
                               │ can(role, cap)
┌──────────────────────────────▼───────────────────────────────────────────┐
│  lib/noor/tools.ts                — capabilities, never bypasses         │
│    registry · RBAC gate · executors (platform reads, calculator) ·     │
│    receipts · attempt log · requiresOnlineService honesty flags        │
│                                                                        │
│  lib/noor/memory.ts     transparent memory (CRUD, search, export)      │
│  lib/noor/storage.ts    persistence + v1→v2 migration                  │
│  lib/noor/prompts.ts    role-aware suggestions · prompt library seeds  │
│  lib/noor/types.ts      the shared vocabulary                          │
└──────────────────────────────────────────────────────────────────────────┘
```

## Contracts

### GenerateRequest / GenerateEvent (providers/types.ts)

```ts
type GenerateRequest = {
  history: ChatTurn[];        // assembled, trimmed
  context: NoorContext;       // real platform state (ledgers)
  mode: NoorModeId;           // student | teacher | institution | platform
  memories: string[];         // active memory lines only
  tool?: ToolRef;             // an explicit tool the hand handed Noor
  signal?: AbortSignal;
};

type GenerateEvent =
  | { type: "reasoning"; summary: string; steps?: string[] }
  | { type: "receipt"; receipt: ToolReceipt }
  | { type: "delta"; text: string }
  | { type: "done"; sources?: NoorSource[]; followUps?: string[]; model?: string }
  | { type: "error"; kind: "offline" | "no-key" | "denied" | "provider"; message: string };
```

The engine pumps events into the store; the store renders them. Providers never touch React.

### The tool path

1. The hand presses a tool chip (or the composer reads `@tool` from text intent).
2. **RBAC gate first** — `can(role, cap)`; failure returns a *denied receipt*, never an attempt.
3. Executor runs locally (platform reads, calculator) or returns `requiresOnlineService`.
4. Receipt (tool, note, capability, ok, ms) is emitted and appended to the message and the tool log.

### Memory contract

- Writes: profile seed (once), "remember this" (you), Noor-noted (mode-derived), conversation-scoped.
- Reads: only `on: true` lines are injected into `GenerateRequest.memories`.
- Governance: toggle (silence without destroying), delete, clear-all (confirm), export, search.
- Temporary conversations write nothing.

### Persistence

- Key `ibal.noor.v1` — reserved since the ECOSYSTEM sprint; now holds the **v2 shape** (`v: 2`).
- Migration: v1 payloads (no `v` field) gain `tags[]`, `favorite`, `archived`, `mode`, per-message `receipts?/reasoning?/model?`, memory `scope`, and `settings` — silently, on first load.
- Limits: 80 conversations, 60 messages per conversation, 60 memories, 50 tool-log entries — old-state eviction, never a hard failure.
- Debounced save (400 ms) + `pagehide` flush, the same law as the main app store.

## Swapping in a real LLM (the whole point)

1. Open Noor → Settings → Intelligence.
2. Choose **OpenAI-compatible**, set `base URL`, `model`, and your key. The key lives in this browser's localStorage only — it is never synced, never sent anywhere except the endpoint you named.
3. Every turn now streams from your endpoint through the same event pump. Tool receipts, memory injection, sources, and RBAC gates behave identically — they are engine-level, not provider-level.
4. Removing the key falls back to Local Intelligence. Nothing else changes.

No vendor names are hardcoded in the UI copy beyond the interop standard ("OpenAI-compatible"), and the default remains the offline-capable Local Intelligence so the workspace is never a dead shell without a key.

## What is deliberately NOT here yet

- Server-side conversation sync (Supabase tables are ready to host it; the workspace is local-first by design until accounts carry real LLM traffic).
- Image/document *content* understanding (the honest-visibility statements state this at attach time).
- Speech-to-text and text-to-speech cloud voices (speechSynthesis is used when the browser offers it).
- Vector search over platform corpora (the research tool reads the curated course corpus).
