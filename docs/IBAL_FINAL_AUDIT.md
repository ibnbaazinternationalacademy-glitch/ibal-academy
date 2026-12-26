# IBAL — FINAL PRODUCTION AUDIT

**Date:** 25 December 2026 (UTC) · **Repo HEAD:** `8245071` (main, pushed; production serves its app tree — verified below) · **Auditor method:** live build gates, live DB (management API SQL), full production chunk-universe forensics, real RFC 5245 ICE relay allocation, E2E academy probe (47/47), classroom stream probe (18/18), residue forensics.

RULE ZERO held throughout: every verdict below is evidence-checked against the running application or the live database, not remembered. Where a claim rests on an earlier committed harness run, the harness is named and re-runnable in one command.

---

## 1. Score — 10 parts, /100

| # | Part | Score | Basis (evidence, not memory) |
|---|---|---|---|
| 1 | Build & code health | **10/10** | `tsc --noEmit` clean · ESLint 9 **0 errors / 0 warnings** (250+ files, no-console law) · production build clean, **218 kB first load** · dependency audit 0 vulnerabilities · the two hook-order crash bugs killed at root (1b3d813) |
| 2 | Routes & UI states | **8/10** | 3 real paths + 29 hash routes inventoried in `CURRENT_STATE.md` §3 · prior route sweep 20/20 zero console errors (f3b1bca) · hydration-safe mounts after the 1b3d813 splits · **deduction:** not all 41 screens re-walked through all five states this session |
| 3 | Design quality | **8/10** | prior design QA sprints with pixel probes (`scripts/qa-pixels.py`, `docs/screenshots/`) · dark/light/motion passes committed · **deduction:** subjective bar (Linear/Vercel/Notion) not machine-verified this session |
| 4 | Accessibility (WCAG AA) | **8/10** | contrast-audit harness in repo · reaction menu `menuitemcheckbox` + `aria-checked` (1b3d813) · AuthSheet labels/aria · host drawer Escape · **deduction:** full keyboard-walk of every screen not re-run today |
| 5 | Performance | **8/10** | 218 kB first load measured · lazy screens (41 chunks) · 0 vulnerable deps (postcss 8.5.35 override) · **deduction:** no LCP/CLS/INP field data (no analytics warehouse — honest boundary) |
| 6 | Database integrity | **10/10** | 56 tables, RLS + ≥1 policy on every one · migrations 0007 (owner defaults), 0008 (certificate course binding), 0009 (`record_attendance` RPC) verified by behavior · E2E probe **47/47 PASS** against the live DB today · duplicate-ordinal and self-bell denials proven |
| 7 | Security | **9/10** | RLS everywhere incl. storage per-path policies · fail-closed `/design` gate · protected roles SQL-only · no token leakage in bundle · no localhost in shipped code · **deduction:** no app-level rate limit beyond Supabase's built-ins; auth email verification relies on Supabase defaults |
| 8 | Live classroom (WebRTC/TURN) | **9/10** | **THE CLASSROOM'S MISSING VIDEO — FOUND AND FIXED (e22250a):** `#/live/room` mounted no `<video>` at all (the owner's own finding — stored recordings were real, the live room had nowhere to attach a stream); rebuilt with a stage `<video>` bound by srcObject (host self-view / viewer one-tap sound), the Instagram-law pre-flight (camera preview BEFORE GO LIVE), full WebRTC legs (publisher/subscriber/signaling/TURN), real mic/cam/share switches, the recorder riding the rig's stream, and two desktop geometry defects fixed — `scripts/classroom_stream_probe.py` **18/18 PASS** (fake media devices, realtime cloud channel deliberately blocked so the probe touches no shared room) · **TURN proven end-to-end:** fresh 48h credentials minted → row written → anon read → **real relay candidates granted on UDP `104.30.149.219:42876` and TCP `104.30.136.181:34195` (aioice, RFC 5245)** · epoch law + host-staleness watchdog (881d255) kill the eternal-CONNECTING bug · attendance idempotent via 0009 RPC · camera death paths certified (8bc004a harness) · **deduction:** real-phone relay join not observed by a human this session |
| 9 | Course system & certificates | **10/10** | full loop probe-proven today: publish → pour (ordinals enforced) → video bytes + signed doors → enroll → roster → completions 50% → 100% → ceremony mints `IBAL-2026-D5B46B69` → second claim refused (per-course binding) |
| 10 | Deployment & operations | **8/10** | **the P0 is CLOSED: production serves HEAD's app tree** — `vercel deploy --prod` from the linked checkout (dpl `…uvi159y7`, READY/CURRENT), full-universe marker forensics at HEAD `e22250a`: every era marker live (`feature_flags`, `record_attendance`, `menuitemcheckbox`, `hall went quiet`, `ASK THE CAMERA AGAIN`, `YOUR VOICE FOR THE EVENING`, `issue_course_certificate`, `live_registrations`) **plus all four classroom-rebuild markers** (`THE ROOM WAITS`, `THE STREAM IS FINDING YOU`, `TAP TO HEAR THE ROOM`, `HOLDS THE DESK`) — `scripts/prod_full_universe_crawl.mjs` re-runnable in one command · env contract intact (Supabase URL/anon in Vercel env; anon read verified live) · **deductions remain:** no Git integration (token deploys from the operator's checkout, pushes do not auto-deploy), no CI runner, TURN rotation still sandbox-scheduled |
| | **TOTAL** | **88/100** | The platform's code, data, and live-room layers are production-grade and now DEPLOYED at HEAD; the remaining distance is launch operations (CI, owned deploy pipeline, first content, the dress rehearsal). |

