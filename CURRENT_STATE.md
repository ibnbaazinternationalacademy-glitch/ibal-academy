# CURRENT_STATE.md — IBAL full survey (production stabilization sprint)

**Written:** 24 December 2026 (UTC) · **Repo HEAD:** `881d255` (main, pushed to origin) · **Survey method:** code read + live Supabase (management API SQL), live Vercel chunk forensics, local production build, real ICE relay allocation.

RULE ZERO honored: the running application and the live database are the only sources of truth. Every claim below is checked, not remembered. This revision supersedes the `5952128` survey: three commits landed since (`1b3d813`, `50e68c6`, `881d255`) and every verification below was re-run against them.

---

## 1. Architecture

| Layer | State | Evidence |
|---|---|---|
| Framework | Next.js 15 (App Router) + React 19 + Tailwind 4 + framer-motion 12; single route `/` carrying the whole product via hash routes; `/seminar` public door; `/design` fail-closed gated by `middleware.ts` | `app/page.tsx`, `app/seminar/page.tsx`, `middleware.ts` |
| Cloud client | `lib/supabase.ts` — env-config only (`NEXT_PUBLIC_SUPABASE_URL/_ANON_KEY_`); graceful honest degrade to local state when absent | `lib/supabase.ts` |
| Data access | `lib/cloud.ts` (~900 lines) — the whole academy ledger speaks REST under RLS | grep: 40+ table touches |
| Storage | `lib/storage.ts` — one upload door: XHR progress, bucket size laws, retry, signed URLs for private buckets | `lib/storage.ts` |
| Realtime | Two legs: BroadcastChannel (same device) + Supabase Realtime **broadcast** channels (cross-device); no postgres_changes dependency by design | `lib/liveBus.ts`, `lib/cloud.ts` |
| State | `lib/store.tsx` (~1800 lines) — local cache key `ibal.state.v1` + `refreshAcademy()` pulling catalog/library/reels/circles/live/studies/certificates/saves in one breath | `lib/store.tsx` |
| Roles | `lib/roles.ts` capability matrices; server-enforced by `has_cap()`/`profile_role()`/`is_admin()` SQL helpers inside every policy | `supabase/migrations/0001_init.sql` |
| **Lint gate** | **NEW (1b3d813): ESLint 9 + eslint-config-next, 0 errors 0 warnings across 250+ files; no-console law; deps pinned to 0 vulnerabilities (postcss override)** | `eslint.config.mjs`, `npm run lint` |

## 2. Build gates (re-run today, HEAD `881d255`)

- `npx tsc --noEmit` — **clean**
- `npm run lint` (ESLint 9) — **0 errors, 0 warnings**
- `npm run build` (production) — **clean, 218 kB first load**, 6 static routes

## 3. Routes

Real paths: `/` (shell), `/seminar` (public hand-off), `/design` (404 without lab key — fail-closed, verified).

Hash routes: `home · learn · learn/course/:id · learn/lesson/:id · learn/quiz · library · library/reader/:id · live · live/waiting/:id · live/room/:id · live/room/seminar · live/replay · seminar · groups · groups/detail/:id · social · social/reels · social/profile/:id · messages · messages/thread/:id · quran · quran/surah/:id · noor · profile · profile/settings · ops · terminal · tools · invite · classroom · institution`.

## 4. APIs / cloud touchpoints

- Auth: signup, sign-in, password recovery; auto-profile via `handle_new_user` trigger.
- REST: profiles, courses, lessons, enrollments, lesson_completions, certificates, library_items, reels, reel_likes, groups, group_members, group_threads, group_thread_replies, group_events, group_resources, posts, comments, post_likes, follows, conversations, conversation_members, messages, notifications, notification_prefs, saved_items, live_sessions, live_registrations, live_chat_messages, live_attendance, quiz_attempts, quiz_questions, applications, invites, institutions, institution_members, memorization_items, reader_progress, search_recents, streaks, user_achievements, feature_flags.
- RPC: `issue_course_certificate`, `record_attendance` (NEW, 0009), `has_cap`, `profile_role`, `is_admin`, `is_enrolled`, `is_group_member`, `is_live_participant`, `institution_role`, `write_audit`, `bump_reel_likes`, `auth_uid`, `rls_auto_enable`.
- Realtime broadcast channels: `ibal-live-room:*` (signaling + chat + presence), `ibal-dm:*` (instant message relay).

## 5. Database (LIVE, verified via management API)

