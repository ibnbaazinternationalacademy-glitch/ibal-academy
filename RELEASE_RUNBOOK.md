# RELEASE RUNBOOK — transformation/v2

**Branch:** `transformation/v2` (from `main` @ `613ff08`) — **pushed and deployed**: production `https://ibal-academy.vercel.app` serves `85b4e3a574c2307800cf2351960904f3d88e751d` (the served `ibal:build-commit` marker names it; verify any time with `node scripts/verify_prod_matches_head.mjs`). The Supabase migrations `0010`–`0014` were applied 27 December 2026 through `scripts/prod_migrate.py` (atomic per file, checkpoints green, backup first). §2 stays in this runbook as the reproducible procedure and the record of what landed.

**Law:** nothing touches production until the branch passes the release gate below on a local production build. The gate is `npm test` — unit (the envelope law, the numerals, the links, the TURN mint) + build + e2e (the hall, the wall, the Book, the relay door). Zero warnings on `npm run lint`, zero errors on `npx tsc --noEmit`.

---

## 0. What this branch changes (read once, in order)

| Commit | What it is |
|---|---|
| `P0-1 CLOSED` | The live room's authority: `live_rooms` ledger, ECDSA-signed envelopes, tri-state room verdict, host-only offers, self-heal, ARCH-1 announce ownership. Migrations `0010`/`0011`/`0012` land with it. |
| `REELS V2` | The wall plays real bytes (signed URLs), replies live in `reel_comments`, views are real seconds (`reel_views`), the capture composer ships. |
| `THE VERIFIED KNOWLEDGE LAYER` | Ḥifẓ plan = the account's own rows; `knowledge_sources`; live notes persist (`live_notes`); read bells stay read; saves claim only shelves the platform holds. |
| `THE GATE CAN NEVER TEST YESTERDAY'S BUILD` | e2e harness integrity: `kill-stale-server.mjs` walks `/proc`, kills the orphan, and PROVES the port free; playwright refuses to reuse any pre-existing server. |
| `THE RELAY DOOR ANSWERS` | `/api/turn` is real (the route migration 0010's design names): server-minted short-lived TURN credentials (coturn REST scheme), per-IP budget, honest `stun-only` answer when unconfigured; the client asks the door first. |

## 1. The release gate (this machine, before anything ships)

```bash
npm ci
npx tsc --noEmit      # must print nothing
npm run lint          # 0 errors, 0 warnings
npm test              # 19/19 unit + build + 9/9 e2e
```

The e2e leg builds the production artifact itself and proves the gate's server port is free before playwright starts (`scripts/kill-stale-server.mjs` — exits non-zero if anything still answers on :3100) — the gate can never test yesterday's build.

## 2. Migrations — **APPLIED 27 DEC 2026** (this section is the reproducible record)

**Status:** `0010`–`0014` are LIVE on `tzzwxykmmqprdqqwzlub`. Applied through `scripts/prod_migrate.py` with the verified backup taken first (`scripts/prod_backup.py`: 56 tables / 106 rows / 13 accounts, counts double-checked, mode 600). Post-apply verification: every RPC answers, `platform_counts` speaks real numbers (8 hands after the demo sweep), `live_room_info` answers null for unknown rooms, `reels.comment_count` selects 200, anon `consume_invite` refused 401. The five migration tolerances were deleted from the classroom probes and every probe re-ran clean (academy 49, stream 18/18, moderation 31/31, settings 5/5).

**Historical evidence (26 Dec, pre-apply):** the production cloud had only `0001`–`0009`: `POST /rest/v1/rpc/platform_counts` → 404, `reels?select=comment_count` → 400 column absent, `rpc/live_room_info` / `live_rooms` → 404, `consume_invite` → 404.

```
0010_live_authority.sql     (the ledger: live_rooms, authority RPCs, chat/QA guards, TURN row retired)
0011_integrity_product.sql  (attested completions, bound certificates, graded quizzes, derived
                             notifications, reels v2, reel_comments/views, content_reports,
                             knowledge_sources, live_notes, platform_counts, verify_certificate)
0012_demo_purge.sql         (the demo seed is made honest — scoped deletions, review before running)
0013_invite_consume.sql     (consume_invite: the accepting hand writes the invitation's acceptance)
0014_room_evenings.sql      (live_sessions: one LIVE evening per room — ended evenings keep their
                             rows; fixes the second-evening 409; also reconciles the legacy
                             live_sessions_room_live_key hotfix index into the one law)
0015_profiles_country.sql   (profiles.country — ISO alpha-2, self-declared by the row owner only,
                             CHECK-walled, nullable: the audience geography's honest source.
                             APPLIED 28 DEC 2026 — additive, no data touched; verified live:
                             the column answers null for existing rows and accepts exactly
                             two uppercase letters from the owner's own update)
```

### Deployment order — client first, migrations immediately after (zero user-facing breakage)

The two possible orders, rehearsed:

- **A. Migrations first, then deploy:** during the window between the two steps, the CURRENT (old) production client breaks real flows — 0010 drops the `live_registrations` direct-insert policy, 0011 drops the `lesson_completions` insert/update policies, the `certificates` free-insert issuer policy, and the student-readable `quiz_questions` select policy. The old client still does those writes directly. Registering, marking lessons, issuing certificates, and quiz fetching would answer RLS denials for the duration of the window.
- **B. Deploy this client first, then apply migrations (RECOMMENDED):** this branch's client is built to degrade honestly against the OLD schema — the reels feed answers empty, the invite counts say "—", live rooms run on the same-device/local-bus posture without the signed ledger. No flow errors; the honest quiet is stated in the UI. Apply the migrations immediately after the deploy verifies, and the full product wakes up.

Either way the migrations must land the same hour as the deploy — do not leave the platform half-joined overnight.

### The exact owner procedure (15 minutes, two checkpoints)

**Step 0 — backup (mandatory):**
```bash
# From the Supabase dashboard: Project Settings → Database → Backups → "Download backup"
# or with the CLI (owner's service token):
supabase db dump --project-ref tzzwxykmmqprdqqwzlub -f backup-before-0010-0014.sql
```

**Step 1 — apply, in order, in the Supabase SQL editor (or `psql` with the session pooler):**
paste each file's full contents from `supabase/migrations/`, one at a time, in the order above. Every file is idempotent (`create or replace` / `if not exists`; `0011`'s policy changes are `drop ... if exists` guarded; `0012` only deletes rows whose identities still exist). One caveat verified in rehearsal: `0011` creates `uniq_quiz_attempt` on `quiz_attempts (user_id, question_id)` — production holds zero quiz attempts today, so the unique index cannot fail; if attempts were ever written directly, dedupe first.

