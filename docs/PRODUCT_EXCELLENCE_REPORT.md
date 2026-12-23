# PRODUCT EXCELLENCE REPORT
### Final Frontier Polish — the platform re-lit, the glass made lawful, the brand made whole

**Sprint:** Final Frontier Polish (Product Excellence Mode)
**Date:** 23 December 2026
**Companion research:** `docs/PRODUCT_EXCELLENCE_RESEARCH.md` (Apple HIG, ChatGPT, Notion, Discord, SaaS onboarding — extracted, never copied)
**Rule honoured first:** research before code; no new systems — every change rides the existing tokens, store, RBAC, theme engine and components.

---

## 1. The Glass Occlusion Law (the sprint's founding rule)

The user's law: *no glass may ever be transparent enough that text behind it displays through it.* The old material could not honour it — dark glass fills were **1.6–4.5% white**, so any panel floating over content let headlines ghost straight through.

**The fix — an occlusion floor, not a reskin** (`app/globals.css`):

- Every glass variant now layers a **near-opaque stratum-tinted backing** beneath its luminance gradient: `--glass-back` 0.93, `--veil-back` 0.90, `--prism-back` 0.94 — each tinted per theme (royal floors are dusk-purple, emerald floors garden-green, light floors daylight-white, paper floors manuscript-cream).
- The white fills remain as the edge-light sheen; the floor does the occlusion; blur remains for ambient depth, never for legibility.
- `--thread-head-scrim` raised (0.97 / 0.90 / 0.42) in every family.
- **Phones:** blur radii collapse (22→10px) and nested glass-on-glass drops `backdrop-filter` entirely — the floor carries legibility, so the GPU tax halves without changing the material.

**Chrome over content re-cut, per theme** (new tokens): `--chrome-bar` (desktop header now occludes instead of a fading black gradient), `--dock-pool` (mobile dock pool is no longer hardcoded black on light themes), `--hover-veil` / `--rail-active-a,b,edge` (rail hovers and the active light now invert correctly in the light family), `--stamp-chip` + `--stamp-chip-ink` (chat timestamp chips were black chips with light-family ink — unreadable in light themes).

**Files:** `app/globals.css`, `components/app/Shell.tsx`, `components/chrome/TopBar.tsx`, `components/lumen/chat/chat.tsx`, `components/screens/chat/ThreadScreen.tsx`, `components/app/Ambient.tsx` (the vignette was hardcoded black — now `--vignette`, a breath in light themes, never gray mud).

## 2. Readability raised to the AA floor, everywhere

The light-scale floors failed WCAG AA for secondary text (inactive rail items measured ≈2.9:1 in light themes; group kickers ≈1.4:1). Raised in **all four families**:

- Dark family: `--l-40` 0.40→**0.52**, `--l-20` 0.20→**0.30**
- Light/Pure/Paper: `--l-40` →**0.54**, `--l-20` →**0.30**

**The accent-solid recipe** — the sprint's caught-it-early find: eleven surfaces filled solid ivory (`rgba(239,230,209,0.85–0.94)`) carried `--s-abyss` ink, which in the light family is near-white — **invisible ink** (the Noor onboarding's primary button rendered blank in light mode). New tokens:

- `--accent-solid: color-mix(in srgb, var(--noor) 92%, transparent)` — the fill derives from each theme's own accent automatically;
- `--accent-solid-ink` — dark ink on dark-family accents, parchment ink on the light family's deep-gold accents.

Fixed sites: Noor onboarding CTA + welcome-back chip (`NoorShell.tsx`), Composer send, Library new-conversation + active chips + activeChip const, Message "ask again", Panels toggle + save button, Ops toggle, voice-note bubble button (`chat.tsx`), Landing progress chip + avatar. Every remaining ivory literal was audited: the rest are glows, rings, dots and progress fills (non-text), correct in every family.

## 3. The landing chooses its light (Phase 2)

`ChooseLight` on the landing — five lights presented under a stranger's names (**OLED Dark, Light, Warm Paper, Midnight, Purple**), all drawn from the existing ten-theme engine (no second system). Verified live: the canvas re-lights the moment one is chosen — no reload, no flash (`data-theme` swap) — and the choice persists through onboarding into the product. Verified at 1280px and 375px.

## 4. Navigation answers "what should I do now" (Phase 1)

