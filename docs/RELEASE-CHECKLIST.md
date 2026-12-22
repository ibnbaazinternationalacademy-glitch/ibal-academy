# IBAL — FINAL RELEASE CHECKLIST

Status: **READY FOR PUBLIC USERS** (single-device / local-persistence mode) · Supabase production wiring prepared and documented.

## Security ✓
- Permissions tested — every privileged surface gates on `can(role, capability)`; raw `role ===` checks removed from Profile/Classroom/Live.
- Admin protected — Super Admin never appears in onboarding, sign-in, settings, or any picker. The role grant happens ONLY in `reviewApplication` (capability `platform.users`, typed confirmation, audit entry). QA provisioning writes identity out-of-band (`scripts/qa-sprint.sh`), documented as the manual path the server replaces.
- RLS enabled — `supabase/migrations/0001_init.sql`: 56 tables, RLS on every table, role/status/verified guarded by trigger; 30-test verification matrix in `docs/DEPLOY-SUPABASE.md` §8.
- Audit logs working — append-only, actor + role + action + target + moment; staging rows removed from the production panel; deny attempts are themselves logged.

## Users ✓
- Onboarding complete — First Light flow: Student / Teacher / Institution / Other intents; Teacher + Institution auto-submit applications; no empty screens.
- Profiles complete — identity card (id, email, guest flag), application status cards, honest streaks (day one = day one).
- Roles working — application → review → grant loop; pending/approved/declined states truthful in Settings and Ops.

## Media ✓
- Camera — attach tray "From the camera" (`getUserMedia`-less capture attribute path on mobile; real file input).
- Uploads — real pipeline: picker → canvas compression → IndexedDB vault with honest progress; vault keys become Storage paths when Supabase connects.
- Videos / Images / Documents — real rendering (`<img>`, `<video>`), openable documents from the vault.
- Voice — `MediaRecorder` recording, decoded waveform peaks, real `<audio>` playback with seek + 1×/1.5×/2× speed.

## Communication ✓
- Chat — sent messages and drafts persist across reloads; real clipboard copy; real forward fan-out into target conversations.
- Notifications — role-filtered feeds, capability-guarded deep links, event-driven (applications, reviews, moderation).
- Realtime — BroadcastChannel typing indicators and cross-tab receipts; live bus for rooms.

## Learning ✓
- Courses / lessons / classrooms — enrollments real, lesson completion state real (`markLessonDone`), streak derived from it.

## Live ✓
- Streaming — real go-live (desk hold opens a bus room), real presence heartbeats, real viewer counts, host authority travels (slow mode, delete, pin, poll).
- Replay — host-side `MediaRecorder` session capture → vault → replay plays the real recording.
- Reels connection — recordings index ready for clip creation; seeded reels unchanged.

## Admin ✓
- Moderation — capability re-check at execution time; deny-by-default room with locked state.
- Approvals — real Applications panel (approve = typed "APPROVE", return with note).
- Controls — broadcasts typed-confirmed ("SEND"), flags audited.

## Performance ✓
- First-load: heavy corpus (Qurʾān text, conversations, ops tables) left the eager bundle; media position no longer writes localStorage at 1Hz (debounced + flush on hide); ambient GPU blur halved on phones; Arabic 300 font weight dropped; chunk failures retry instead of blanking.
- Tested widths: 375 / 390 / 414 / 430 (safe-area + dvh surfaces) · 1440 desktop.
- Production build verified (final readiness pass): `next build` compiles clean, types valid, **First Load JS 203 kB** for the product route (103 kB shared), `/design` isolated at 292 kB. Cold FCP 364 ms, TTFB 7 ms on the local server.
- Rail fold re-verified after the earlier "icons disappear" report: folding 220 → 68 px keeps 12/12 icons visible and interactive; expand restores labels.

## Production wiring
- `supabase/` — migrations (schema + RLS + storage), seed, config.
- `.env.example`, `docs/DEPLOY-SUPABASE.md` — the runbook with the RLS test matrix and the admin-provisioning SQL.
- Auth architecture: email/password + magic links via Supabase Auth; the client never owns roles.

## Final readiness pass (launch eve) ✓
- Production build: clean (was failing — `/design` prerendered labs outside `IBALProvider`; the specification page now mounts the product's own provider via `components/app/DesignProvider.tsx`).
- Route sweep on the production server: 20 routes × real h1 × zero console errors × zero honest overflow.
- Full entry flow walked as a real user: 13 steps, intent-only identity (Student), lands in the shell at "Good morning" with rail and portals — no empty screens.

## Known honest limits (launch-day truths)
1. Persistence is per-device until Supabase env vars are set — the app says so in Settings' privacy covenant.
2. Live rooms are same-device-multi-tab real (BroadcastChannel); cross-device realtime arrives with the Supabase Realtime swap documented in `lib/liveBus.ts`.
3. "Read" receipts require a real second reader; a lone device stops at "delivered" — by design, not by omission.