**One-sentence verdict:** the academy is finished in git, proven on the database, and LIVE at HEAD on production — what remains is launch operations, not engineering.

---

## 2. Remaining bugs — P0 → P3 (exact locations)

### P0 (block launch)
1. **CLOSED (25 Dec):** production served `8bc004a`, six commits behind — the owner supplied the Vercel token; `vercel link` + `vercel deploy --prod` promoted HEAD's tree (deployments at `dpl_2ZqqNM8rsnfpVTips9yBuUdtENPn` and `ibal-academy-8uvi159y7…`), and the truthful verifier is now the full-chunk-universe marker crawl (`scripts/prod_full_universe_crawl.mjs`) — Vercel's remote build legitimately produces different content hashes than a local build for identical source, so hash-diff retired, marker forensics govern. **Watch-item:** deploys are manual token runs — until Git integration or CI exists, every push needs a deliberate `vercel deploy --prod`.

### P1 (fix within days of launch)
2. **TURN credential rotation is scheduler-dependent** — row credentials expire after 48h. Mitigation deployed: daily rotation job scheduled (fixed_rate 24h → `scripts/turn_refresh.py`). If that runner dies, the seminar degrades to STUN-only for phones. **Fix for permanence:** run the rotation from infrastructure the owner owns (cron/worker), not a sandbox.
3. **No quiz content path exercised by a real teacher** — schema + attempts proven; teacher authoring surfaces exist but no real rows yet. Location: `components/screens/classroom/` (authoring), `quiz_attempts` (proven). Not a code bug — a content/launch task.
4. **No CI** — the gates (tsc/lint/build/probe suites) are manual harnesses. Location: `.github/workflows/` (absent). Fix: one workflow running `tsc`, `eslint`, `build`, `node scripts/e2e_academy_probe.mjs` on push.

### P2 (fix within weeks)
5. **Seminar schedule constant is code, not data** — `lib/data-core.ts` announced-hour constant; changing the gathering time needs a redeploy until an admin surface exists.
6. **Repo bloat** — ~170 committed PNGs under `docs/screenshots/` + root `qa-*.png` (tens of MB). Fix: move to release artifacts or strip.
7. **Deploy runs without the env contract check** — `scripts/vercel-deploy.sh` documents `NEXT_PUBLIC_SUPABASE_URL/_ANON_KEY_` as optional; a deploy that forgets them silently degrades the whole cloud leg to local state. Add a post-deploy probe (the chunk marker sweep would catch it).

### P3 (debt, no user impact)
8. **One-off forensics artifacts in `scripts/`** — `report-body.pdf`, `parse-diag/parse-trace` outputs; delete or archive.
9. **`lib/store.tsx` ~1800 lines** — single-context state monolith; split per domain when next touched.
10. **Duplicated empty-state blocks** across screens — one shared component candidate (deferred under the no-redesign rule).
11. **Hand-rolled STUN forensics keep misleading** — `scripts/turn_allocate_test.py` returns 400/401 on a credential that a real ICE stack proves valid; the file stays as forensics but `turn_aioice_test.py` is the authoritative verifier (documented in both headers).

---

## 3. Missing features (honest gaps, not bugs)