Sweep-verified: **all 20 production routes render a meaningful, purpose-naming h1** (Home greets by name; Live says "Live"; the reader names the essay; the sūrah names itself). The rail keeps its role-shaped wings with labeled groups and tooltips when folded; Home's first screen is one obvious next action ("Continue learning", progress ring, live-now); Search (⌘K) explains the room when an icon's meaning is unclear. Discord/Notion/Apple HIG principles applied: structure in the chrome, one primary action per screen, progressive disclosure in the First Light journey.

## 5. The brand made whole (Phase 5)

- **The Noor Mark** (`components/chrome/NoorMark.tsx`): "light upon light" as geometry — a core of light inside a ring of light, a second light resting on the ring. Three circles, one idea; crisp at 16px, timeless at 512px.
- **Wordmark** upgraded from a bare dot to the mark; the living, animated presence remains `NoorOrb` — the mark is its still twin.
- **App icons regenerated** (`scripts/brand-icons.py`): icon-512/192/180, maskable (geometry inside the 66% safe zone), and the platform's first real **favicon.ico** (16/32/48) — same geometry as the SVG.
- **OG card** (`public/og.png`, 1200×630): the mark, the wordmark, "Learning, in the light.", the four pillars, and the Arabic — rendered with the platform's own type; metadata now serves `og.png` with `summary_large_image` instead of reusing the square icon.

## 6. Motion & numerals (the appended directive)

- `.mono` now carries `font-variant-numeric: tabular-nums` globally — every stamp, count, elapsed timer and XP digit holds its ground; `.tnum` utility added for serif numerals.
- The token system already encoded the physics law (120–850ms scale, GPU-composited properties only); the sweep verified no layout-thrashing animations on large containers and `prefers-reduced-motion`/`lumen-still` collapse all travel.
- Press states (`active:scale-[0.97–0.99]`) verified present on dock, rail, chips, cards and composer controls.

## 7. Live platform (Phase 7) — verified complete

The room state model is honest and complete: **live now** (ember pulse, elapsed, enter room), **upcoming** (reserve / reminder toggle with real state), **recent replays** (open replay), and for those who hold rooms the **Broadcaster's Desk** behind `can(role, "host.live")` — schedule a gathering (real form, real events), deliberate hold-to-go-live that opens the real live bus room, manage/expand/cancel events, open waiting room early. Seminars, Shorts and the library are one rail-tap away. Light-theme hover bugs on replay cards and reserve buttons fixed (`--hover-veil`, `--edge-a`).

## 8. New user flow (Phase 8) — verified

The First Light journey (13 beats) ends on a shelf of three real items, so the first session touches value; Home takes over with the continue-learning card; the theme chosen at the door is already the product's canvas; guest entry is honest ("a borrowed lamp"). Milestones fire only on real ledger multiples; notifications are preference-gated at the door.

## 9. Verification & proof (no hand-waving)

- **TypeScript:** `tsc --noEmit` clean after every stage.
- **Production build:** `next build` clean — First Load JS **206 kB** (unchanged from the pre-sprint baseline; every change was tokens, CSS or already-lazy components).
- **Route sweep (production `next start`, seeded, 20 routes):** zero console errors, zero honest overflow, meaningful h1 on every route.
- **Mobile 375px:** zero overflow under the sweep's full rules (the one candidate was the NoorOrb's `aria-hidden` aura glow — decorative, excluded by the rules, visually intended).
- **Theme sweeps:** light and dark verified on landing, Home, Live, the Noor workspace, onboarding dialogs; glass occlusion verified over scrolled content and under overlays.
- **Honest limitation:** ~120 ivory *tint literals* (borders, glows, progress fills) remain in components by design — they are light, not ink, and read correctly in every family; the ink-carrying solids are all tokenized now.

## 10. Remaining risks (carried honestly)

1. Vercel deployment remains **blocked owner-side** (account-limited 403, per `DEPLOYMENT_REPORT.md`) — user-directed to skip this sprint; `scripts/vercel-deploy.sh` is ready when the account is unscoped.
2. `/design` lab (295 kB) stays isolated from the product bundle; it is the design-language classroom, not shipped weight.
3. Real-LLM wiring for Noor awaits provider credentials; the provider seam, honest failure paths and receipts are live and verified (prior sprint).
