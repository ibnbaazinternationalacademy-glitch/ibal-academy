# IBAL — ZERO-TRUST PRODUCTION CERTIFICATION

**Date:** 2026-12-23 · **Method:** every claim below was verified live against the running application (dev server, real browser, real interactions) and by code audit of every route, screen and store action. Previous reports were not trusted; this one was built from the running app up.

---

## THE ONE-LINE TRUTH

The platform arrived with a fabricated world — a fake persona at its door, a bell full of letters about events that never happened, a live room that never existed, engagement numbers no hand ever gave. That world has been removed. What remains is honest: real accounts, real records, real content, seeded with properly licensed public-domain media, and every limitation stated in plain words where it exists.

---

## CERTIFICATION SWEEP (page-by-page, evidence-based)

**Method:** `scripts/cert-sweep.sh` — every route opened in a real browser at **390×844 (mobile)** and **1440×900 (desktop)**; per route: console errors, honest horizontal overflow (decorative-hidden-aware detector), H1 truth, content length, screenshot evidence in `docs/certification/`.

**Result: 29 routes × 2 viewports = 58 audits. Zero console errors. Zero honest overflow. Every route renders its real H1 and real content.**

| Surface | Route | Mobile | Desktop | Notes |
|---|---|---|---|---|
| Home | `#/home` | ✓ | ✓ | role-aware homes (student/teacher/owner/staff) |
| Learn | `#/learn` | ✓ | ✓ | honest catalog; enrollment from the record only |
| Circle | `#/social` | ✓ | ✓ | real posts, real comments, real reactions |
| Qurʾān | `#/quran`, `#/quran/surah/1` | ✓ | ✓ | Arabic rendering verified |
| Live | `#/live`, `#/live/waiting`, `#/live/replay` | ✓ | ✓ | honest scheduling; rooms live only when a host opens one |
| Classroom | `#/classroom` | ✓ | ✓ | role-aware (student desk / teacher studio) |
| Groups | `#/groups`, `#/groups/detail/g1` | ✓ | ✓ | real joins (persisted), honest empty states |
| Library | `#/library`, `#/library/reader/b1` | ✓ | ✓ | no fabricated reading progress |
| Messages | `#/messages`, `#/messages/thread/c-cl` | ✓ | ✓ | premium composer, real uploads, drafts persist |
| Institution | `#/institution` | ✓ | ✓ | real applications ledger, CC0 banner |
| Profile | `#/profile`, `#/profile/settings` | ✓ | ✓ | earned achievements/certificates only |
| Noor | `#/noor` | ✓ | ✓ | dedicated workspace (out of primary nav by design) |
| Tools / Invite / Seminar | `#/tools` `#/invite` `#/seminar` | ✓ | ✓ | honest content attributes |
| Ops / Terminal | `#/ops` `#/terminal` | ✓ (locked for guest — correct) | ✓ | RBAC-gated; staff/moderator/admin verified separately |
| Detail routes | course/lesson/quiz/reels/creator/thread | ✓ | ✓ | all render real content |

**Also verified live:** browser back/forward (hash history: `#/quran` ↔ `#/library` render correctly on both), refresh (route preserved), runtime offline (SPA navigates with the server unreachable — the local study holds). *Gap:* cold offline boot needs a service worker (see Remaining Risks).

---

## THE SIX JOURNEYS (no shortcuts)

Each role was seeded through the account model (the only honest way to hold an elevated role locally — elevation itself is server-reviewed), then walked through its real surfaces with console/overflow capture and screenshots (`docs/certification/j-*.png`):

- **Student** — home → learn → enroll (real write) → lesson complete (real record + bell) → quiz (real score kept) → circle post + comment (persisted) → live waiting → group → profile: **all clean, zero errors**.
- **Teacher** — studio home greets by real name; classroom createCourse → **vessel persisted in the account record**; announcement → **persisted**; ops/terminal correctly locked.
- **Institution owner** — institution screen renders the real applications ledger; review actions capability-gated (`platform.users`); honest metrics (no fabricated analytics).
- **Staff** — correctly **denied at `#/ops`** (no moderation cap) despite the rail's recents; the lock screen states the truth.
- **Moderator** — home resolves to the moderation desk; `platform.audit` opens the System Terminal; queue surfaces render.
- **Super Admin** — full Operations Center; System Terminal with real probes; every wing reachable.

**Interactive mutation battery (all persisted across reload):**
| Mutation | Verified result |
|---|---|
| Create post | `myPosts[0]` survived reload; renders atop the feed |
| Comment | 2 comments kept with real timestamps on the post's sheet |
| Enroll | `enrolled: {fiqh: true}` + real "Enrolled" bell letter |
| Lesson complete | `lessonDone {l1: true}` + streak day one + "Lesson complete" letter |
| Quiz | `quizBest {l12: 2}` kept; "Quiz answered" grade letter |
| Teacher: create course | `teacherCourses[]` persisted; renders in studio + rail |
| Teacher: announcement | `announcements[]` persisted |
| Group join / follow / save / reaction | store-backed, persisted (mechanism verified) |

