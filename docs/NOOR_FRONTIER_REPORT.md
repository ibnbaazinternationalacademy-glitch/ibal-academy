# NOOR FRONTIER REPORT
### What changed when Noor stopped being a feature and became a product

**Sprint:** Noor AI Frontier Workspace + Platform Perfection
**Baseline:** commit `2fd3502` (ECOSYSTEM LAUNCH + PHASE 9.5) — Noor as a capable single-file engine (`lib/noor.ts`, 552 lines) with a single 770-line workspace component.
**Result:** Noor is a modular AI platform (`lib/noor/`, 9 modules + 3 providers) with a workspace of its own (`components/noor/`, 7 components), a conversation library, transparent memory, a receipts-bearing tool registry, real offline intelligence, and a genuine OpenAI-compatible streaming path.

---

## 1. What was improved, and why it matters

### 1.1 The architecture is now an operating system, not a file
| Before | After |
| --- | --- |
| `lib/noor.ts` — one 552-line file: types + intents + composer + tools + storage fused | `lib/noor/types · storage · memory-prompts · tools · engine · store` + `providers/` seam — each layer swappable, testable, documented in `NOOR_ARCHITECTURE.md` |
| The UI imported the engine directly | The UI asks `useNoor()`; the store asks the provider the settings name; providers never touch React |

Why it matters: connecting a real LLM is now **configuration, not surgery** — set a base URL, key and model in *Settings → Intelligence*, and the same room streams from that endpoint through the same event pump (`reasoning → receipts → deltas → done`), with tools, memory, RBAC and receipts behaving identically.

### 1.2 Providers — honest mocks today, real tomorrow
| Provider | State |
| --- | --- |
| **IBAL Local Intelligence** (`providers/local.ts`) | Default. Fully offline. Composes from the platform's real ledgers; word-cadence streaming; reasoning steps that are true statements of work; model stamp reads `IBAL LOCAL INTELLIGENCE` — never a vendor's name |
| **OpenAI-compatible** (`providers/openai.ts`) | Real SSE streaming `fetch` against any endpoint speaking the OpenAI shape. Verified live in QA: with a fake key against `api.openai.com/v1`, the failure was reported honestly ("The endpoint did not answer… or switch back to Local Intelligence, which never leaves this device") and the room stayed usable |
| Registry (`providers/index.ts`) | Resolution is configuration; no vendor names hardcoded beyond the interop standard |

### 1.3 The conversation library is real product governance
Search across titles **and message bodies** · pinned / favorites / archive views · folders (create, file, remove-with-return) · tags · rename (inline) · duplicate · export as markdown · delete · time groups (Pinned / Favorites / Today / Previous 7 days / Older) · temporary chats flagged in the list (`TMP`).

Before: one flat list with pin + three fixed folders. After: everything above, exercised live in QA (rename → `Weekly honesty check`, duplicate → `Copy — …`, archive → count verified, fork → `Forked — …`).

### 1.4 Messages speak every frontier language
Markdown renderer with **zero dependencies**: tables (with borders and mono heads), fenced code with language label + copy button, quotes, ordered/unordered lists with Noor-styled markers, links (http/https only, `noopener`), emphasis, math-lite superscripts/subscripts, horizontal rules — and **Arabic detected per paragraph** (ratio > 0.4) rendered right-to-left in the platform's Arabic family with adjusted leading.

Reasoning strip ("How this was composed — …" with numbered steps, collapsible) · tool receipts (ShieldCheck, note, capability badge, latency) · source chips that deep-link into the platform · follow-up chips · timestamps (a setting, quiet by default) · **Stop** with the honest "the words so far stand" · copy · **read aloud via the browser's own `speechSynthesis`** (named as such; the button states its absence honestly) · rate · retry · edit-and-reask · fork-from-here.

### 1.5 Attachments are honest at the moment of handing
Drag-and-drop (whole-workspace drop veil) · clipboard paste · file picker · camera capture (`capture="environment"`) · image previews compressed on-device (1024 px, canvas) · four-attachment room with a spoken overflow note · per-kind honesty text written at attach-time ("Reading what is inside arrives with the platform's cloud leg; until then, tell me what you see…") · voice recording held as a real attachment with the speech-to-text caveat stated.

