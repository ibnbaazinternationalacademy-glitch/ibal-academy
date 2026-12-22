# NOOR FRONTIER RESEARCH
### How the best intelligence products design their workspaces — and what IBAL builds better

**Sprint:** Final Frontier — Noor AI Workspace
**Status:** Research phase (completed before a line of Noor code was written, per the First Rule)
**Method:** Live web research (December 2026) + prior evidence base from `PRODUCT_AUDIT_FINAL.md` (32 live captures). Every claim below that came from the web is cited. Principles are extracted, never copied — each one is mapped to an IBAL decision.

---

## 1. What we studied

| Product | What we studied it for |
| --- | --- |
| ChatGPT | Conversation library, memory UX, temporary chat, projects, streaming pacing |
| Claude | Calm tone, measure in responses, artifacts-as-workspace, honest uncertainty |
| Gemini | Multimodal entry points, Google-system integration patterns |
| Perplexity | Visible reasoning steps, numbered citations, answer-engine trust |
| Cursor / VS Code Copilot | Tool receipts, inline diff review, human-in-the-loop approval |
| Notion AI | Writing alongside content instead of in a separate box |
| Apple Intelligence | On-device honesty, privacy framing, restrained personality |
| Microsoft Copilot | Role-aware surfaces inside an enterprise system |
| Linear | Precision of panels, keyboard-first navigation, calm density |
| Arc Browser / Raycast AI | Command surfaces, quick-capture, delightful micro-interactions |

Web sources consulted for this document (opened December 2026):

1. "AI Models as Products: Why ChatGPT, Claude, and Perplexity Feel So Different" — Medium (@nhungphnguyen) — https://medium.com/@nhungphnguyen/ai-models-as-products-why-chatgpt-claude-and-perplexity-feel-so-different-7b0857609293
2. "Time to magic moment: Claude, ChatGPT & Perplexity" — UX Design Collective (Rosie Hoggmascall) — https://uxdesign.cc/time-to-magic-moment-claude-chatgpt-perplexity-7df7ec3a4fe6
3. "ChatGPT vs Perplexity (2026)" — Fabric comparison — https://fabric.so/comparison/chatgpt-vs-perplexity
4. "OpenAI-compatible APIs vs provider abstraction: What actually transfers" — dev.to (Inozem) — https://dev.to/inozem/openai-compatible-apis-vs-provider-abstraction-what-actually-transfers-across-llm-providers-2afd
5. "The Model Abstraction Layer: Stop Marrying Your AI Provider" — Medium (@srinib100) — https://medium.com/@srinib100/the-model-abstraction-layer-stop-marrying-your-ai-provider-0be4699eaa70
6. MUI X Chat — "Sources and citations" message parts — https://mui.com/x/react-chat/display/message-parts/sources-and-citations
7. "AI UX Patterns: When to use Chat vs Dashboard vs Automation" — WinWire — https://www.winwire.com/blog/ai-ux-patterns

---

## 2. Interaction principles (extracted)

### P1 — Personality is a product decision, not a default
Source [1] names the differences precisely: ChatGPT reads as an *eager assistant*, Claude as a *thoughtful mentor*, Perplexity as a *diligent researcher*. The personality leaks from every micro-decision: greeting style, pacing, hedging, citation behavior.

**IBAL decision:** Noor is *a calm, respectful companion* — intelligent, warm, never childish, never robotic, never emotionally manipulative. It speaks with the platform's established voice (measured, honest, slightly literary), honors Islamic greeting etiquette (salām), and never flatters. The existing composed voice from the ECOSYSTEM sprint is kept as the personality baseline.

### P2 — Show the work, or name the wait honestly
Source [2]: Perplexity shows its *logic steps* while searching; ChatGPT and Claude show only a pulsing indicator. Showing steps converts waiting from dead time into trust-building time.

**IBAL decision:** Noor emits **reasoning metadata** — short honest steps ("Reading your progress ledger…", "Composing a calm week…") rendered as a collapsible "How this was composed" strip above each answer. The local provider genuinely reads real state, so its steps are true statements of work, not theater.

### P3 — Citations are the trust engine
Source [3]: Perplexity's core trust feature is that *every* answer carries numbered, openable sources. Source [6]: citations are structured message parts, not prose afterthoughts.

**IBAL decision:** Every fact Noor speaks carries a **source chip that deep-links to the real surface** (Progress Ledger → `profile`, Lesson 12 → `learn/lesson/mulk`, Institution Ledger → `institution`). Non-clickable labels are styled differently — a reader learns within minutes which chips open doors and which only name a shelf.

