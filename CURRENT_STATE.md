# CURRENT_STATE.md — IBAL full survey (before stabilization)

**Written:** 24 December 2026 (UTC) · **Repo HEAD:** `5952128` (main, pushed to origin) · **Survey method:** code read + live Supabase (management API SQL), live Vercel origin forensics, local production build.

RULE ZERO honored: the running application and the live database are the only sources of truth. Every claim below is checked, not remembered.

---

## 1. Architecture

| Layer | State | Evidence |
|---|---|---|
| Framework | Next.js 15 (App Router) + React 19 + Tailwind 4 + framer-motion 12; single route `/` carrying the whole product via hash routes; `/seminar` public door; `/design` fail-closed gated by `middleware.ts` | `app/page.tsx`, `app/seminar/page.tsx`, `middleware.ts` |
| Cloud client | `lib/supabase.ts` — env-config only (`NEXT_PUBLIC_SUPABASE_URL/_ANON_KEY_`); graceful honest degrade to local state when absent | `lib/supabase.ts` |
| Data access | `lib/cloud.ts` (~900 lines) — the whole academy ledger speaks REST under RLS | grep: 40+ table touches |
| Storage | `lib/storage.ts` — one upload door: XHR progress, bucket size laws, retry, signed URLs for private buckets | `lib/storage.ts` |
| Realtime | Two legs: BroadcastChannel (same device) + Supabase Realtime **broadcast** channels (cross-device); no postgres_changes dependency by design | `lib/liveBus.ts:207,419`, `lib/cloud.ts:568` |
| State | `lib/store.tsx` (1802 lines) — local cache key `ibal.state.v1` + `refreshAcademy()` pulling catalog/library/reels/circles/live/studies/certificates/saves in one breath | `lib/store.tsx` |
| Roles | `lib/roles.ts` capability matrices; server-enforced by `has_cap()`/`profile_role()`/`is_admin()` SQL helpers used inside every policy | `supabase/migrations/0001_init.sql` |

## 2. Folders

```
app/                    1 page + /seminar + /design (gated)
components/screens/     41 screens in 17 domains (entry, home, learn, library, live, seminar,
                        chat, groups, social, quran, noor, profile, ops, growth, classroom,
                        institution, tools)
components/app/         Shell, IBALApp (router), Overlays, MiniPlayer, gestures…
components/ui/          shared controls/content/media/social
lib/                    20 modules: cloud, storage, broadcast (WebRTC rig), liveBus,
                        roles, store, supabase, media, audio, progress, themes, vault…
supabase/migrations/    0001 init · 0002 storage · 0003 turn relay · 0004 media+notifications
                        · 0005 certificate RPC · 0006 roster visibility
scripts/                30+ harnesses (hostile_*, e2e_academy_probe.mjs, camera_death_probe.py,
                        cleanup_*_probe.py, vercel-deploy.sh…)
docs/                   20 reports/checklists (historical record)
public/                 icons, manifest, robots, sitemap, og
```

## 3. Routes (hash routes inside `/`, plus 2 real paths)

Real paths: `/` (shell), `/seminar` (public hand-off), `/design` (404 without lab key — fail-closed, verified).

Hash routes: `home · learn · learn/course/:id · learn/lesson/:id · learn/quiz · library · library/reader/:id · live · live/waiting/:id · live/room/:id · live/room/seminar · live/replay · seminar · groups · groups/detail/:id · social · social/reels · social/profile/:id · messages · messages/thread/:id · quran · quran/surah/:id · noor · profile · profile/settings · ops · terminal · tools · invite · classroom · institution`.

## 4. APIs / cloud touchpoints