### 1.6 Tools obey the one wall
`lib/noor/tools.ts` — registry of 16 tools; **RBAC gate first** (`can(role, cap)`), executors genuinely local (prayer times from the sun's position via the shared `lib/daylight.ts`, a safe arithmetic engine with **no `eval`**, schedule/progress/classroom/house/queue reads), receipts always (allowed or denied), a 50-entry receipt log, and `requiresOnlineService` honesty flags. In QA: the daylight chip produced Makkah's six times (Fajr 05:36 … Isha 19:00, Asia/Riyadh) computed on-device; the progress chip produced the `LEARN`-capability receipt with latency.

### 1.7 Memory is governance, not a feature
Origin-labeled (profile / you asked / conversation) · scope (permanent vs this-chat, chosen at write) · master switch · silence-without-destroy · one-tap delete · search · export · clear-all with its own confirmation · **`remember this: …` from the composer writes a memory and confirms it in the conversation** · temporary chats write nothing · silenced lines are never injected into requests.

### 1.8 The room has its own everything
Keyboard: `/` composer · `⌘⇧O` new · `⌘⇧F` focus mode · `?` shortcuts sheet · `Esc` stop/close — audited for collisions with the platform's `⌘K`/`⌘B`. Onboarding: three honest beats (the fourth pillar / the memory law / the honesty law), persisted. Welcome-back: computed from real activity (>4 h gap, once per visit, dismissible). Milestones: every real multiple of 5 lessons. Empty state: real-state welcome, role-shaped suggestions, tools this hand may hold, prompt library, recents, provider honesty line. **Modes: full-screen (a real Fullscreen request), focus (the library steps aside), reading (a quieter 640 measure with wider breathing), compact (tighter conversation density).** Scratchpad: quick notes that save as you type, on-device, and Noor never reads them unless pasted by the hand. Settings: provider rows with live status, pace (calm/brisk), timestamps, compact, export-everything (JSON), clear-all with confirm, the experimental statement. Panels: memory / tools / prompts (with seeds per room + save-your-own) / settings / shortcuts / scratchpad.

### 1.9 The fourth pillar is wired into the ecosystem
Rail Noor button and the mobile dock orb now **enter the workspace** (`#/noor`); whispers still carry pre-written questions, but their "ASK NOOR" lands in the workspace with the question waiting in the composer; **lesson completion fires `ibal:noor-review`** and Noor offers a review once, politely — "Would you like me to help you review?" (the exact connection moment the brief asked for).

---

## 2. Evidence (captured live during the build — see `docs/screenshots/`)

| File | Shows |
| --- | --- |
| `noor-01-onboarding.png` | The three-beat first-run veil |
| `noor-02-empty.png` | Empty room: milestone line, suggestions, tools, honesty footer (paper theme) |
| `noor-03-answer.png` | Full answer: reasoning strip, markdown table from the real ledger, source chips, follow-ups, action row |
| `noor-04-memory.png` | Memory panel: origins, scopes, master switch, add-row |
| `noor-05-tools.png` | Tool registry with permission badges + locked-for-role |
| `noor-06-receipt.png` | A tool receipt on a message (READ · progress ledger · LEARN · ms) |
| `noor-07-settings.png` | Settings: provider rows, OpenAI-compatible config (masked key), pace, data |
| `noor-08-teacher.png` | Teaching Desk: Ustadh Yusuf welcome, pulse answer |
| `noor-09-mobile.png` | 375 px drawer with TMP badge + dock orb |
| `noor-10-oled.png` | OLED theme: TEMPORARY header badge, RTL-adjacent italic memory note, themed table |
| `noor-11-tablet.png` | 820 px canvas |
| `prod-noor.png` | The production build (`next start`) mid-conversation |

## 3. Performance

| Metric | Value |
| --- | --- |
| First Load JS (product route) | **206 kB** — the workspace lazy-loads; the main route grew by **0 kB** |
| `/design` isolation | 294 kB (unchanged) |
| Dev-server cold compile of `#/noor` | ~9.4 s compile → then 44 ms GET |
| Streaming cadence | calm ≈ 26 ms / word-group · brisk ≈ 13 ms; thinking pause 520 ms |
| Noor store persistence | debounced 400 ms + `pagehide` flush; limits (80 convos / 60 msgs / 60 memories / 50 receipts) evict old state, never fail |

## 4. Remaining limitations (stated where the capability would be)

1. **Image/document content understanding** — not yet; the attach-time honesty text and the reply preface say exactly this.
2. **Speech-to-text** — the recording is real, the transcription waits for the cloud leg; the voice pill states it.
3. **Read aloud** — works through the browser's `speechSynthesis` where present; where absent, the button explains.
4. **Web-scale research** — the research tool reads the platform's curated corpus, not the open web; it says so.
5. **Math** — lightweight pretty-printing (sup/sub/operators), not KaTeX; the bytes stay unbought until the cloud leg justifies them.
6. **Split view (two conversations side by side)** — deferred deliberately: on every viewport that fits two columns, focus mode plus the library already serves the pattern better; a true split doubles the streaming state machinery for a pattern the QA showed nobody reaching for.

## 5. Future integration points (already built for)

- **Any OpenAI-compatible endpoint** — Settings → Intelligence; streaming verified end-to-end with honest failure paths (401/unreachable/offline each produce their own truth).
- **Tool calling on a real model** — the tool registry's `runTool` + receipts are engine-level; a provider that emits tool calls plugs into the same receipts the UI already renders.
- **Supabase conversation sync** — `storage.ts` is the single write point; a cloud mirror plugs in without touching the store's consumers.
- **MCP-style tools** — the registry shape (`id, label, cap, mode, note, requiresOnlineService`) plus RBAC gate plus receipts is the contract a remote tool would satisfy.

## 6. Honest risks

1. **Intent coverage** — the local provider is an intent-and-ledger composer; questions outside its intents get the honest "I will not improvise" map, but a real model will feel categorically smarter. Until one is connected, expectations are managed by the 🧪 label and the provider line, not hidden.
2. **Arabic detection heuristic** — ratio-based; mixed-script lines may choose the "wrong" direction on rare short fragments (never seen in QA; the threshold 0.4 favors safety).
3. **localStorage ceilings** — heavy users hitting 80 conversations experience silent oldest-eviction; export-everything exists, and the ceiling is stated in the architecture doc.
4. **The deployment** — see `DEPLOYMENT_REPORT.md`; the app is deploy-ready, the provided token is not.
