# DEPLOYMENT REPORT — IBAL on Vercel
### Honest status: deploy-ready, token-blocked. Nothing is faked.

**Date:** December 23, 2026
**Target:** project `ibal-academy`, preferred URL `https://ibal-academy.vercel.app`
**Outcome:** every pre-deployment gate passed; the deployment itself is **blocked by the provided token's Vercel-side authorization**. Per the sprint's Final Rule, no URL is claimed and no success is declared that did not happen.

---

## 1. What was verified before deploying (all evidence-based)

| Requirement | Result |
| --- | --- |
| Production build | ✅ `bun run build` clean — static prerender, First Load JS **206 kB** product route |
| TypeScript | ✅ `bunx tsc --noEmit` zero errors |
| Routes / hash routing | ✅ SPA `#/` routes — one origin serves every deep link; no rewrites needed |
| Metadata / SEO | ✅ title · description · keywords · robots index/follow · metadataBase · OG + Twitter cards |
| PWA / manifest / icons | ✅ `manifest.webmanifest` (with app shortcuts), icons 192/512/180/maskable |
| robots / sitemap | ✅ `public/robots.txt`, `public/sitemap.xml` shipped with this sprint |
| Images / fonts | ✅ `next/font/google` build-time self-hosting; icons in `public/` |
| Environment variables | ✅ none required for local-mode; Supabase pair optional (`VERCEL_SETUP.md` §4); **no secrets invented or committed** |
| Runtime QA (mobile/desktop/RBAC/themes/Noor/Live/uploads/notifications/Supabase-readiness) | ✅ `PLATFORM_FINAL_AUDIT.md` — 20-route sweep, 6-role sweep, prod-server walkthrough |
| Research first | ✅ Vercel best practices studied before deploying (`NOOR_FRONTIER_RESEARCH.md` §5, principles D1–D7) |

## 2. The deployment attempt — exact transcript

The token provided in the brief authenticates, but Vercel refuses every write with the same verdict. Reproduced on three independent paths:

```
bunx vercel whoami
→ youngkingsilverlightningpurple-alt          (auth OK)

GET /v2/user
→ id WkaiqU2uMJs98VWBdtvOGBF1 · name "youngking14"
→ defaultTeamId team_0vnbbZXi8d0Bm0UP4oNw73p3
→ "limited": true                              (account state)

POST /v9/projects  {"name":"ibal-academy"}
GET /v9/projects
GET /v2/teams
→ 403 Forbidden
{"error":{"code":"forbidden",
 "message":"Not authorized: Trying to access resource under scope \"youngking14\".
  You must re-authenticate to this scope or use a token with access to this scope.",
 "saml":true,"enforced":false,"scope":"youngking14"}}

bunx vercel link --project ibal-academy --yes
→ "No teams available."

bunx vercel link --scope team_0vnbbZXi8d0Bm0UP4oNw73p3 --project ibal-academy --yes
bunx vercel deploy --prod --yes
→ same 403 scope verdict
```

**Diagnosis:** the token was issued in a context Vercel now requires to be **re-authenticated** (scope `youngking14` — this account's own display name), and the account is in a `limited` state (most commonly an unverified signup email). This is an account-owner action at vercel.com; no API call can bypass it, and claiming a URL Vercel did not assign would be the one failure the platform never forgives.

## 3. What happens the moment a working token exists

A single command performs the entire remaining deployment:

```bash
VERCEL_TOKEN=<fresh-token> bash scripts/vercel-deploy.sh
```

The script: prefights (tsc → build), links `ibal-academy`, deploys `--prod`, then **curls the assigned origin** for `/`, `/robots.txt`, `/sitemap.xml`, `/manifest.webmanifest`, `/icon-512.png` and prints the real URL. If the preferred subdomain is free it becomes `https://ibal-academy.vercel.app`; if claimed, the assigned variant is surfaced and reported — then set as `NEXT_PUBLIC_SITE_URL` and redeploy once.

**Post-deploy verification table (to be filled by that walk — template ready):**

| Check | Status |
| --- | --- |
| `/` loads (BootVeil → home) | ☐ |
| Onboarding flow | ☐ |
| `#/noor` — ask, receipt, memory, settings | ☐ |
| `#/learn`, `#/live`, `#/institution` | ☐ |
| Theme switch on the deployed origin | ☐ |
| Mobile viewport on the deployed origin | ☐ |
| `robots.txt` / `sitemap.xml` / `manifest` / icons over HTTPS | ☐ (script curls these automatically) |

## 4. Remaining production risks

1. **Blocked auth (open, owner action)** — `VERCEL_SETUP.md` §3 is the five-minute fix; everything else is ready.
2. **Subdomain availability** — unknowable until the first deploy; the script reports the truth either way.
3. **Open-Meteo reachability** — the weather tool's 8-second ceiling turns an unreachable road into an honest sentence; no error surfaces to users otherwise.
4. **Member-configured endpoint keys** — stored in members' browsers only, sent only to the endpoint they named; documented in the product (Settings → Intelligence) so no one is surprised.

## 5. Rollback instructions

```bash
bunx vercel@latest ls ibal-academy --token "$VERCEL_TOKEN"
bunx vercel@latest rollback <deployment-url> --token "$VERCEL_TOKEN"
```

Dashboard path: Deployments → ⋯ → Instant Rollback. The application is stateless server-side (member data lives in their browsers), so a rollback moves code only.

## 6. Build output (the artifact that will ship)

```
Route (app)                Size      First Load JS
○ /                        30.9 kB   206 kB
○ /_not-found              1 kB      104 kB
○ /design                  120 kB    294 kB
+ shared by all            103 kB
```

Static prerender (`○`) — the deploy is a fast, cache-friendly, edge-served build with no server functions to configure.