- Auth: signup, sign-in, password recovery (auth/v1); auto-profile via `handle_new_user` trigger.
- REST (`/rest/v1`): profiles, courses, lessons, enrollments, lesson_completions, certificates, library_items, reels, reel_likes, groups, group_members, group_threads, group_thread_replies, group_events, group_resources, posts, comments, post_likes, follows, conversations, conversation_members, messages, notifications, notification_prefs, saved_items, live_sessions, live_registrations, live_chat_messages, live_attendance, quiz_attempts, quiz_questions, applications, invites, institutions, institution_members, memorization_items, reader_progress, search_recents, streaks, user_achievements, feature_flags.
- RPC: `issue_course_certificate` (the completion ceremony), `has_cap`, `profile_role`, `is_admin`, `is_enrolled`, `is_group_member`, `is_live_participant`, `institution_role`, `write_audit`, `bump_reel_likes`, `auth_uid`, `rls_auto_enable`.
- Realtime broadcast channels: `ibal-live-room:*` (signaling + chat + presence), `ibal-dm:*` (instant message relay).

## 5. Database (LIVE, verified via management API)

- **56 public tables.** **RLS + ≥1 policy on every table** — audit query "tables without RLS or with zero policies" returns `[]`.
- **10 storage buckets** live: `avatars` (public) + `chat-media, voice-notes, lesson-videos, replays, library-documents, group-resources, live-recordings, institution-documents, reels` (private, policies scoped per-path).
- Triggers: `reel_likes_bump` (count truth), `handle_new_user`, `set_updated_at` family, member/message/notification guards, applications review flow.
- Migrations applied to the live database: 0001–0006 (verified by behavior: TURN policy reads anon, reels bucket author-scoped, roster law works — the E2E probe proves each).
- Data posture (honest launch): **6 users, 6 profiles, 1 real post, 0 courses, 0 live sessions, 0 reels, 0 groups, 0 notifications** — the probe residue sweep holds.

## 6. Auth

- Supabase auth (email+password), auto-verified email config, `handle_new_user` mints profile with student role.
- Protected roles (teacher/owner/staff/moderator/admin) are granted server-side only — no UI can choose a role; promotion is SQL by the owner (documented).
- Session handling via supabase-js defaults (localStorage persistence); no token leakage found in bundle.

## 7. Realtime / livestream

- WebRTC rig (`lib/broadcast.ts`): module-level MediaStream owner, idempotent start, ask-ladder with retry, transient-verdict patience, `swapTracks` through every sender, camera-death honest error cards with "ASK THE CAMERA AGAIN".
- Signaling: liveBus two legs; host-authority verification on moderation events; epoch law (stale ENDED can never overwrite a fresh open).
- ICE: STUN base + TURN merged at runtime from `feature_flags` row `key='turn'` (anon-readable policy `feature_flags_select_anon_turn`). **Row exists, enabled, `note='{}'` — REAL TURN CREDENTIALS NOT YET WRITTEN.** See §10.
- Durable evening: `live_sessions` row at GO LIVE, registrations, attendance minutes, persistent chat hydration, replay shelf with host-authority upload. (E2E probe: proven.)

## 8. Uploads / storage

`lib/storage.ts` is the one door — measured XHR progress, per-bucket size/type laws mirrored from DB, one patient retry, path conventions (`avatars/{uid}/…`, `lesson-videos/{courseId}/…` with teacher-of-course policy, `replays/{sessionId}/…` with host policy, `reels/{uid}/…`), signed doors for private rooms. Wired into: avatars, lesson video, library files, reels, replay recording, chat media, voice notes.

## 9. Feature domains — one-line honest state

- **Courses:** teacher publish/pour/delete, student enroll/progress/certificate — code complete, DB contract proven by E2E probe (49/49). No real course created yet by the owner.
- **Certificates:** DB-verified completion ceremony (SECURITY DEFINER, refuses incomplete), serial minted, teacher issuer. Proven.
- **Reels:** server feed, hearts with DB count trigger, author-scoped uploads. Proven.
- **Groups:** circles, seats, threads, replies under RLS. Proven.
- **Notifications:** peer-bells only ("other hands never self"), scoped kinds, merged into the bell. Proven.
- **Admin/ops:** role-gated screens; protected roles SQL-provisioned; audit_log written by triggers/RPC.
- **Profile/settings:** avatars upload, notification prefs, theme system, cloud profile sync.
- **Search:** real corpus (server roster, real posts, real conversations) + command-K.
- **Analytics:** teacher roster + completions; no separate analytics warehouse (honest boundary).

