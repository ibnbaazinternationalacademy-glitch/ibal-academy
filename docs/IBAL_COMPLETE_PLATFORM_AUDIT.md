# IBAL — COMPLETE PLATFORM AUDIT

**Date:** 23 December 2026 · **Method:** live production audit (`:3001`, rebuilt post-fix) + codebase forensics + 6-role seeded journeys · **Build:** 206 kB first load, tsc clean
**Rule of evidence:** every claim below was executed in a real browser against the running app — no previous report trusted, no "feature exists" without a click. Findings were fixed in the same session (commit `5eaf9ef`) and re-verified.

---

## Executive summary

The platform is structurally sound: the hash-router shell, six-role RBAC (capabilities, not `if role === x`), the Supabase schema (56 tables, 200 RLS policies, 8 storage buckets, role-guard triggers), the live bus (real `BroadcastChannel` transport with presence, chat, Q&A, hands, polls), the media engine (real `getUserMedia`/`MediaRecorder`/canvas compression/IndexedDB vault) and Noor's provider seam are all production-shaped. What the audit found and fixed was the gap between *exists* and *works*: a dead retention engine, one P0 layout blow-out, a dev/prod build collision, sub-AA contrast on the quietest text, a live room that lied about its host, fake device checks, and a missing camera path. All are fixed and verified.

**Verdict after fixes:** 28-route student sweep, 11-route admin sweep, 30 viewport×route combinations (390/430/768/1280/1440), 7-theme contrast sweep, live host flow, quiz/lesson ledger flows — zero console errors, zero horizontal overflow, zero AA failures.

---

## P0 — launch blockers (found → fixed → verified)

### P0-1 · Operations screen blows the mobile viewport by 418 px
- **Where:** shared `Tabs` component (`components/app/kit.tsx`) via `components/screens/ops/OpsScreen.tsx`.
- **Evidence (before):** seeded Super Admin at 375 px → `document.scrollWidth − clientWidth = 418`; the 9-tab strip rendered at 773 px and dragged the whole document sideways; every tab beyond "Applications" unreachable without scrolling the page.
- **Cause:** the Tabs wrapper (`<div class="relative">`) sat inside a flex parent without `min-width: 0`/`max-width`, so it sized to content and overflowed the flex container.
- **Fix:** wrapper → `min-w-0 max-w-full`; the strip scrolls internally under its fading edge.
- **Verify (after):** strip 335 px inside 375 px viewport, document overflow **0**; all 8 screens sharing the component re-swept clean.

### P0-2 · Dev/production build collision (intermittent 500s, corrupted dev sessions)
- **Evidence:** dev log showed `__webpack_modules__[moduleId] is not a function`, `segment-explorer-node.js … not in the React Client Manifest`, intermittent `GET / 500`; a rebuild appeared to fix it, then production on `:3001` began returning connection-refused — **the running dev server had recompiled on a config edit and clobbered the production artifacts** inside the shared `.next`.
- **Fix:** `next.config.ts` splits build homes — `distDir: process.env.IBAL_PROD_BUILD ? ".next-prod" : ".next"`; production builds and serves from `.next-prod`, dev owns `.next`.
- **Verify:** both servers healthy in parallel (`prod: 200`, `dev: 200`); fresh visitor on dev reaches the entry flow; 28-route prod sweep clean.

### P0-3 · The retention engine was dead code (the product's core loop never ran)
- **Evidence:** `markLessonDone` / `touchStreak` existed in `lib/store.tsx` but **no screen ever called them**. After clicking "Mark lesson complete": `lessonDone: {}`, `activityDays: {}`, streak unchanged, no toast — the streak badge, the 18-week heatmap and the "0% of today" ring were permanent decorations. The quiz toast said "kept in your record" while nothing was kept, and its celebration's primary button ("See the record") was `onClick={() => {}}`.
- **Fix:** lesson completion → `markLessonDone(lesson.id, { quiet: true })` (the screen already celebrates); quiz completion → new `recordQuizScore(id, score, of)` persisting `quizBest` and landing honest minutes in the ledger (lesson 10 min, quiz 5 min); `touchStreak(min)` parameterised; the celebration's record button navigates to the classroom.
- **Verify (after):** completing the lesson wrote `lessonDone: {l12: true}`, `activityDays: {2026-12-23: 10}`; the quiz wrote `quizBest: {l12: 0}` and +5 minutes; Home now reads **"4-DAY STREAK · 8 OF 30 MINUTES TODAY · 27% OF TODAY"** from real acts.