### P4 — Answer the question the platform can actually answer
Source [7]: the right UX is sometimes a dashboard, sometimes automation, sometimes chat — chat is not always the answer. Noor must not impersonate a general web assistant.

**IBAL decision:** Noor is scoped to *the platform's own truth*: your ledgers, your courses, your classes, your house. When a question falls outside, it says so and points at the surface that does — it never improvises facts (the law already in `lib/noor.ts`: "a false claim is the one failure the platform never forgives").

### P5 — Memory is only trustworthy when it is visible and reversible
ChatGPT's memory and temporary chat established the category norm: users must *see what is remembered, why, and be able to delete it in one tap*. Temporary/private chats exist so sensitive work leaves no trace.

**IBAL decision:** The memory panel is a first-class room, not a settings footnote: every memory line shows its origin (profile / you asked / Noor noted), a switch to silence it without destroying it, one-tap delete, export, clear-all with confirmation, and a permanent-vs-conversation scope. Temporary chats are marked in the library and write no memories.

### P6 — Tools must produce receipts, and denials must be honest
Cursor/Copilot normalize the *human approves the action* pattern. An AI that bypasses permissions is a security hole wearing a friendly face.

**IBAL decision:** Every tool call renders a **receipt** (tool name, what it read, the RBAC capability used, ok/denied). Denied tools produce a *lesson in the platform's honesty* — Noor names the door it did not open. Tool attempts (allowed and denied) are logged for the user's inspection in the Tools panel.

### P7 — Provider abstraction is survival, not hygiene
Sources [4][5] both converge: *never talk directly to a vendor*; the OpenAI-compatible shape (`base_url` + `model` + key) is the widest interop target, but the app must own an interface. Swapping providers should be configuration, not surgery.

**IBAL decision:** `lib/noor/providers/types.ts` defines `LLMProvider`. Ships with two implementations: **Local Intelligence** (the honest composer — works fully offline today) and **OpenAICompatibleProvider** (real streaming `fetch` against any user-configured `base_url`/`model`/key, stored only on-device). The default is Local; connecting a real key upgrades the conversation without UI changes.

### P8 — Streaming pacing is a feeling, not a speed
Words arriving like speech (typewriter cadence) reads as *thinking aloud*; a full paragraph pop reads as *a document slapped down*. A visible, interruptible caret matters. Stop must be instant and never lose the partial words.

**IBAL decision:** word-cadence streaming with an always-interruptible **Stop**; partial output stands when stopped (marked honestly: "generation stopped — the words so far stand"). Speed setting (calm / brisk) lives in settings.

### P9 — The empty state is the onboarding
The best workspaces (ChatGPT, Claude, Perplexity) treat the first screen as the product's handshake: identity, capability, suggestion.

**IBAL decision:** the empty room carries the mode's welcome (composed from *real* state — streak, classes, ledger), four role-shaped suggestion cards, the tools this hand may hold, recent conversations, and the honest experimental statement. An optional first-run onboarding veil explains memory and RBAC in three beats.

### P10 — Keyboard shortcuts make a workspace feel like an operating system
Linear's law. Shortcuts must be few, discoverable (`?`), and conflict-free with the platform's global ones.

**IBAL decision:** `/` focuses the composer, `⌘⇧O` new conversation, `⌘⇧F` focus mode, `?` opens the shortcut sheet, `Esc` stops generation or closes the topmost panel. The platform's global `⌘K` search and `⌘B` rail fold keep their meanings.

### P11 — Delight is rationed, contextual, and never manipulative
Welcome-back, milestone recognition, encouragement — all must be computed from real activity and shown rarely, or they become spam.

**IBAL decision:** welcome-back whisper (returning after a long gap, composed from the real streak and last conversation), milestone recognition on real multiples (every 5 completed lessons), and smart follow-ups offered once per answer. Nothing repeats within a session.

### P12 — Multimodal honesty beats multimodal theater
Products that accept an image but silently cannot read it train users to distrust everything. The honest move is to say what can and cannot be seen *at the moment of attachment*.

**IBAL decision:** every attachment states its honest visibility at attach-time ("I can see its name and shape — reading what is inside arrives with the platform's cloud leg"), images render as real previews, and the reply opens by addressing the file honestly. Voice is held as a real recording attachment with a clear note that speech-to-text arrives with the cloud leg.