## 10. Deployment — THE GAP

- **Repo (GitHub `ibnbaazinternationalacademy-glitch/ibal-academy`, branch `main`):** HEAD `5952128`, pushed, clean tree.
- **Production (`https://ibal-academy.vercel.app`):** serves commit `8bc004a` (THE CAMERA SPEAKS) — **three commits behind.** Chunk-forensics proof: all 40 production chunks fetched; ZERO occurrences of `feature_flags` (TURN door), `refreshAcademy`/`claimCourseCertificate` (academy ledger). The hash map of production chunks differs from a fresh HEAD build in exactly the 16 chunks that HEAD's last three commits changed.
- **Consequence:** everything built in commits `a09ff7a` (TURN), `47f512f` (academy ledger), `5952128` (contract) is NOT reachable by users. This is the single most important gap.
- **Why:** deploys are manual (`scripts/vercel-deploy.sh`) and the Vercel token lives only in the previous sandbox (lost on recycle). No Vercel Git integration is connected (pushes do NOT auto-deploy — confirmed: origin/main is ahead of production with no deploy in between).
- **No localhost references** in shipped code (verified by grep).

## 11. Broken / Incomplete / Placeholder / Fake data / TODO / Dead code / Debt

- **Broken (P0):** deploy pipeline — production three commits behind; TURN row still `{}` (no relay credentials — the seminar reaches phone networks on STUN only; symmetric-NAT viewers will fail to connect).
- **Incomplete (P1):** no ESLint config (typecheck-only static gate); quiz authoring surfaces exist but no teacher-authored live quiz rows yet (schema + attempts proven, content awaits first teacher); weather API leg is rate-limited third-party (decorative, honest failure path).
- **Placeholder (P2):** `supabase/migrations/0003` TURN row intentionally empty until Cloudflare Realtime credentials are minted; `lib/data-core.ts` seminar schedule constant (announced hour) is code, not a DB row — acceptable while admin UI does not exist, listed as debt.
- **Fake data:** none found (defabrication sprint removed all seeds; zero TODO/FIXME/console.log in lib+components+app — grep-verified today).
- **Dead code:** `lib/data.ts`/`lib/data-core.ts` retain some legacy local catalogs used for offline-first fallback — documented, not dead. `scripts/report-body.pdf` + `parse-diag/parse-trace` are one-off forensics artifacts (P3 cleanup).
- **Unused files (P3):** 170 PNGs committed under `docs/screenshots/` + root `qa-*.png` (~tens of MB) — repo bloat; `download/`, `upload/` folders inside the repo are session artifacts committed by accident (`.env` inside is a harmless local SQLite path, still worth removing).
- **Duplicate code (P3):** screen-level empty-state blocks repeat a common pattern — candidate for one shared component; not fixed now (no-redesign rule).
- **Technical debt:** `lib/store.tsx` 1802 lines; hash-route router (no deep-linkable server routes for product pages); no automated CI (probe suites are manual-run harnesses); no ESLint/CI lint gate.

## 12. What "ready" requires (ranked)

1. Deploy HEAD to production (owner action: provide Vercel token or connect Git integration) — until then the academy ledger is invisible to users.
2. Mint Cloudflare Realtime TURN credentials and write the `feature_flags.turn` row (API path attempted; needs Realtime scope on the CF token — see IBAL_FINAL_AUDIT.md).
3. First real course created by the first real teacher.
4. Owner-provisioned teacher account (SQL) — documented in launch checklist.
