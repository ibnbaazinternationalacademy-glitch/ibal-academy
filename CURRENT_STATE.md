# CURRENT_STATE.md — IBAL full survey

**Written:** 24 December 2026 (UTC), superseded in sections below by the 26 and 27 December session ledgers · **Survey method:** code read + live Supabase, live Vercel chunk forensics, local production build, real ICE relay allocation, two-participant classroom probes.

---

# THE 28 DECEMBER SESSION LEDGER — owner access verified, the Facebook-Live posture, the audience experience, and the 500-hand rehearsal

**Branch state:** `transformation/v2`, fast-forwarded to `c815c3a` (the 27 December production tree), then this session's work on top. **Production at session start:** `85b4e3a` serving (unchanged until this session's gate passed).

## A. The owner's account, verified in production Supabase (nothing changed, everything proven)

- **The account exists and is healthy:** `ibnbaazinternationalacademy@gmail.com` = auth uid `1f31a3b2-88e3-416f-9276-e32976e920bd`, email confirmed 2026-12-24, **last real sign-in 2026-12-26 18:04 UTC**, not banned, not anonymous, provider `email` (email+password — the only provider the project allows).
- **Owner privileges intact:** `profiles` row holds `role=admin, status=active, verified=true`.
- **Global access:** network restrictions are `0.0.0.0/0` and `::/0` (no country/IP wall anywhere); `/auth/v1/settings` shows `external.email=true`, `disable_signup=false`, `mailer_autoconfirm=true`; the wrong-password probe returns the standard `invalid_credentials` with **no user enumeration** (same answer for existing and non-existent accounts). Desktop/Android/iPhone are the same Supabase auth endpoint — no device wall exists.
- **Session persistence / logout / recovery:** sessions are Supabase JWT (the app's own auth flow, unchanged this session); recovery rides Supabase's built-in `/auth/v1/recover` — **the honest limitation stands: default Supabase SMTP allows 2 emails/hour**; a branded SMTP is the known improvement (runbook).
- 8 real users; demo and probe accounts remain swept (0012 verified live again).

## B. Facebook-Live floating comments (the overlay law)

`FloatingComments.tsx` rebuilt: profile pictures (the speaker's own vault photograph, resolved per speaker and carried on the bus), display names, **role treatment — host in gold with HOST tag, seated co-host in violet with CO-HOST, ordinary hands in plain glass, the sender's own words marked YOU**, the speaker's flag when they said their country, a timestamp per word, smooth GPU-only rise/thin (framer-motion; `prefers-reduced-motion` gets presence without travel), configurable dwell (**BRIEF/STANDARD/PATIENT**), an on/off switch per viewer (persisted `ibal.live.prefs.v1`, proven across reload in e2e), and the host may **lift one word off the stage** (bus `chat-delete` — real moderation, room-wide). A separate full chat panel (the rail and the sheet) remains the place to read the whole conversation, now with the same controls in its header. The sender's own words float on their own screen too (kept for this sitting only, never from history). The overlay never covers the control bars on any viewport.

## C. The live audience experience (real, and labelled-simulated)

- **Prominent real count:** `LiveAudienceBar` under the title — the bus's own count (every hand a counted presence), an animated pulse on change, honest join deltas.
- **Countries, the honest way:** `profiles.country` (migration **0015**, ISO alpha-2, `CHECK`-walled, nullable, self-declared ONLY — never IP inference) → Settings › Account › **WHERE YOU GATHER FROM** picker (192 countries, UNSAID honoured) → carried on presence (`cc`) and on each chat word → aggregated with `lib/countries.ts` (`aggregateCountries` refuses everything but real codes; silent hands are never guessed for) → the people panel's **WHERE THE ROOM GATHERS FROM** bars, flag chips in the audience bar, flags beside names.
- **The 500-hand rehearsal** (`lib/liveSim.ts`, `SIM_ALLOWED = 100/250/500`): host-only switches in HostTools (SIM 100/250/500, END SIMULATION), an amber SIM banner across the room, the simulated count in its own amber chip **beside** (never summed with) the real count, a labelled SIMULATED section in the people panel with the crowd's geography and a capped 8-face sample, simulated words and reactions riding the same layers with `sim:true` marks. The engine is component state on the host's screen only — it never touches the bus, a row, a count, attendance, analytics or the kept record. Proven in `tests/e2e/audience.spec.ts` (banner, separation, geography, dispersal) and `tests/unit/sim-audience.test.ts` (15 laws).

## D. Capacity honesty (500 viewers)

`docs/SCALE.md` — the verdict in one line: **the mesh cannot carry 500 viewers** (1.25 Gbps publisher uplink at 720p; honest ceiling ~10–25 hands). The UI/presence/audience layer is built and proven at 500 via the labelled simulation; the transport needs the SFU path — Cloudflare Calls is the prepared seam (`PublisherHandle`/`SubscriberHandle` in `lib/broadcast.ts` swap the transport; authority, moderation, presence and chat already ride the bus, not the media path). The owner's 15-minute enablement is `RELEASE_RUNBOOK.md §SCALE`. **No 500-viewer production claim is made until the SFU lands and is load-tested.** HostTools carries a live MESH CAPACITY meter (real count / ~20).

## The release gate at this HEAD (zero tolerance)

- `npx tsc --noEmit` — clean. `npm run lint` — 0/0. `npx vitest run` — **43/43** (envelope 7 · numerals 4 · links 4 · turn mint 4 · **countries 9** · **sim 15**).
- `npm run test:e2e` — **13/13** (knowledge layer ×2, live room ×2, reels ×3, relay door ×2, **audience ×4**).
- **DEPLOYED 28 DEC 2026** — `00ff86e` live on https://ibal-academy.vercel.app (build marker verified in the served HTML; chunk forensics MATCH / DIFFER 0; migration **0015 applied to production** through `scripts/prod_migrate_0015.py` — identity preflight, one atomic batch, 5/5 checkpoints: column nullable, CHECK wall `^[A-Z]{2}$`, zero existing rows touched, 17 columns, 8 profiles intact). **Production smoke 18/18** (`scripts/prod_smoke_28dec.mjs`): routes 8/8 (design fail-closed 404), the relay door mints 6 live urls, the served bundle carries the whole new room (dwell law, WATCHING bar, SIMULATED banner, WHERE YOU GATHER FROM, MESH CAPACITY meter), and the guest journey holds zero console errors on desktop and mobile. The owner's login flow verified live against the production auth endpoint one final time (standard refusal, no enumeration, email provider on).
- One rehearsal catch, fixed before it shipped: the gate first ran with cloud env accidentally baked into the local build — the tests' same-device premise broke and the room fell to the landing page; the env was removed (cloud credentials live ONLY in Vercel's encrypted env), the build re-run, and the gate went green honestly.

---

# THE 27 DECEMBER SESSION LEDGER — `transformation/v2` @ `85b4e3a` — **DEPLOYED TO PRODUCTION**

**Branch state:** `transformation/v2`, linear, pushed to origin, **serving https://ibal-academy.vercel.app** (build-commit marker `85b4e3a574c2307800cf2351960904f3d88e751d` — verified in the served HTML; chunk forensics MATCH 10 / DIFFER 0). The launch blocker — production migrations `0010`–`0014` — is **CLOSED**: applied atomically on 27 Dec with the verified backup of 106 rows / 13 accounts taken first, every checkpoint green, all five migration tolerances deleted and every probe re-run clean.

## A. Completed and verified this session (evidence inline)

1. **THE GATE CAN NEVER TEST YESTERDAY'S BUILD** (`ae3aee9`) — the rehearsal's first finding: the e2e gate failed 7/7 against a fresh HEAD build because an orphaned next-server still held :3100; fuser absent, lsof blind, the kill script silently assumed the port free, and playwright's `reuseExistingServer:true` happily tested the orphan serving deleted chunks. The kill script now walks `/proc` itself (listening inode → holding PIDs, ports as %04X), kills, and PROVES the port free by connecting — exit 1 if anything still answers; playwright refuses to reuse (`false`). Gate re-run: 7/7.
2. **THE RELAY DOOR ANSWERS** (`6efdc8a`) — the launch-blocking rehearsal find: migration 0010 §6 deletes the world-readable TURN row exactly as designed, but the `/api/turn` route that same migration names was never built and the client still read the deleted row — post-migration every live room would silently fall to STUN-only, killing carrier-NAT phones (the platform's own audience). The door is real now: `lib/turn.ts` (coturn REST mint law: username = unix expiry, credential = base64(HMAC-SHA1(secret, username))), `app/api/turn/route.ts` (env-gated TURN_URLS/TURN_SECRET/TURN_TTL, per-IP budget 12/10min, TTL clamped 300..86400; unconfigured answers 200 + the honest `stun-only` body — a 503 was proven to poison Chromium's loader and hang every networkidle wait), `lib/broadcast.ts` asks the door first with the legacy row as dev fallback. Regression law: 4 unit vectors + 2 e2e. Production mints live: 6 Cloudflare URLs, 6h TTL.
3. **THE MIGRATIONS LANDED, ATOMICALLY** (`16e965b`, `33d23d4`, `62598d2`, `545616b`) — `prod_backup.py` (full row export, per-table count verification, mode 600 outside the tree) then `prod_migrate.py` (identity preflight, one whole FILE per transactional batch — a division-by-zero rehearsal probe proved the management API rolls back multi-statement batches completely — checkpoint SQL after every file). Three live-run catches, all caught by the tooling itself: production never carried the `unique(room)` constraint the runbook assumed (an earlier direct hotfix had created the one-live-per-room partial index under a different name — 0014 now owns the reconciliation, twin retired); the original 0014 do-block hit a `name[] = text[]` type wall (rolled back cleanly, fixed with a cast); the runner's own "must-be-empty" check misread emptiness as failure (expressed as a count). Post-apply anon-key posture: `platform_counts` answers real numbers, `live_room_info` answers null for unknown rooms, `reels.comment_count` selects 200, anon `consume_invite` refused 401. The demo sweep took 13 accounts to 8 real hands.
4. **THE BUILD NAMES ITSELF** (`d4458e0`) — the P0-2 freshness guard was paper: the `ibal:build-commit` marker the runbook promises was never emitted by any code, and the verifier crashed on `htmls.get()` — it had never once completed a run. Now `app/layout.tsx` emits the marker from `VERCEL_GIT_COMMIT_SHA` (CLI deploys carry local HEAD; local builds say `local-build` honestly) and the verifier walks both routes, names the build's own commit, separates env-baked chunk differences from true drift, and greps twelve era markers.
5. **THE ZERO-TOLERANCE EVENING** (`86f4ae9`) — the migration tolerances deleted from both classroom probes and every probe re-run against the MIGRATED cloud: academy probe rewritten into the 0010/0011 dialect (self-attestation, arbitrary peer bells, direct registration asserted DENIED — the new law working — with `complete_lesson`/`notify_peer`/`register_for_session` carrying the real writes): **49 checks ALL PASS** (serial minted IBAL-2026-92BDFF23, second claim refused). Stream probe **18/18 clean** — which caught one real client bug: the ledger heartbeat cleared only after `endRoomOnLedger` resolved, so an in-flight beat could land after the tombstone and 4xx the console; the clock now stops first and `end()` awaits the in-flight beat (server-processed-before-the-end ordering). Moderation probe **31/31 clean**. Settings probe **5/5`. ESLint now ignores `.next-prod/**`/`test-results/**` (the cloud-configured build home was tripping the gate with compiled-output noise).
6. **PRODUCTION DEPLOYED** (`85b4e3a` live) — env verified first (SUPABASE URL/ANON match the deployed bundle by boolean compare; TURN_URLS/TURN_SECRET/TURN_TTL set encrypted, production+preview), `.vercelignore` keeps build homes and the 28MB of docs out of the upload (found by the size-limited deploy), deploy READY, marker = deployed tree, `/api/turn` minting on the domain, `/seminar` + root 200, **17/17 route smoke with zero console errors** (guest journey, mobile viewport), `/design` fail-closed 404, `/api/translate` honest-unconfigured. QA probe accounts and every row they owned swept — `platform_counts` again tells the truth (8 hands / 6 learners / 1 teacher / 0 courses).

## B. Awaiting real-network verification (the relay's final proof)

- **A TURN allocation from a network that passes UDP/TCP to the relay.** This sandbox cannot prove it — its DNS is filtered (unknown domains sink to 192.0.2.1), UDP egress is blocked, and TLS-443 non-HTTP streams drop after the challenge (two independent STUN implementations + a hand-rolled RFC 5389 client all went silent — an environment verdict, not a credential verdict; the raw REST ledger flow proves the platform side works). The one command, from any UDP-capable box: `TURN_API=https://ibal-academy.vercel.app/api/turn python3 scripts/turn_allocate_probe.py` — PASS means the relay is proven end to end. If it REFUSES, the owner creates a Cloudflare Calls TURN token (dashboard → Calls → TURN) and swaps `TURN_SECRET` in Vercel — a two-minute env change, no code, no deploy risk: the door honestly answers `stun-only` and rooms keep STUN until then.

## C. Awaiting real hardware testing

- A real phone joining the live room over mobile data (MTN/Glo/Airtel symmetric NAT) through the TURN relay — now doubly the relay's proof (see B).
- Noor's auto-speak on a device with actual system voices (headless Chromium has none); the READ ALOUD door is long-proven, the auto-speak path is code-verified.

## D. Owner actions remaining

1. **Rotate the broadcaster password** (Supabase → Authentication → Users) — the password committed in early history stays compromised until rotated. Still open, still mandatory.
2. **The relay's final proof** (see B) — one command from any UDP-capable machine, or one real phone.
3. `layla.journey@ibaltest.dev` and `lokojamove.official@gmail.com` sit in the production user list — synthetic-looking test accounts outside 0012's explicit list; the owner decides (all real accounts, the broadcaster's 28 real evenings, and real students were untouched).
4. R2 on the Cloudflare account is **not enabled** ("Please enable R2 through the Cloudflare Dashboard") — the app runs on Supabase Storage and needs nothing; listed only because keys were handed over.
5. Optional, unchanged: SMTP for branded recovery email, custom domain + SSL, uptime monitoring, first real teacher-authored quiz content, seminar schedule as data (P2), CI runner (the gates are re-runnable harnesses), repo bloat / `lib/store.tsx` size / mobile FAB overlap (P3).

## The release gate at this HEAD (all run 27 Dec, ZERO tolerance, against the migrated cloud)

- `npx tsc --noEmit` — clean. `npm run lint` — 0/0. `npx vitest run` — **19/19** (envelope 7 · numerals 4 · links 4 · turn mint 4).
- `npm run test:e2e` — **9/9** (knowledge layer ×2, live room ×2, reels ×3, relay door ×2).
- `scripts/e2e_academy_probe.mjs` — **ALL PASS (49 checks)** against the live cloud: RLS denials, ordinals, bytes + signed doors, roster, RPC-attested completions 50→100%, certificate mint + refusal, platform-written bells, RPC registration + chat + attendance, circles, reels trigger, live lifecycle, residue swept.
- `scripts/classroom_stream_probe.py` — **18/18**; `scripts/classroom_moderation_probe.py` — **31/31**; `scripts/settings_prefs_probe.py` — **5/5** — console-clean with ZERO tolerated endpoints.
- Production smoke — **17/17 routes, zero console errors**; build marker verified; `verify_prod_matches_head.mjs` MATCH 10 / DIFFER 0.

---

# THE 26 DECEMBER SESSION LEDGER — `transformation/v2` @ `220e92a`

**Branch state:** `transformation/v2`, linear from `main` @ `613ff08`, this HEAD `220e92a` (content HEAD `4096360`; `220e92a` is mode-only); working tree clean; **not pushed, not deployed** (owner's explicit instruction).

## A. Completed and verified this session (evidence inline)

1. **THE INVITATION IS A ROW** (`fe4c6fc`) — the invite screen's invented code and dead `ibal.app` link are gone: the hand's own stable code, the platform's real door, a row minted only when a letter is really sent, the trail counted from the platform's own rows, acceptance written by `consume_invite` (0013) the moment the account exists, share cards earned only by real certificates/streaks, the community's size told by `platform_counts` or honestly unsaid.
2. **BATCH F — LIVE HONESTY** (`a7fa509`) — the classroom's last decorative layer retired: the ConnectionDot's random quality meter replaced by real ping-pong round trips (grey before measurement, green after — watched live); mute carries the author's real bus id and the muted hand's composer becomes the RESTED banner (send refused on their own device); the stage rides the room's signed state (the seat appeared on the viewer's own people panel cross-device); MARK ANSWERED writes the host's own words; the teacher's table holds only what the evening really kept; the scripted ambient reactions deleted; `+N QUIET LISTENERS` arithmetic gone; **`0014` fixes the second-evening 409** (a hall that met twice could never open its platform row — found live today, client recovery shipped, schema law written). **Probes: `classroom_stream_probe` 18/18 · `classroom_moderation_probe` 31/31 (new, two real participants).**
3. **THE SETTINGS STOP PRETENDING** (`942b3ff`) — the four theater toggles now perform real operations: prayer quiet computes the five hours from the sun (the Tools city, itself persisted); rest hours quiet the bell 21:00→fajr; Noor's voice speaks her completed answers (one shared door with READ ALOUD); Arabic numerals render both hands on every full-date surface. **Probe: 5/5 (flip → reload → persisted).**
4. **Security, this session's code:** `consume_invite` reviewed (security definer, open-rows only, no self-accept, code space 31⁶ — enumeration infeasible); `openLiveSession` recovery stays inside the host's own rows; **the owner's real password was committed as a probe default in earlier commits — stripped to env-only with fail-fast guards, rotation ordered in the runbook**; the anon key is public-by-design and never paired with a service key anywhere in the tree.

## B. Completed but awaiting the production migration (the launch blocker)

**Confirmed live with the public anon key:** the production cloud (`tzzwxykmmqprdqqwzlub`) holds **only `0001`–`0009`** — `platform_counts` 404, `reels.comment_count` absent, `live_room_open`/`live_room_info` 404. Until `0010`–`0014` are applied (the exact 15-minute owner procedure, with per-file verification SQL, is `RELEASE_RUNBOOK.md` §2): the reels feed answers empty (client degrades honestly), the invite screen's live counts say "—", the live rooms run on their same-device/local-bus posture without the signed ledger, and both classroom probes carry a documented five-endpoint console tolerance that MUST be removed and re-run after the migration. **This branch's build must not deploy before the migrations land.**

## C. Awaiting real hardware testing

- A real phone joining the live room over mobile data (MTN/Glo/Airtel symmetric NAT) through the TURN relay — the server side is proven (real relay candidates, UDP + TCP); the human dress rehearsal remains.
- Noor's auto-speak on a device with actual system voices (headless Chromium has none); the READ ALOUD door is long-proven, the new auto-speak path is code-verified.

## D. Awaiting external credentials or services

- Vercel token (or Git integration) to deploy this branch after the migrations.
- Supabase owner access to apply `0010`–`0014` and rotate the broadcaster password (history exposure).
- TURN rotation from owner-owned cron (`scripts/turn_refresh.py` daily).
- SMTP provider for branded auth email; custom domain + SSL; uptime monitoring — unchanged from the 25 Dec audit.

## E. Still incomplete

- First real teacher-authored quiz content (schema + attempts proven; a content task, not code).
- Seminar schedule remains a code constant (P2, unchanged).
- No CI runner (the gates are re-runnable harnesses; `npm test` now covers unit + build + e2e).
- Repo bloat (~170 committed PNGs) and `lib/store.tsx` size — P3 debt, unchanged.
- Mobile floating-chrome overlap on a few card corners (quran/library/tools lists) — standard FAB pattern, cosmetic, noted by the 58-check route audit; no dead controls.

## The release gate at this HEAD (all run 26 Dec)

- `npx tsc --noEmit` — clean. `npm run lint` — 0/0. `npx vitest run` — **15/15** (envelope 7 · link law 4 · numerals law 4).
- `npm run test:e2e` — **7/7** (knowledge layer, live room ×2, reels ×3) against the env-less production build.
- `scripts/e2e_academy_probe.mjs` — **ALL PASS (46 checks)** against the live cloud: RLS denials, ordinals, bytes + signed doors, roster, 50→100, the certificate serial mint + refusal, bells, shelf, circles, reels count trigger, the live session lifecycle, residue swept.
- `scripts/classroom_stream_probe.py` — **18/18**; `scripts/classroom_moderation_probe.py` — **31/31**; settings probe **5/5** (local, cloud-configured build).
- Route audit — 29 routes × 2 viewports: zero overflow, zero stuck states, zero page errors; console noise = this session's own probe pressure (Supabase 429s) plus the documented missing-migration endpoints.

---

## The prior survey (24 December, `main` @ `881d255` — still true where not superseded above)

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
