# RELEASE RUNBOOK — transformation/v2

**Branch:** `transformation/v2` (from `main` @ `613ff08`)
**Law:** nothing touches production until the branch passes the release gate below on a local production build. The gate is `npm test` — unit (the envelope law) + build + e2e (the hall, the wall, the Book). Zero warnings on `npm run lint`, zero errors on `npx tsc --noEmit`.

---

## 0. What this branch changes (read once, in order)

| Commit | What it is |
|---|---|
| `P0-1 CLOSED` | The live room's authority: `live_rooms` ledger, ECDSA-signed envelopes, tri-state room verdict, host-only offers, self-heal, ARCH-1 announce ownership. Migrations `0010`/`0011`/`0012` land with it. |
| `REELS V2` | The wall plays real bytes (signed URLs), replies live in `reel_comments`, views are real seconds (`reel_views`), the capture composer ships. |
| `THE VERIFIED KNOWLEDGE LAYER` | Ḥifẓ plan = the account's own rows; `knowledge_sources`; live notes persist (`live_notes`); read bells stay read; saves claim only shelves the platform holds. |

## 1. The release gate (this machine, before anything ships)

```bash
npm ci
npx tsc --noEmit      # must print nothing
npm run lint          # 0 errors, 0 warnings
npm test              # 7/7 unit (envelope law) + build + 7/7 e2e
```

The e2e leg builds the production artifact itself and kills any stale server on `:3100` first (`scripts/kill-stale-server.mjs`) — the gate can never test yesterday's build.

## 2. Migrations — apply in order, on the Supabase project, before the client deploys

```
0010_live_authority.sql     (the ledger: live_rooms, authority RPCs, chat/QA guards, TURN row retired)
0011_integrity_product.sql  (attested completions, bound certificates, graded quizzes, derived
                             notifications, reels v2, reel_comments/views, content_reports,
                             knowledge_sources, live_notes, platform_counts, verify_certificate)
0012_demo_purge.sql         (the demo seed is made honest)
```

- Apply with the Supabase migration flow you already use (management API or SQL editor — each file is idempotent-safe to re-run **except** `0011`'s policy drops, which are `drop ... if exists` guarded).
- **TURN rotation is mandatory:** `0010` deletes the world-readable static TURN row; the committed-then-removed credential stays compromised until the Coturn `static-auth-secret` is rotated. Rotate first, then set the ephemeral minting env vars for `/api/turn`.
- After applying, spot-check: `select * from live_rooms limit 1;` → `relation exists`. `select public.platform_counts();` → honest numbers.

## 3. Staging verification (Vercel preview / local production build)

1. `npm test` passes (above).
2. Deploy the preview with the same env as production.
3. `curl -s https://<preview>/ | grep ibal:build-commit` → must name this branch's HEAD commit (the P0-2 guard — a build without the marker is drift by definition).
4. `node scripts/verify_prod_matches_head.mjs` against the preview origin → every chunk in local HEAD's `.next/static`, `BUILD_COMMIT` naming this HEAD, and the four transformation-era markers found.
5. Manual smoke, five minutes: the seminar door opens a room; a second device sees the LIVE lamp; a guest's chat is refused with the sign-up word; the reels wall keeps its honest quiet (no cloud rows in a fresh staging DB until a real one is captured); the Qurʾān screen shows the blank-page plan for a fresh account.

## 4. Production deploy

1. Merge `transformation/v2` → `main` (squash or merge — either; the branch is linear).
2. Vercel deploys from `main`; confirm `ibal:build-commit` names the merge commit within the deploy.
3. Re-run `node scripts/verify_prod_matches_head.mjs` against `https://ibal-academy.vercel.app`.
4. Watch the room for one evening: the sweep (45s) should never fire on a healthy host; `live_rooms` should hold one open row per live host; `reel_views` should accumulate only real watches.

## 5. If anything breaks

- **A room will not open with the platform's vouching:** the GO LIVE toast says which step refused (session row / key mint / ledger open). The room falls back to the host's own screen — by design, never silently.
- **Viewers see nothing while the host sees the room open:** check the ledger row (`live_room_info`) — the seq the host signs must be ≥ the row's seq; the host's heartbeat re-signs on rise within one beat.
- **Rollback:** the client is backwards-compatible with the old DB (the bus degrades to same-device transport when `live_room_info` is absent), so a Vercel rollback of the client alone is safe. Migrations are additive; reverting them is **not required** for a client rollback.

---

**The one-line law this branch obeys:** *nothing in the room, on the wall, or in the Book is invented — every number is measured, every promise is kept by the platform, and every word carries its source.*
