# VERCEL SETUP — ibal-academy
### The exact state of the deployment path, and the one step that remains

**Status (December 23, 2026):** every pre-deployment gate is green. The single remaining step is an authentication action only the account owner can perform. Nothing about the app itself blocks deployment.

---

## 1. What is already verified (D1–D7 from NOOR_FRONTIER_RESEARCH.md §5)

| Gate | Result |
| --- | --- |
| Production build (`bun run build`) | ✅ clean — 206 kB first load, static prerender |
| TypeScript (`bunx tsc --noEmit`) | ✅ zero errors |
| Routes / hash routing | ✅ SPA `#/` routes need no rewrites; `/` serves everything |
| Metadata / SEO | ✅ title, description, keywords, robots, canonical metadataBase, OG + Twitter cards |
| PWA | ✅ `manifest.webmanifest`, icons 192/512/180/maskable, apple-web-app capable |
| robots / sitemap | ✅ `public/robots.txt`, `public/sitemap.xml` |
| Images / fonts | ✅ `next/font/google` self-hosted at build; icons in `public/` |
| Environment variables | ✅ none required for local-mode; Supabase leg optional (see §3) |
| Runtime QA | ✅ 20-route sweep zero errors/overflow; 6-role Noor sweep; prod-server walkthrough |

## 2. What happened when we attempted the deploy (honest log)

The provided token authenticates successfully:

```
bunx vercel whoami  →  youngkingsilverlightningpurple-alt
GET /v2/user        →  id WkaiqU2uMJs98VWBdtvOGBF1 · name "youngking14" · limited: true
```

Every **write or list** call fails with the same Vercel-side verdict:

```
POST /v9/projects  →  403 forbidden
"Not authorized: Trying to access resource under scope \"youngking14\".
 You must re-authenticate to this scope or use a token with access to this scope."
{"saml": true, "enforced": false, "scope": "youngking14"}
```

Confirmed on three independent paths: the REST API (`POST /v9/projects`, `GET /v9/projects`, `GET /v2/teams`), the Vercel CLI (`vercel link`, `vercel deploy --prod`), and with an explicit `teamId` (`team_0vnbbZXi8d0Bm0UP4oNw73p3`) and `--scope`. The account itself reports `"limited": true`.

**Reading:** the token was issued in a context Vercel now requires to be re-authenticated, and the account is in a limited state (most commonly: the signup email was never verified). Only the account owner can clear this at vercel.com — no API call can bypass it, and pretending otherwise would be faking a deployment.

## 3. What the owner does (≈ five minutes)

1. Sign in at **vercel.com** as `youngkingsilverlightningpurple-alt`.
2. Verify the account's email address (Settings → Account) — this clears the `limited` state.
3. If prompted about the `youngking14` scope / SAML, re-authenticate once.
4. Create a fresh token: **vercel.com → Account → Tokens** (a token inherits the session's authentication; the old one cannot be repaired).
5. Run the prepared script from the repo root:

```bash
VERCEL_TOKEN=<new-token> bash scripts/vercel-deploy.sh
```

The script prefights (tsc + build), links the project **ibal-academy**, deploys `--prod`, then curls `/`, `/robots.txt`, `/sitemap.xml`, `/manifest.webmanifest`, `/icon-512.png` and prints the **real assigned URL**. If `ibal-academy.vercel.app` is free, that is the URL; if claimed, Vercel assigns a close variant and the script surfaces it — record that URL, then set it as the environment variable below and redeploy once:

```bash
NEXT_PUBLIC_SITE_URL=https://<assigned-url>
```

## 4. Environment variables (none are secrets in the repo; none invented)

| Variable | Required now | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | recommended after first deploy | `metadataBase` for OG/Twitter image resolution |
| `NEXT_PUBLIC_SUPABASE_URL` | only when the cloud leg lands | Supabase project URL (migrations in `supabase/migrations/` are ready; the app degrades honestly to local state without them) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | only when the cloud leg lands | Supabase anon key |

No secrets belong in the repo. The Noor workspace's OpenAI-compatible endpoint key, if a member configures one in *Noor → Settings → Intelligence*, is stored **in that member's browser only** — it never reaches Vercel or the repo.

## 5. After the first deploy — the verification pass

`scripts/vercel-deploy.sh` curls the origin-level assets; then walk the app like a fresh device (localStorage is per-origin): onboarding, `#/noor` (ask, tool receipt, memory, settings), `#/learn`, `#/live`, `#/institution`, theme switch, mobile viewport. Record results in `DEPLOYMENT_REPORT.md` (§3 is a ready-made table) — the deployed origin must pass the same sweep the local build passed.

## 6. Rollback

```bash
bunx vercel@latest ls ibal-academy --token "$VERCEL_TOKEN"
bunx vercel@latest rollback <deployment-url> --token "$VERCEL_TOKEN"
```

Or from the dashboard: Deployments → ⋯ → **Instant Rollback** to the previous production deployment. Because the app is stateless (member data lives in their browser, not the server), a rollback is invisible to data — only code moves.