- **56 public tables. RLS + ≥1 policy on every table.**
- **10 storage buckets live** (avatars public; the rest private with per-path policies).
- Migrations applied and verified by behavior: 0001–0006, plus **0007 owner-column auth.uid() defaults** (probe-proven: an honest write without an owner column now succeeds), **0008 certificate course binding** (`(user_id, course_id)` uniqueness — the second claim says `already-issued` for the SAME course, not the same title), **0009 `record_attendance` RPC** (one row per session+hand, minutes accumulate, idempotent under double close).
- Data posture after today's residue sweep: **8 users (6 real + 2 idempotent QA probe accounts), 1 real post, 0 courses, 0 lessons, 0 live sessions, 0 certificates, 0 reels, 0 groups, 0 notifications, 1 real follow (broadcaster → real user), 0 probe storage objects.**

## 6. Auth

- Supabase auth (email+password), auto-verified email config, `handle_new_user` mints student profile.
- Protected roles (teacher/owner/staff/moderator/admin) granted server-side only; promotion is SQL by the owner (documented in launch checklist).
- No token leakage in bundle (verified by chunk sweep).

## 7. Realtime / livestream

- WebRTC rig: idempotent start, ask-ladder with retry, transient-verdict patience, `swapTracks`, camera-death honest error cards.
- Signaling: liveBus two legs; host-authority verification; epoch law (stale ENDED can never overwrite a fresh open); **host-staleness watchdog (881d255): a vanished host no longer leaves late viewers on eternal CONNECTING — 6.5s room / 8.5s joined watchdogs tell the truth.**
- ICE: STUN base + TURN merged at runtime from `feature_flags` row `key='turn'` (anon-readable). **Row verified populated with Cloudflare-generated short-lived credentials (48h TTL); a real RFC 5245 ICE stack (aioice) obtained RELAY CANDIDATES on UDP (`104.30.149.219:42876`) and TCP (`104.30.136.181:34195`) — the relay WORKS end to end.** Rotation scheduled every 24h (credential half-life); `scripts/turn_refresh.py` is the one command.
- Durable evening: `live_sessions` row at GO LIVE, registrations (idempotent upsert), attendance via the DB's own RPC, persistent chat hydration, replay shelf with host-authority upload.
- **THE CLASSROOM'S MISSING VIDEO (owner-confirmed flaw, fixed at HEAD): `/#/live/room` (LiveClassroom) mounted NO `<video>` element at all — the mihrab arch was a placeholder with nowhere for a host stream to attach, `cam`/`mic`/`share` toggles moved nothing, and `joinLive` carried no `onSignal` handler so WebRTC never existed in that room. The rebuild: (1) a `<video>` element on the stage, bound by `srcObject` — the room-host's own rig as muted self-view, the subscriber's stream with one-tap sound for viewers; (2) the Instagram-law pre-flight — "Go live now" opens the CAMERA first ("THE ROOM WAITS — SEE YOURSELF FIRST", live mic/cam/share controls, honest camera states incl. ASK THE CAMERA AGAIN) and the bus room opens only when the host taps GO LIVE; (3) full WebRTC wiring (publisher per viewer, subscriber, sig-hello ask loop, TURN merge); (4) host toggles bind the real rig, `streaming` follows the rig's truth, the recorder rides the rig's stream (never a second getUserMedia); (5) a viewer's own camera is their honest "YOUR SEAT" self-view tile; (6) LEAVE ends the room AND the camera it lit; (7) two desktop geometry defects fixed (the participants toggle no longer covers the LIVE lamp; the desk centres on the free stage and no longer buries the chat composer). Verified by `scripts/classroom_stream_probe.py`: 18/18 — pre-flight `<video>` 1280×720 readyState 4 with moving frames, camera off/on honest, the quiet viewer's video honestly 0×0 until the hall opens, WebRTC stream arrives and decodes on a phone viewport, honest close for host and viewer, 0 console errors; the probe blocks the realtime WebSocket so no shared cloud channel is touched (the room runs BroadcastChannel + WebRTC, and the classroom writes no ledger rows). tsc clean, ESLint 0/0, build clean. Known data note (not code): the official broadcaster account's profile name is the string "Guest" — the pre-flight card truthfully shows "GUEST HOLDS THE DESK" until the owner renames the profile.**

## 8. Uploads / storage

`lib/storage.ts` is the one door — measured XHR progress, per-bucket size/type laws mirrored from DB, one patient retry, path conventions (`avatars/{uid}/…`, `lesson-videos/{courseId}/…` with teacher-of-course policy, `replays/{sessionId}/…` with host policy, `reels/{uid}/…`), signed doors for private rooms. Wired into: avatars, lesson video, library files, reels, replay recording, chat media, voice notes.