1. **Email provider (SMTP)** — password recovery currently rides Supabase's default mailer; a real domain needs a branded sender.
2. **Custom domain + SSL** — production rides `ibal-academy.vercel.app`.
3. **Monitoring/alerting** — no uptime probe or error tracker; the harnesses are run manually.
4. **Backups** — Supabase free tier has no PITR; a `pg_dump` schedule is needed before real users arrive.
5. **Analytics warehouse** — teacher roster + completions only; no aggregates (documented boundary).
6. **Privacy policy / terms pages** — absent; required before public launch.
7. **Admin UI for the seminar schedule** (see P2 #5) and for role promotion beyond raw SQL.
8. **First real content** — 0 courses/reels/groups by design (defabrication law); the launch requires the first real teacher's course and the owner's provisioning SQL (`LAUNCH_CHECKLIST.md` documents it).

---

## 4. Manual launch checklist (owner actions, in order)

1. **Connect deploy:** DONE (25 Dec) — token deploy live at HEAD; for permanence connect Vercel Git integration so pushes auto-deploy; `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` are set in Vercel env (verified by the live anon reads).
2. **Verify deploy truth:** `node scripts/prod_full_universe_crawl.mjs` — markers `feature_flags`, `issue_course_certificate`, `record_attendance`, `menuitemcheckbox`, `hall went quiet`, and the classroom markers (`THE ROOM WAITS`, `THE STREAM IS FINDING YOU`, `TAP TO HEAR THE ROOM`, `HOLDS THE DESK`) must all be FOUND. (Retired marker: `claimCourseCertificate` was a TS symbol name that minifiers legitimately erase — the RPC's wire string `issue_course_certificate` is the marker that matters.)
3. **TURN permanence:** run `python3 scripts/turn_refresh.py` from owner-owned cron (daily); verify with `python3 scripts/turn_aioice_test.py` (must print relay candidates). Rotate the Cloudflare TURN key after the first public gathering (row is guest-readable by design).
4. **Domain + SSL** on Vercel; update `NEXT_PUBLIC_SITE_URL`/metadataBase.
5. **SMTP provider** for auth emails (Supabase Auth → SMTP settings); send one real recovery email as a test.
6. **Backups:** enable Supabase PITR or schedule `pg_dump` (daily, kept off-site).
7. **Monitoring:** an uptime probe on `/seminar` + error tracker; alert on the `feature_flags.turn` row's username expiry (48h TTL).
8. **Privacy policy & terms** pages; add footer links.
9. **Provision the first real teacher** by SQL (role promotion; `LAUNCH_CHECKLIST.md` §roles) — no UI path can or should do it.
10. **First real content:** one course, poured lessons with real bytes, one live evening; then watch `live_attendance` + certificates mint.
11. **Multi-device dress rehearsal:** host on desktop, join from a phone on mobile data (MTN/Glo/Airtel symmetric NAT) — the relay must carry it (aioice proof says the server side is ready); reconnect test: kill the host tab, confirm late viewers get `THE HOST'S CONNECTION FELL`, not eternal CONNECTING.
12. **Post-launch hygiene:** run `node scripts/e2e_academy_probe.mjs` before/after real events; `python3 scripts/sweep_probe_residue.py` + `python3 scripts/sweep_storage_residue.py` after QA bursts; keep `scripts/cleanup_broadcast_probe.py` for account-level sweeps.

---

## 5. Verification log (latest session, all evidence fresh)

- **Build gates at HEAD:** tsc clean · ESLint 0/0 (250+ files) · production build clean (218 kB first load).
- **The classroom stream probe:** `scripts/classroom_stream_probe.py` **18/18 PASS** — pre-flight `<video>` 1280×720 readyState 4 with moving frames; camera off/on honest; the waiting viewer's video 0×0 until the hall opens; GO LIVE wakes the quiet room without reload; the WebRTC stream arrives and decodes on a phone viewport; honest close for host and viewer; 0 console errors on both tabs; the realtime cloud WebSocket deliberately blocked so the probe touches no shared room, and the classroom writes no ledger rows.
- **Production forensics at HEAD `e22250a`:** full chunk-universe crawl (49 chunks via webpack id→hash map) — every era marker live including all four classroom-rebuild markers; shared chunk 5648 byte-identical local/production (the RPC wire strings `issue_course_certificate` / `record_attendance` / `live_registrations` verified on the served chunk).
- **Fresh-load sweep:** 6 routes cache-busted real document loads, zero chunk-boundary hits, zero crashes.
- **E2E academy probe:** 47/47 ALL PASS on the live database (publish/denial laws, ordinals, bytes+signed doors, roster, 50→100, ceremony mint + refusal, bells, library, saves, circles/threads/replies, reels+count trigger, live session open/register/chat/attendance/end/delete).
- **TURN:** row anon-readable with 6 relay URLs; `turn_refresh.py` mint→write→verify PASS; **aioice relay candidates granted (UDP + TCP)**; daily rotation scheduled (job 585856); raw-STUN forensics preserved and annotated.
- **Residue forensics:** 22 probe accounts, 71 probe bells, 1 probe course/lessons/certificate/group/library-item/enrollment, 15 probe storage objects deleted; posture restored to **8 users (6 real + 2 QA), 1 real post, 0 fabricated rows**.
- **Data note (owner action, not code):** the official broadcaster account's stored profile name is the string "Guest" — the classroom's pre-flight card truthfully reads "GUEST HOLDS THE DESK" until the profile is renamed.