---

## 3. Workspace ideas adopted

| Idea | Origin | IBAL form |
| --- | --- | --- |
| Conversation library with time groups | ChatGPT | Pinned / Today / Previous 7 days / Older + folders of one's own naming |
| Projects → Folders | ChatGPT projects | Folders + tags + favorites + archive, rename/duplicate/export per conversation |
| Search everything | ChatGPT | One query over titles and message bodies, debounced |
| Temporary chat | ChatGPT | Per-composer toggle; excluded from memory writes |
| Fork from a message | Claude/ChatGPT edit | Branch a new conversation from any assistant message |
| Prompt library / templates | Raycast, Notion | Saved prompts seeded per role, one-tap use, save-your-own |
| Tool receipts | Cursor/Copilot | Receipt strip per answer + a browsable tool log |
| Reasoning steps | Perplexity | Collapsible "How this was composed" strip |
| Command-surface restraint | Linear/Arc | Few panels, glass language, no chrome stacking |

---

## 4. What IBAL builds better than any studied product

1. **Truth is structural, not stylistic.** The local provider reads the same ledgers the screens read (`data-core`, `ibal.state.v1` activity days) — the numbers cannot drift from the platform because they *are* the platform.
2. **RBAC is the same wall for AI and humans.** Tools pass through `can(role, cap)` — the exact matrix every screen obeys. There is no AI bypass because there is no second wall.
3. **Memory governance is native.** Origin-labeled, silencable, deletable, exportable, scoped — before an LLM is even connected, so trust patterns are proven before they matter most.
4. **The experimental label is load-bearing.** 🧪 Noor AI (Experimental) is not a disclaimer; it is the design. Every capability boundary is stated where the capability would be.
5. **One personality across an entire ecosystem.** Noor is the fourth pillar (Learn · Community · Live · Noor AI) — the same voice greets you at the lesson you finished, the seminar you joined, and the workspace you open.

---

## 5. Vercel deployment research (for the deployment sprint)

Sources consulted:

8. Vercel Docs — "Next.js on Vercel" — https://vercel.com/docs/frameworks/full-stack/nextjs
9. "How to deploy your Next.js application" — Next.js docs (deployment topologies: Node server, Docker, static export, adapters) — https://nextjs.org/docs/app/getting-started/deploying (retrieved via search result)
10. "How to properly set environment variables in Next.js app" — search result guidance: `.env` files are picked up by the framework; `NEXT_PUBLIC_*` inlines into the client bundle at build time.

Extracted deployment principles applied in `DEPLOYMENT_REPORT.md`:

- **D1 — Build locally before deploying.** A production build that fails locally will fail remotely; verify `next build` + `tsc` first.
- **D2 — `NEXT_PUBLIC_*` variables are inlined at build time.** Secrets belong in Vercel project settings, never in the repo; the client bundle can only carry public values.
- **D3 — Hash routing needs no rewrite rules.** IBAL's SPA uses `#/` routes, so a single static origin serves every route; no Vercel rewrites are required for deep links.
- **D4 — CLI deploy with a scoped token** (`vercel --prod --yes --token …`) is the deterministic path for sandboxed environments; project name controls the subdomain.
- **D5 — The subdomain is claimed on a first-come basis.** If `ibal-academy.vercel.app` is taken, the honest move is to report the conflict and ship under the closest available name — never claim a URL Vercel did not assign.
- **D6 — PWA/OG/robots/manifest are origin-level assets.** They must exist in `public/` or metadata before deploy; they cannot be patched after the fact through the dashboard.
- **D7 — Post-deploy verification is a QA pass, not a curl.** The deployed origin must be walked like the local build (routes, roles, themes, offline) because localStorage state is per-origin.

---

## 6. Open questions carried into the build

1. **KaTeX-grade math** — full LaTeX rendering needs a dependency; IBAL ships a lightweight math-pretty-printer (superscripts, subscripts, operators) until the cloud leg justifies the bytes.
2. **Read-aloud** — implemented with the browser's own `speechSynthesis` when present (a genuine local capability, no backend); the button states its fallback honestly when absent.
3. **Speech-to-text** — held honestly as a recorded attachment until the cloud leg; the transcript path is stubbed in the provider interface (`ProviderStatus.canTranscribe`).
4. **Web search / weather tools** — listed in the tool registry with an explicit `requiresOnlineService` flag; they render their honesty instead of fake results.