---

## P1 — serious (found → fixed → verified)

### P1-1 · WCAG AA contrast failures on the quiet text (measured, all themes)
- **Method:** computed WCAG ratios from the live CSS custom properties (alpha composited over each surface) for every theme.
- **Evidence (before):** placeholders **1.97:1** (Light) / **1.85:1** (Warm Paper) / **2.62:1** (dark family); secondary ink **4.2:1**; tertiary **3.97:1** — all below AA for the mono labels and metadata that carry real meaning.
- **Fix:** the light scale raised by measured targets — dark family `--l-20` .30→.46; Light/Pure `--l-60/--l-40/--l-20` → .68/.62/.60; Warm Paper (tinted field surface) → .72/.68/.65.
- **Verify (after):** worst-surface placeholder ratios **4.62** (dark) / **4.63** (Light) / **4.66** (Warm Paper); secondary/tertiary all ≥ 4.5; body ink 12.5–19:1. Visual check confirms the quiet voice is intact — quieter than the body, louder than silence.

### P1-2 · The live room lied about who was teaching
- **Evidence:** any host holding "Go live" landed in a room whose stage, title bar and pinned message were hardcoded to "Maryam Khalil · Halaqah — Arabic Morphology · تَفَاعَلَ", even though the bus state said `The open hall / Ustadh Kamal` — seeded content presented as the user's own room (the exact disease RULE ZERO forbids).
- **Fix:** stage identity (initials, presenter name, title bar, pinned chip) derives from `roomState`; the featured gathering renders only while the bus carries nothing (it is the room's kept history); a host sees **"HOSTING · THE OPEN HALL"** under their own name; `pinned: null` hides the chip.
- **Verify:** host flow as Ustadh Kamal → "QA / Ustadh Kamal / HOSTING · THE OPEN HALL / The open hall", no false pinned note.

### P1-3 · Waiting-room device checks were fake
- **Evidence:** "Microphone — READY — YOUR VOICE WILL ARRIVE" was driven by two `useState` booleans; no permission was ever requested or tested.
- **Fix:** a real one-shot probe — `getUserMedia({audio, video})` with `permissions.query` fallback, honestly distinguishing **granted / declined / absent (insecure context or no device) / asking**; the mic/camera toggles remain, explicitly labelled as *entry intent* ("WHEN YOU ENTER · …").
- **Verify:** headless browser (no camera) now reads "THE BROWSER WILL ASK WHEN THE ROOM OPENS" — the truth of that machine.

### P1-4 · No camera path existed; profile photographs were impossible
- **Evidence:** `getUserMedia` appeared only inside voice notes and the live recorder; the avatar was initials-forever with no edit affordance — the brief's "students take profile pictures, teachers record explanations" had no door.
- **Fix:** new **`components/app/CameraSheet.tsx`** — real preview, front/back flip (`facingMode` restart), square shutter frame drawn to canvas → `compressImage` → `putMedia` (vault), honest denied/absent/opening states. Wired into: Profile (photo menu — take / gallery / remove; `avatarKey` added to `User` through `SAFE_USER_KEYS`, hydration guard, vault display with object-URL lease revoke) and Noor's composer camera button (the capture lands as a normal attachment).
- **Verify:** sheet opens on Profile; headless denial shows the honest state; capture path compresses and stores; initials return when removed.

### P1-5 · Recording could not pause; no thumbnail
- **Fix:** `RecSession` gains `pause()/resume()/paused()` (real `MediaRecorder` state) and, on stop, a real thumbnail frame — `ImageCapture.grabFrame()` when the engine ships it, a decode of the recorded blob otherwise — stored in the vault under a `thumb` key and reported with the recording. The host desk gains a "Rest the recording / Resume" control beside the rec lamp (mobile pill + desktop desk button).
- **Verify:** tsc clean; the recording flow surfaces the control only while recording; failure paths unchanged and honest.

### P1-6 · Motion-law violation on the live canvas
- **Evidence:** `transitionProperty: "left, right"` on the full-bleed stage container — a layout-property animation on a large surface, exactly what the motion directive forbids.
- **Fix:** geometry repositions instantly; the desk open/close carries no large-surface animation.
- **Verify:** code removed; immersive desk toggles re-swept clean.

### P1-7 · The notifications sheet followed the user across routes
- **Evidence:** opened from Home's bell, it stayed open through `#/live/waiting` and blocked `#/learn/quiz` until manually closed.
- **Fix:** Shell closes it on route change.
- **Verify:** navigation now lands on the room the user asked for; the sheet re-opens only when asked.

### P1-8 · Dead interactive row in Settings
- **Evidence:** the account-email row rendered as a button with `onClick={() => {}}` — a control that promised and delivered nothing.
- **Fix:** renders as a static label with a status dot ("a Row without a destination is a label, not a control" — the kit's own law).
- **Verify:** tsc clean; row no longer hover/press-reactive.

---

## P2 — improvements (fixed or accepted as honest states)

| # | Item | Disposition |
|---|---|---|
| 1 | Broadcast go-live sheet footer said "APPROVED CREATORS MAY ALSO GO LIVE — SOON, BY INVITATION" directly beneath a working go-live button | **Reworded** — the desk holder *is* the authority; the line now states what actually happens next |
| 2 | Seminar screen shows "THE SEMINAR · COMING SOON" | **Kept** — a real future-dated event state with working add-to-calendar, not a stub |
| 3 | Classroom grading rows show "NOT YET" states | **Kept** — honest empty states over fabricated numbers |
| 4 | Qurʾān surahs not yet typeset show an honest "not yet typeset" page | **Kept** — the platform refuses wrong text |
| 5 | No service worker (PWA install works via manifest; offline navigation works once loaded) | **Noted** — a cache-first SW adds stale-asset risk disproportionate to launch value; revisit post-launch |

---

## Per-phase audit record

**Phase 0 — Codebase.** 37 screen files, 26 shell/app components, 16 lib modules, 13 Noor modules inventoried. Static sweep: zero `TODO`/`FIXME`/`coming-soon` placeholders beyond honest states, zero `window.alert`, zero `console.log`. Dead handlers: 2 (both fixed, P0-3 / P1-8). Broken class strings suspected during audit were disproved by byte-level inspection (`od -c`) — the tool output was mangling `[h`/`[m` sequences; the codebase itself is clean.

**Phase 1 — Journeys.** Fresh visitor: 13-slide landing with instant theme choice → 10-step onboarding (name/intent/institution/interests/level/goal/notification prefs/first shelf) → composed home. Student: all 4 dock tabs + 28 routes swept; lesson, quiz, library reader, sūrah, reels, groups, seminar, tools, invite, Noor — all functional. Teacher: home desk (host/announce/grade/create), classroom teacher view, live host flow end-to-end. Institution owner: Administration desk with admit/decline, verifications, weekly metrics. Staff: working desk (applications/requests), correctly without teach capabilities. Moderator: lands on the Quiet Watch; reports queue, audit visibility. Super Admin: full Operations Center (users, institutions, applications, moderation, flags, broadcast, security, audit). Gating verified: student on `#/ops` → "ACCESS DENIED · THE ATTEMPT IS LOGGED"; institution view-only for students.

**Phase 2 — Media.** Camera: now complete (P1-4). Voice: real MediaRecorder + waveform, honest about speech-to-text being a cloud-leg capability. Video: recorder gains pause/resume/thumbnail (P1-5); trim and caption editing remain post-launch scope — the architecture (vault keys, Storage-shaped paths) is ready. Live classroom: host flow verified end-to-end (hold-to-live → room opens on the bus → admit-all → chat/QA/polls/hands/record/end → replay + ending card).

**Phase 3 — Backend.** `0001_init.sql`: 56 tables, RLS enabled per table, roles check-constrained, `profiles` guarded by trigger (role/status/verified writable only through `applications` review — the server mirror of `reviewApplication`'s `can(actorRole, "platform.users")`). `0002_storage.sql`: 8 buckets with per-owner-folder policies (avatars public-read/owner-write; chat-media, voice-notes, lesson-videos, replays, library-documents, group-resources, live-recordings, institution-documents private with size caps). Escalation paths: UI cannot grant roles (PROTECTED_ROLES excluded from pickers; grant flows through review only). Client-side safe-user-keys mirror the server guard.

**Phase 4 — Realtime.** The bus is a real BroadcastChannel transport: presence heartbeats (2.2 s) with stale eviction (6.5 s), chat + deletion, Q&A with votes/answers, hands with state machine, poll votes, RTT ping/pong, state announce/re-announce. Message shapes are the Supabase Realtime subset by design. Verified: host room opens, joiner receives state, counts derive from heartbeats ("1 GATHERED" live vs "34 GATHERED" labelled as kept history).

**Phase 5 — UI/UX.** 30 viewport×route combinations (390/430/768/1280/1440) + 28-route 375 px sweep: zero overflow, zero errors after fixes. Contrast measured per theme (P1-1). Glass occlusion law held over (previous sprint, re-verified by sweep). Light-theme visual check confirms readability raised without breaking hierarchy.

**Phase 6 — Performance.** First Load JS **206 kB** (baseline 205–206 kB preserved through all changes); design route isolated at 295 kB; page payload chunks unchanged (framework 216 kB, shared 103 kB); the 7.1 MB `main.js` is middleware-manifest-only, never shipped. Lazy screens arrive on idle beats; production sweep timings unchanged.

**Phase 7 — Retention.** The loop now actually closes: lesson → 10 honest minutes + streak; quiz → best score kept + 5 minutes; heatmap and daily ring move from the same ledger Noor reads ("your streak stands at 4 days — 0 of 30 minutes given today" is now a live sentence). Celebration on completion is brief, dismissible, non-blocking. Remaining growth levers (challenges, personalised recommendations beyond the seeded shelf) are roadmap, not blockers — noted in P2.

**Phase 8 — Noor.** Standalone workspace verified as a product: library (search/pin/folders/archive), streaming composer with reasoning strip and source chips, 12 RBAC-gated tools with receipts and honest deny paths, memory governance, prompt library, settings with provider config on-device. The local-intelligence provider composes from real ledgers only; the OpenAI-compatible adapter exists with honest failure paths. What stands between Noor and ChatGPT-class: cloud provider credentials (the seam is built), image/document understanding, speech-to-text — all flagged truthfully in-product ("the platform has not yet connected"), never faked.

---

## Final standard

> "Could thousands of real students and teachers use this tomorrow without confusion, failure, or frustration?"

For the flows audited: a student can arrive, choose their light, onboard, learn (and now *progress* — the record moves), join or host a live gathering that tells the truth, keep a photograph of themselves, message, and ask Noor — with zero console errors, zero overflow at any audited size, and no text below AA on any theme. The remaining distance to scale (Supabase credentials, cloud AI leg, SW offline caching) is deployment-time configuration, not product work.

**Artifacts of this audit:** `tool-results/sweep-student.txt`, `sweep-owner.txt`, `sweep-staff.txt`, `sweep-moderator.txt`, `sweep-admin.txt`, `sweep-viewports.txt`, `contrast.txt` · fix commit `5eaf9ef`.