**Step 2 — verify (paste after each file, expected answers inline):**
```sql
-- after 0010:
select count(*) from public.live_rooms;                       -- 0 (relation exists = pass)
-- after 0011:
select public.platform_counts();                              -- honest numbers (learners, teachers, …)
select column_name from information_schema.columns
 where table_name='reels' and column_name='comment_count';    -- one row
-- after 0013:
select proname from pg_proc where proname='consume_invite';   -- one row
-- after 0014:
select indexname from pg_indexes
 where tablename='live_sessions' and indexname='live_sessions_one_live_per_room';  -- one row
select conname, pg_get_constraintdef(oid) from pg_constraint
 where conrelid='public.live_sessions'::regclass and contype='u';  -- no row may read UNIQUE (room)
```

**Step 3 — the relay door's environment (mandatory with 0010):** `0010` deletes the world-readable static TURN row — the committed-then-removed credential stays compromised until the Coturn/Cloudflare `static-auth-secret` is rotated. Rotate the secret first. Then set the minting env vars in Vercel → Settings → Environment Variables so the platform's own door serves short-lived credentials (the client calls it at every room entry; guests included):

```
TURN_URLS=turn:<host>:3478?transport=udp,turns:<host>:443?transport=tcp
TURN_SECRET=<the rotated shared secret>
TURN_TTL=21600        # optional, seconds; clamped 300..86400
```

Without them `/api/turn` answers the honest `stun-only` body — the platform says so and live rooms keep STUN reach; carrier-NAT phones lose the relay. Verify after deploy: `curl -s https://ibal-academy.vercel.app/api/turn` → `{"urls":[...],"username":"<epoch>",...}`.

**Step 4 — re-run this branch's probes with the migration tolerance REMOVED:** delete the `KNOWN_MISSING_MIGRATION` entries from `scripts/classroom_stream_probe.py` and `scripts/classroom_moderation_probe.py`, rebuild, and re-run both — the console-clean checks must pass with zero tolerated endpoints.

**Credential hygiene (owner action, found this session):** the host account's password was committed as a probe default in earlier commits (stripped at this HEAD — see `git log -S "IBNBAAZAcademy123"`); **rotate that password** in Supabase → Authentication → Users. Probes read `HOST_EMAIL`/`HOST_PASS` from the environment now and fail fast when empty.

**Rollback:** migrations are additive except `0012` (scoped deletions — the pre-step backup restores them). A client rollback (Vercel) never requires reverting migrations: the bus degrades to same-device transport when `live_room_info` is absent.

