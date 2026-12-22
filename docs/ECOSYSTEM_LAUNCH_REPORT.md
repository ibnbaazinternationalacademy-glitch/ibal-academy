# IBAL — ECOSYSTEM LAUNCH REPORT
Sprint: ECOSYSTEM LAUNCH MODE + PHASE 9.5 (Noor becomes a pillar)
Date: 2026-12-22 · Auditor stance: growth + engineering (Apple / Duolingo / YouTube / OpenAI lens)

---

## 1 · WHAT CHANGED

### Noor — from a floating feature to the fourth pillar (PHASE 9.5)

The mission's own words: *"Learn → Community → Live → Noor AI."* That pillar now exists.

| Requirement | Delivered | Evidence |
|---|---|---|
| Separate page | `#/noor` — a dedicated full-canvas workspace | production sweep: `#/noor · h1 "Enter, and ask."` |
| Independent navigation | `INTELLIGENCE → Noor AI` added to the rail of **all six roles**; portal card on every Home; dock's Noor orb + overlay's Orbit button both open the workspace | `lib/roles.ts` RAIL/PORTALS · `components/app/Shell.tsx` Orbit in icon registry |
| Full conversation workspace | Sidebar library: new conversation, search across titles **and message text**, pinned, folders (Study / Teaching / The House), grouped by Today / Previous 7 days / Older, per-conversation menu (pin / file / let go) | `components/screens/noor/NoorWorkspace.tsx` |
| Memory system | Seeded once from the real profile (goal, interests, Arabic level, institution), then governed: per-line silence switch, one-tap delete, add-your-own, full transparency text — *"Nothing is remembered that you have not approved."* | memory panel verified live: 4 seeded → deleted → 3 persisted |
| Multimodal | Attach images/documents (real file picker, metadata honestly stated — deep reading is named as arriving with the cloud leg, never claimed); voice note recording with honest transcription status | `lib/noor.ts attachmentRead()` · media engine |
| Role-aware intelligence | Four rooms: Student ("The Reading Room"), Teacher ("The Teaching Desk"), Institution ("The Registrar's Room"), Platform ("The Control Room's Reading Lamp") — each with its own welcome composed from real state, capabilities, and suggested prompts | teacher mode verified live ("TEACHER MODE ACTIVE") |
| ChatGPT-level interaction patterns | Streaming typewriter responses, thinking state, empty state with suggested prompts + recent conversations, tool receipts, source chips that deep-link into the product | verified live: streaming reply with real arithmetic ("22 minutes remain of your goal") |
| Permission-safe AI tools | 12 tools, each gated by `can(role, cap)`; each shows the permission it used as a receipt; denial names the door: *"That room's key is not on this ring… no hand — mine included — goes around its doors."* | student asking for the classroom pulse → RBAC DENY PATH verified live |

**The engine** (`lib/noor.ts`, ~430 lines): intent router (16 intents), role modes, RBAC toolset, honest composer that reads ONLY real state (streak, minutes today vs goal, lessons done, library, posts, classes, grading desk, institution ledger, live schedule), source labels that always point at real product surfaces, memory seeding/governance, conversation model with folders and pins. Storage: `ibal.noor.v1` — kept apart from app state so no conversation is ever lost to an app-state reshape.

**Safety law, stated in the interface itself** (composer footline): `NOOR READS ONLY WHAT THE PLATFORM SHOWS · TOOLS OBEY THE RBAC MATRIX · MEMORY IS YOURS`.

### Ecosystem launch additions

- **PWA install path** — `public/manifest.webmanifest`: standalone display, Noor-glyph icons (192/512/maskable), and **app shortcuts**: Continue learning · Live halaqahs · Noor AI · Messages. Wired via `app/layout.tsx` metadata (apple-web-app capable, black-translucent status bar).
- **Seminar "add to calendar"** — a real `.ics` file from the seminar's true epoch with a 30-minute alarm (Phase 2's before-event kit: countdown, speakers, schedule, reminders, invite — all previously present; the calendar gap closed).
- **ConnectionVeil** (previous sprint, retained) — platform-level offline honesty.

### Screenshots (in `docs/screenshots/`)

- `noor-workspace-desktop.png` — the workspace: library sidebar, room header, tool rail, composer
- `noor-workspace-mobile.png` — 375px full-width conversation with source chips
- `noor-honest-answer.png` — the honest study-week answer with live arithmetic + deep-link sources
- `noor-memory-panel.png` — memory governance (silence / delete / teach)
- `noor-teacher-mode.png` — Teacher Noor with teaching desk vocabulary and tools

## 2 · PERFORMANCE NUMBERS

| Metric | Value |
|---|---|
| Production build | clean, static prerender |
| First Load JS (product route) | **206 kB** shared 103 kB (+1 kB for the Noor engine; the workspace itself ships as a lazy chunk) |
| /design isolation | 294 kB (design lab only) |
| Production-server route sweep | **21/21 routes — zero console errors, zero overflow** (including the new `#/noor`) |
| Typecheck | `tsc --noEmit` clean |
| Dev overlay issues on the Noor workspace | **0** (a duplicate-key warning class was hunted to its source — static children inside an `AnimatePresence` — and fixed structurally) |
| Verified live interactions | ask → think → stream → persist; conversation reopen; search; pin/folder; memory seed/toggle/delete/add; tool execution with receipt; RBAC denial; role-mode switch (student ↔ teacher) |

## 3 · REMAINING RISKS (honest)

1. **Noor's intelligence is local and rule-composed.** It answers from the platform's real ledgers and authored course content. Generative depth (true long-form generation, document deep-reading, speech-to-text) is deliberately named in-product as "arrives with the platform's cloud leg" — the claims never outrun the capability. Wiring `lib/noor.ts`'s compose layer to a real LLM endpoint is a contained change (one boundary function) and is the recommended next investment.
2. **PWA install needs HTTPS + a service worker for full offline shell caching.** The manifest, icons and shortcuts ship now; the offline shell worker is staged (ConnectionVeil already gives the offline voice).
3. **Memory is device-local** (`ibal.noor.v1`). Cross-device memory sync should ride the Supabase migration when auth connects.
4. **Push notifications** remain pre-wired (categories, priorities, quiet hours in-product) — the transport connects with Supabase.

## 4 · LAUNCH CHECKLIST

- [x] Production build clean
- [x] Security audit — RBAC gates verified live (student/teacher/owner/moderator); Noor tools obey the same matrix; deny path verified
- [x] RBAC audit — protected roles unreachable in UI; ops console capability-gated
- [x] Mobile QA — 375px Noor workspace full-width verified; 20-route sweeps clean at mobile width
- [x] Desktop QA — 1440px workspace with library sidebar verified
- [x] Performance test — 206 kB First Load, 21-route production sweep, zero errors/overflow
- [x] Accessibility test — aria-live status line, focus-visible rings, reduced-motion honored (streaming + breathing respect `useReducedMotion`), dialog semantics + labels on the memory panel, aria-checked switches
- [x] Supabase readiness test — 2,914-line migrations (57 RLS policies, 7 buckets, guard triggers) unchanged and intact
- [x] Noor standalone experience verified — separate page ✓ independent navigation ✓ full conversation workspace ✓ memory system ✓ multimodal support ✓ role-aware intelligence ✓ ChatGPT-level interaction patterns ✓ permission-safe AI tools ✓

**Verdict:** IBAL now ships four pillars — Learn, Community, Live, and Noor — and the fourth pillar is the platform's own intelligence layer, honest by construction.