## 9. Feature domains — one-line honest state

- **Courses:** teacher publish/pour/delete, student enroll/progress/certificate — DB contract proven by the E2E probe (47/47 PASS, run today).
- **Certificates:** DB-verified completion ceremony (refuses incomplete), serial minted, teacher issuer, per-course binding. Proven.
- **Reels:** server feed, hearts with DB count trigger, author-scoped uploads. Proven.
- **Groups:** circles, seats, threads, replies under RLS. Proven.
- **Notifications:** peer-bells only, scoped kinds, merged into the bell. Proven.
- **Admin/ops:** role-gated screens; audit_log written by triggers/RPC.
- **Profile/settings:** avatars upload, notification prefs, theme system, cloud profile sync.
- **Search:** real corpus + command-K.
- **Quiz:** schema + attempts proven; no teacher-authored quiz rows yet (awaits first real teacher).
- **Analytics:** teacher roster + completions; no separate warehouse (honest boundary).

## 10. Deployment — THE GAP (re-verified today)

- **Repo (GitHub, branch `main`):** HEAD `881d255`, pushed, clean tree.
- **Production (`https://ibal-academy.vercel.app`): serves commit `8bc004a` — SIX COMMITS BEHIND.**
- **Proof:** full production chunk sweep via the webpack hash map (40/41 chunks fetched): production contains the `8bc004a`-era markers (`ASK THE CAMERA AGAIN`, `YOUR VOICE FOR THE EVENING`) and ZERO occurrences of `feature_flags` (TURN door), `claimCourseCertificate` (academy ledger), `record_attendance`, `menuitemcheckbox` (a11y), `hall went quiet` (staleness watchdog). Local HEAD build vs production hash map: only 15/41 chunk hashes match — 26 chunks differ.
- **Consequence:** the TURN door, the entire academy ledger (courses/certificates/reels/groups/library), the a11y fixes, the staleness watchdog — none are reachable by users.
- **Why:** deploys are manual (`scripts/vercel-deploy.sh`); the Vercel token was lost with the recycled sandbox; no Git integration is connected (pushes verified NOT to auto-deploy).
- **Owner actions:** provide a Vercel token (or connect Git integration) → `VERCEL_TOKEN=… bash scripts/vercel-deploy.sh`. All three gates are green today, so the deploy is safe to run immediately.
- **No localhost references** in shipped code (grep-verified).

## 11. Broken / Incomplete / Placeholder / Fake data / TODO / Dead code / Debt

- **Broken (P0):** deploy pipeline — production six commits behind (owner action above). Everything else probed today is functional.
- **Incomplete (P1):** quiz authoring awaits the first real teacher's content (schema + attempts proven); TURN credential rotation depends on a scheduled runner — **a daily rotation job is now scheduled (fixed_rate 24h, `scripts/turn_refresh.py`); the sandbox/scheduler itself must survive, or run it from any cron: `source scripts/env.sh && python3 scripts/turn_refresh.py`**.
- **Placeholder (P2):** `lib/data-core.ts` seminar schedule constant is code, not a DB row — acceptable until an admin UI exists.
- **Fake data:** none (probe residue swept today — 22 probe accounts, 71 probe bells, 1 probe course/certificate/group/library-item, 15 probe storage objects removed; posture restored to 8 users / 1 real post).
- **Dead code:** `lib/data.ts`/`lib/data-core.ts` legacy local catalogs serve the offline-first fallback — documented, not dead. One-off forensics artifacts under `scripts/` remain (P3).
- **Unused files (P3):** ~170 committed PNGs under `docs/screenshots/` + root `qa-*.png` — repo bloat; repo-local `download/`, `upload/` untracked since 1b3d813.
- **Duplicate code (P3):** screen-level empty-state blocks repeat a common pattern — candidate for one shared component (no-redesign rule).
- **Technical debt:** `lib/store.tsx` ~1800 lines; hash-route router (no deep-linkable server routes); no CI runner (probe suites are manual harnesses — the harnesses exist and pass).

## 12. What "ready" requires (ranked)

1. **Deploy HEAD to production** (owner: Vercel token or Git integration) — the single remaining P0.
2. First real course created by the first real teacher.
3. Owner-provisioned teacher account (SQL) — documented in launch checklist.
4. Optional: custom domain + SSL on Vercel, email provider (SMTP) for real recovery emails, monitoring endpoint.
