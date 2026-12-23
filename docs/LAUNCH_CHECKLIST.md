# LAUNCH CHECKLIST — IBAL + Noor AI
### The launch runbook: what is checked, what is open, who unblocks it

Legend: [x] verified with evidence · [ ] open, with owner and exact action

---

## 1. Product gates

- [x] Production build clean (`next build`, static prerender, 206 kB first load)
- [x] TypeScript zero errors (`bunx tsc --noEmit`)
- [x] 20-route production sweep: zero console errors, zero honest overflow
- [x] Six-role Noor sweep: zero errors; rooms and tools track roles
- [x] RBAC: no AI bypass; tools gated by `can(role, cap)` with receipts; protected roles ungrantable in UI
- [x] Accessibility: dialog/switch/pressed/expanded roles, named controls, decorative light `aria-hidden`
- [x] Themes: paper + OLED verified in the new workspace; 10-theme engine untouched
- [x] Mobile 375 / tablet 820 / desktop 1440 captured
- [x] Offline: platform veil + honest Local Intelligence answers
- [x] Uploads/media: compression, previews, caps, honest visibility statements, voice recording
- [x] Notifications & live system: swept clean, no regressions
- [x] PWA: manifest + icons + apple-web-app (unchanged, verified)
- [x] SEO/metadata: title, description, keywords, OG/Twitter cards, metadataBase, robots.txt, sitemap.xml
- [x] Noor workspace audit: library, memory, tools, providers, shortcuts, onboarding, delight — `PLATFORM_FINAL_AUDIT.md` §2

## 2. Deployment gates

- [x] Deploy script prepared (`scripts/vercel-deploy.sh` — preflight, link, deploy, curl-verify, prints the real assigned URL)
- [x] `VERCEL_SETUP.md` written: verified steps, environment variables, rollback
- [ ] **Vercel token can write** — BLOCKED, owner action required:
  - Provided token authenticates (`whoami` → `youngkingsilverlightlightningpurple-alt`) but every write returns `403 "re-authenticate to scope youngking14"`; account reports `limited: true`
  - Action: verify the account email at vercel.com (clears `limited`), re-authenticate the scope if prompted, then issue a fresh token
- [ ] **Project `ibal-academy` created** — one click/script once the token can write (`bunx vercel link --project ibal-academy --yes`)
- [ ] **First production deploy** — `VERCEL_TOKEN=<new> bash scripts/vercel-deploy.sh`
- [ ] **URL claimed & recorded** — preferred `https://ibal-academy.vercel.app`; if taken, record the assigned variant (never claim one Vercel did not assign)
- [ ] **Post-deploy env var** — `NEXT_PUBLIC_SITE_URL=<assigned-url>` (metadataBase) if the assigned URL differs from the preferred one
- [ ] **Post-deploy walk** — onboarding → `#/noor` (ask/receipt/memory/settings) → `#/learn` → `#/live` → `#/institution` → theme switch → mobile viewport, on the deployed origin (localStorage is per-origin; it is a fresh device)

## 3. Optional (pre-Supabase) environment variables

- [ ] `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` — only when the cloud leg is connected; the app is honest without them
- [ ] No secrets in the repo, ever; member-configured Noor endpoint keys live in members' browsers only

## 4. Post-launch watchlist

- [ ] Noor receipt log review after the first week (denied-tool patterns = RBAC teaching opportunities)
- [ ] Memory ceiling feedback (80 conversations / 60 memories — eviction is silent; export exists)
- [ ] Weather tool latency (8 s ceiling; check Open-Meteo reachability in target regions)
- [ ] First real-endpoint pilot (one institution owner configuring an OpenAI-compatible key in *Noor → Settings → Intelligence*) before any public announcement of model-backed Noor

## 5. Rollback plan

```bash
bunx vercel@latest ls ibal-academy --token "$VERCEL_TOKEN"
bunx vercel@latest rollback <deployment-url> --token "$VERCEL_TOKEN"
```

The app is stateless on the server (member data lives in their browsers); a rollback moves code only.

## Product Excellence gates (23 Dec 2026) — verified

- [x] Glass occlusion law: no text behind any glass surface displays through, all 10 themes (floors + chrome tokens)
- [x] WCAG AA text floors in all four theme families (l-40/l-20 raised, accent-solid ink pair)
- [x] Landing pre-account theme picker (OLED Dark / Light / Warm Paper / Midnight / Purple), instant apply, persisted
- [x] Noor Mark brand system: SVG glyph, wordmark, favicon.ico, 512/192/180/maskable icons, 1200x630 OG card
- [x] tabular-nums on all data numerals; press states; reduced-motion collapse
- [x] 20-route production sweep: 0 errors, 0 overflow; mobile 375px 0 overflow; tsc clean; build 206 kB