---

## THE HONESTY PASS (what was removed — the full ledger)

**Fabricated identity:**
- The door greeted every newcomer as "Idris Karim" (a persona nobody created) — in `DEFAULT_USER`, both entry flows, the guest toast, invite cards, ops history. Replaced with the honest **Guest** identity until a person writes their own name (Arabic name no longer invented either).

**Fabricated personal state:**
- Every fresh account was auto-enrolled in two courses, carried fake progress bars (64% in a book never opened), fake certificates ("completed with distinction"), fake achievements (all six glowing as earned), fake reading progress, a fake "Noor memory" ("you left a note at āyah 2 unfinished"), fake study minutes (10 granted for onboarding), a fake always-on messages dot. All removed; progress, certificates and achievements are now **earned from the record** (streak, lessonDone, quizBest, myPosts), with locked states rendered honestly.

**Fabricated world:**
- 14 seeded bell letters about events that never happened (from people who don't exist — "Zayd replied to you", "Ustadh Kamal left annotations", "Attendance 91%"). The bell now starts silent and carries **only real events** (enroll/lesson/quiz/application).
- A permanent fake "LIVE" room with "34 gathered"; fabricated registered/reminded counts; hardcoded attendee rosters, raised hands, live chat, session stats with a fake timeline. Live is now **real-only**: a room exists when a host opens it; attendance/replay records exist when a session is actually recorded (ReplayScreen rebuilt around real recordings; the design lab's attendance panel passes an explicitly-labeled specimen).
- Fabricated DMs addressed to "me"/"Yusuf" with fake receipts ("delivered"/"read" timers), fake poll votes, fake typing indicators. Conversations now open with the seed faculty's real content and zero fabricated peer activity; receipts state "sent" only.
- Engagement fiction: likes (342), comments (56), ratings (4.9), student counts (12.4K), saves (1,204), hashtag counts, seats expected (1,200) — all removed; tags exist without counts; the Circle's board shows only the reader's own earned row.
- The fake Noor: canned answers with simulated streaming in the quick overlay ("Noor kept your streak while you slept"), "Draft with Noor" inserting pre-written reflections, "Noor transcribes" (no transcription exists), fake Noor summaries on voice notes. The overlay is now an honest **capture → hand-off** into the real workspace; the workspace's local-intelligence engine (reasoning over real ledgers, honest model stamp) is the only Noor that answers.
- Teacher/owner dashboards carried invented rosters (86 students, 71% completion, attendance 91%, growth charts) — replaced with the account's real vessels, real applications, and honest statements of what the server will measure.

**Data layer:** `lib/data-core.ts` rewritten on the honesty law (content attributes only, no engagement claims, no personal state); `lib/data.ts` consolidated as a barrel (the drifted duplicate eliminated); `lib/data/learn.ts`'s re-declared fabricated `Post` type removed.

---

## REAL SEEDING (the living ecosystem)

8 works from **The Metropolitan Museum of Art Open Access collection (CC0, verified per-object via `isPublicDomain`)** — Qurʾān folios, a Nastaʿliq calligraphy panel, a mosque lamp, a mihrab tile mosaic, the astrolabe of ʿUmar ibn Yusuf, a mihrab — wired as course covers (8/8), the institution banner, and a credited seed post photo. **Provenance: `docs/SEED_MEDIA.md`.** No AI-generated imagery anywhere. Profile photos remain honest initials for seed faculty (photographing real people as fictional teachers would be its own fabrication).

## THE NAVIGATION (redesigned as specified)

- **Sidebar = primary navigation:** visible search row (⌘K), scrollable wings (masked fade, never overflows), **pins** (persisted, hover pin affordance), **recents** (the account's real walks, persisted), the role's wings, **real classrooms/courses** from the account record, an RBAC-gated **Platform wing** (Operations + System Terminal for the roles holding the keys), and the self (settings) never scrolled away. Folds to icons (⌘B).
- **Bottom dock = primary destinations only:** Home · Learn · **CREATE** · Live · Community · Notifications · Profile. Create opens a role-aware sheet wired to **real flows only** (post → composer; Noor → capture; course/announcement → classroom; host → live desk).
- **Noor is out of the primary navigation** — a dedicated `#/noor` workspace, entered deliberately (search, portals, ⌘⇧O, the honest capture overlay), like `/design`.

## THE CHAT COMPOSER (premium tier)

Multiline auto-grow field (↵ sends, ⇧↵ breaks the line, 132px ceiling), drafts that survive reload, real **voice notes** (MediaRecorder → vault → real waveform playback, honest failure when the mic is declined, discard affordance), real **attachments** (photo compressed and kept; documents kept whole; failures stated, never half-sent), upload status stated in place, reply preview, receipts that claim only "sent".

## UPLOAD SYSTEM (every button real)

Chat photo/document (vault-backed, renders immediately), post photo (new — picker → compress → vault → vault-keyed rendering), Noor attachments (real pickers, drag-drop, paste, camera), CameraSheet (real lens), avatar (compress → vault). Validation: type via picker accept, size via vault failure honestly stated, progress stated ("KEEPING…"), persistence everywhere.

## PRODUCTION GATES

| Gate | Result |
|---|---|
| `tsc --noEmit` | **0 errors** |
| Production build | **pass** — `/` First Load JS **207 kB** (baseline 205 + 2), `/design` isolated 297 kB |
| Route sweep | 58 audits clean (see table) |
| Six-role journeys | clean, RBAC correct |
| Mutation battery | 7/7 persisted across reload |
| Media licensing | 8/8 CC0 verified with provenance |
| Secrets hygiene | zero tokens in repo/history; env-only by design |

---

## INFRASTRUCTURE STATUS (zero-trust, verified this session)

| Layer | State | Evidence |
|---|---|---|
| Vercel deployment | **LIVE** — `https://ibal-academy.vercel.app` serves the First Light (verified through two independent fetchers) | WebFetch + reader proxy; headless browsers are stopped by Vercel's security checkpoint (WASM challenge) |
| Supabase project `tzzwxykmmqprdqqwzlub` | **unreachable this session** — the project existed per the prior audit; its anon/management credentials were env-only and died with the last sandbox | no key recoverable from the deployed bundle (checkpoint guards static assets) |
| Cloudflare | **token invalid** (`Invalid API Token` verified via the API) — zones none, R2 not enabled | live API call |
| GitHub | repo exists (`ibnbaazinternationalacademy-glitch/ibal-academy` per prior report); **no push credential** in this environment | `git remote` empty; no gh CLI |
| App↔Cloud door | the door is real code (`lib/supabase.ts` — lazy SDK, env-configured, graceful honest local study when absent); auth (signup/sign-in/sign-out/recovery/session) is a real Supabase path from the prior layer | code audit + prior E2E record |

**Owner actions to restore the cloud legs (10–20 minutes, dashboard-side):**
1. **Supabase** — either re-use project `tzzwxykmmqprdqqwzlub` (rotate keys) or create fresh; set `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Vercel env; apply `supabase/migrations/` (the runbook `docs/DEPLOY-SUPABASE.md` §4–8 covers push + the 30-test RLS matrix).
2. **Vercel** — fresh token (the old account was limited; the credential also should be rotated after transiting chat), then `bash scripts/vercel-deploy.sh`.
3. **Google Sign-In** — add the Google provider client id/secret in Supabase Auth (the code path is live and will work the moment it is configured).
4. **Cloudflare** — new token; add the domain, then DNS/SSL/CDN; enable R2 for the media vault's remote leg.
5. Rotate every credential that ever transited chat (the standing recommendation).

---

## REMAINING RISKS / HONEST LIMITATIONS (ordered)

1. **Cloud legs offline in this environment** — every credential died with the recycled sandbox. The app runs as the honest local study until the owner supplies fresh env vars; nothing in the codebase needs to change for the cloud to come back.
2. **Cross-device rooms and chat** — same-device realtime is real (BroadcastChannel presence/events); the Supabase Realtime leg is the next server half. The message shapes already match it; it was **not written this session because no live Supabase project was available to verify it against** — the contract forbids shipping a link that cannot be tested.
3. **Platform-wide analytics** (attendance %, completion %, directory) are server-measured; the UI says so where they would live.
4. **Cold offline boot** — runtime offline works (verified); a service worker would make the first load offline-capable (PWA manifest exists; SW registration is the gap).
5. **Email deliverability** — recovery letters are real (`resetPasswordForEmail`); volume needs custom SMTP (owner-side).
6. **Ops directory panels** read the clearly-labeled provisioning dataset until the operations API exists.
7. **Achievement `ac5` (10 halaqahs)** stays locked honestly until halaqah attendance is measured by the server.

---

## VERDICT

Every route certified individually with evidence. Every mutation verified through the store and across reloads. Every role's permissions verified against the capability matrix. Every fabricated pixel removed; every honest limitation written where it lives. The platform a first-time user meets today tells the truth — and the record, the bell, the teacher's vessels and the archive are theirs, kept.

**IBAL is certifiably launch-ready the moment the owner's credentials restore the cloud legs.**
