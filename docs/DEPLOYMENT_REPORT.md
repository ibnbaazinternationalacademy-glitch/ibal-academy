# DEPLOYMENT REPORT — IBAL is live on Vercel
### Honest status: **deployed, verified, gated.** Every claim below is evidence-backed.

**Date:** December 23, 2026
**Production URL:** https://ibal-academy.vercel.app  (assigned and aliased by Vercel — the preferred subdomain was free and is now ours)
**Project:** `ibal-academy` on the account of `berikisusani-9954`
**Evidence screenshots:** `docs/screenshots/prod-live-home-rail.png`, `docs/screenshots/prod-live-noor.png`

---

## 1. The deployment — what actually happened

The previous sprint's blocker (a token Vercel rejected with `403 scope youngking14`, account `limited: true`) is resolved: the new token authenticates a **fresh, unrestricted account** (`whoami` → `berikisusani-9954`, no `limited`, no SAML enforcement). Under it:

1. `vercel link --project ibal-academy --yes` — project created and linked.
2. Environment variables set **before** the build (via the Projects Env API, `upsert`, encrypted, all three targets):
   - `NEXT_PUBLIC_SUPABASE_URL` → the live project origin
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` → the publishable anon key (publishable by design; the service-role key **never** leaves the vault — it is not in the bundle, verified below)
3. `vercel deploy --prod --yes` → **Ready in 2m**, aliased to `https://ibal-academy.vercel.app`.
4. Metadata completion (`openGraph.url` + `alternates.canonical`) shipped as a second production deployment; `metadataBase` resolved to the live domain.
5. The Design Lab gate (§4) shipped as a third production deployment after Edge-runtime verification.

## 2. Production verification — every check performed against the live origin

| Check | Result |
| --- | --- |
| `/` | ✅ 200, `text/html`, SSL verify `0` (valid) |
| `/robots.txt`, `/sitemap.xml`, `/manifest.webmanifest` | ✅ 200, correct content types |
| `/icon-192.png`, `/icon-512.png`, `/icon-180`, `/og.png`, `/favicon.ico` | ✅ 200, real bytes served |
| `/seed/mosque-1.jpg` (open licensed media) | ✅ 200, 98 KB |
| Metadata on the live HTML | ✅ title · description · OG (title/image/url) · twitter card · canonical → `https://ibal-academy.vercel.app` |
| Supabase URL inlined into the production JS chunk | ✅ found in `chunks/5648-*.js` |
| **Secret-leak sweep of the live bundle** | ✅ no `sb_secret_`, no `service_role`, no `sbp_` token anywhere in HTML or chunks |
| Headless walkthrough (real browser) | ✅ landing → theme picker → "Explore without an account" → guest gate → full product home (`#/home`) |
| Production routes swept in the browser | ✅ `#/learn` → "Learn" · `#/live` → "Live" · `#/noor` → "Enter, and ask." · `#/library` → "Library" · `#/messages` → thread screen — every route renders its meaningful h1 |
| Console & page errors across the sweep | ✅ zero |

## 3. The Supabase leg — live and honest

- Project `tzzwxykmmqprdqqwzlub` (eu-west-1, `ACTIVE_HEALTHY`, owned by `Ibnbaazinternationalacademy@gmail.com's Account`).
- **Schema fully applied** — 30+ tables present (`profiles, courses, broadcasts, conversations, audit_log, feature_flags, follows …`).
- **Storage provisioned** — all 9 buckets from migration `0002_storage.sql`: `avatars` (public) + `chat-media, voice-notes, lesson-videos, replays, library-documents, group-resources, live-recordings, institution-documents` (private).
- **Anon read path verified live**: `GET /rest/v1/courses` with the anon key → HTTP 200 (RLS deciding what is visible).
- **Data state, stated honestly**: `profiles` 5 rows; `courses/broadcasts/conversations` 0 rows. The platform launches with real identities and empty content tables — the app carries its own local content library until teachers create the first real courses. This is the honest launch posture, not a hidden gap.
- The app degrades gracefully: with or without the cloud leg, the UI says which mode it is in (never fakes a cloud state).

## 4. The Design Lab gate — Phase 9 enforced server-side (added during this deployment)

Phase 9 requires `/design` to be **private only**. It was publicly prerendered. Fixed with `middleware.ts` — a fail-closed server-side gate:

- **Public `/design` → 404** (empty body; the route's existence is hidden, not just the content).
- **Wrong key → 404**. **No key env → 404 for everyone** (fail-closed by construction).
- **`/design?lab_key=<LAB_ACCESS_KEY>` → 200** + plants an `httpOnly · Secure · SameSite=strict` 30-day cookie; the door then stays open on that device.
- Comparison is SHA-256 digested then constant-time XOR-folded (Web Crypto — the Edge runtime's native crypto; the first implementation used `node:crypto`, which crashes on Edge and was caught and fixed in the same deployment session).
- Defense in depth: `robots.txt` now `Disallow: /design`, and the page's metadata is `noindex, nofollow`.
- The lab key is stored as an encrypted Vercel environment variable (`LAB_ACCESS_KEY`), printed once to the owner, rotatable by editing that env var.

**Verified on the live origin:** public 404 · wrong key 404 · keyed 200 + cookie set · cookie path 200 · public product untouched (200).

## 5. The Cloudflare leg — token valid, R2 not yet activated (honest boundary)

- The `cfat_` token **authenticates**: `GET /accounts/{id}` → success, account `Ibnbaazinternationalacademy@gmail.com's Account`. (The `/user/tokens/verify` endpoint rejects account-scoped tokens by design; the account read is the true proof.)
- **R2 is not activated on this account** — `GET /accounts/{id}/r2/buckets` → error 10042 "Please enable R2 through the Cloudflare Dashboard." That is a dashboard-only owner action (one click + payment method); no API call can perform it, and pretending otherwise would be the failure this report refuses to make.
- Impact today: none. The platform's media pipeline runs on **Supabase Storage** (9 buckets live). R2 is documented as the future CDN/media leg: the moment R2 is enabled, the same S3-API credentials provided connect `lib/` storage adapters to it.

## 6. Remaining production notes

1. **Content seeding** — cloud tables launch sparse by design; first teachers populate courses/broadcasts (or a later sprint seeds canonical content rows).
2. **R2 activation** — owner dashboard action when the CDN leg is wanted (§5).
3. **`NEXT_PUBLIC_SITE_URL`** — optional; `metadataBase` already resolves to the live domain and canonical/OG URLs are correct without it.
4. **Rollback** — instant, at Deployments → ⋯ → Instant Rollback, or:

```bash
bunx vercel@latest ls ibal-academy --token "$VERCEL_TOKEN"
bunx vercel@latest rollback <deployment-url> --token "$VERCEL_TOKEN"
```

## 7. Build output (what shipped)

```
Route (app)                Size      First Load JS
○ /                        22.8 kB   207 kB     (product — hash-routed SPA)
○ /_not-found              1 kB      104 kB
○ /design                  113 kB    297 kB     (gated 404 to the public)
+ shared first load        103 kB
```

`tsc --noEmit` clean · `next build` clean · static prerender · middleware gate verified on Edge.