## 3. Staging verification (Vercel preview / local production build)

1. `npm test` passes (above).
2. Deploy the preview with the same env as production.
3. `curl -s https://<preview>/ | grep ibal:build-commit` → must name this branch's HEAD commit (the P0-2 guard — a build without the marker is drift by definition).
4. `node scripts/verify_prod_matches_head.mjs` against the preview origin → every chunk in local HEAD's `.next/static`, `BUILD_COMMIT` naming this HEAD, and the four transformation-era markers found.
5. Manual smoke, five minutes: the seminar door opens a room; a second device sees the LIVE lamp; a guest's chat is refused with the sign-up word; the reels wall keeps its honest quiet (no cloud rows in a fresh staging DB until a real one is captured); the Qurʾān screen shows the blank-page plan for a fresh account; `/api/turn` answers (credentials when configured, the honest `stun-only` body when not).

## 4. Production deploy

1. Merge `transformation/v2` → `main` (squash or merge — either; the branch is linear), or deploy the branch directly from this machine with `scripts/vercel-deploy.sh` (the owner's path during the credential handoff).
2. Vercel deploys; confirm `ibal:build-commit` names the deployed commit.
3. Re-run `node scripts/verify_prod_matches_head.mjs` against `https://ibal-academy.vercel.app`.
4. Apply the Supabase migrations in order (§2) if not already applied — the recommended order is deploy-first, migrations-immediately-after.
5. Watch the room for one evening: the sweep (45s) should never fire on a healthy host; `live_rooms` should hold one open row per live host; `reel_views` should accumulate only real watches; `/api/turn` should mint real credentials (see §2 Step 3).

## 5. If anything breaks

- **A room will not open with the platform's vouching:** the GO LIVE toast says which step refused (session row / key mint / ledger open). The room falls back to the host's own screen — by design, never silently.
- **Viewers see nothing while the host sees the room open:** check the ledger row (`live_room_info`) — the seq the host signs must be ≥ the row's seq; the host's heartbeat re-signs on rise within one beat.
- **No relay on a phone:** `curl /api/turn` — the honest `stun-only` body means `TURN_URLS`/`TURN_SECRET` are unset on Vercel; credentials with a stale username mean the secret rotated and the env var did not.
- **Rollback:** the client is backwards-compatible with the old DB (the bus degrades to same-device transport when `live_room_info` is absent), so a Vercel rollback of the client alone is safe. Migrations are additive; reverting them is **not required** for a client rollback.

---

**The one-line law this branch obeys:** *nothing in the room, on the wall, or in the Book is invented — every number is measured, every promise is kept by the platform, and every word carries its source.*

---

## SCALE — the 500-viewer path (read docs/SCALE.md first)

**The verdict:** the mesh's honest ceiling is ~10–25 viewers (arithmetic in
SCALE.md — 500 needs 1.25 Gbps publisher uplink). The interface is already
500-ready (the labelled simulation rehearses it); the transport is not.

**The prepared path — Cloudflare Calls SFU (the owner's 15 minutes):**

1. Cloudflare Dashboard → Calls → Create an App (WebRTC ingest). Note the
   App ID and generate an API token with Calls:Write.
2. Vercel → ibal-academy → Settings → Environment Variables → add
   `CALLS_APP_ID` and `CALLS_APP_SECRET` (production + preview, encrypted).
3. Open an issue on the repo; the code change is small and already seamed:
   `lib/broadcast.ts` exposes `PublisherHandle`/`SubscriberHandle` — the SFU
   transport implements the same handles (publish once to the SFU, every
   viewer subscribes to one track) and the room, the signed-authority law,
   moderation, presence, chat and attendance ride unchanged (they already
   travel the bus, not the media path).
4. Load-test honestly before claiming 500: two real devices for
   audio/latency, then a headless fan (the simulation engine's crowd pattern,
   `lib/liveSim.ts`, documents the tick cadence) against a staging SFU app.
   The TURN relay's final proof (runbook §2's one-liner) remains the same
   door.

**The rehearsal mode (safe, today):** HostTools → HOUSE → AUDIENCE
SIMULATION → SIM 100 / 250 / 500. Everything it lights says SIMULATED; it
lives on the host's screen only; the real count is never touched. Use it for
internal demos and layout verification — never present it as a live crowd.

**Owner account (verified 28 Dec):** `ibnbaazinternationalacademy@gmail.com`
signs in from anywhere (no IP/country wall exists — 0.0.0.0/0 is the
platform's own posture), email+password, role admin. Password recovery rides
Supabase's built-in SMTP (2 emails/hour — the honest limit); a branded SMTP
remains the known improvement.
