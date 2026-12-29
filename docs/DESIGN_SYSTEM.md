# IBAL DESIGN SYSTEM — LUMEN v2.0

**The design language of IBAL.** One system, every screen, desktop to mobile.
This document is the law; the code is the enforcement.

- **Token source (JS):** `lib/design/tokens.ts` — the typed constants every new component imports.
- **Token truth (CSS):** `app/globals.css` — the runtime variables; themes re-light them, never replace them.
- **Primitives:** `components/app/kit.tsx` — the shared furniture (founding set + Lumen v2 layer).
- **Experiences:** `components/lumen/*` — live, reels, chat, immersive — built only on the primitives.
- **Themes:** `lib/themes.ts` — ten temperatures of the same building.

---

## 1 · The five laws

1. **Light is the material.** Surfaces are strata between void and light (`--s-void` → `--s-5`); text is white at measured opacity (`--l-100`…`--l-03`), never gray, never below 40% for readable text.
2. **Tokens, not literals.** No component hardcodes a color, radius, duration, shadow or z-index. It imports `tokens.ts` or reads the CSS variable. A theme change re-lights the same building.
3. **Motion explains structure.** Every animation answers "what just changed?" Nothing moves for attention's sake. Reduced motion strips travel, never presence (`MotionConfig reducedMotion` + `.lumen-still`).
4. **Honesty is the tone.** Empty states are written sentences, not stubs. Simulations are amber-labelled and excluded from every real count. Errors speak like a person ("That email and password do not open an account here.").
5. **The finger and the keyboard are equal.** 44px minimum targets, visible focus (`--focus-ring`), Escape closes, arrows walk, Enter chooses. ARIA is written, not implied.

---

## 2 · Foundations

### 2.1 Color architecture

| Layer | Tokens | Rule |
|---|---|---|
| Strata (surfaces) | `--s-void/-abyss/-1…-5` | depth = nearness to light; a card sits on `s-3/s-4`, never floats on raw black |
| Light (text) | `--l-100/-80/-60/-40/-20/-10/-06/-03` | 100/80 = read, 60 = metadata, 40 = quiet labels, below 20 = structure only |
| Chroma (accents) | `--noor`, `--noor-deep`, `--aura-ice/-violet`, `--live`, `--ok`, `--warn` | ivory = brand; ice/violet = AI; ember = live; sage = success micro; amber = honest simulation |
| Semantic roles | `ROLE` in tokens.ts | components read roles (`ROLE.live`), not raw chroma |

**Material law:** glass has three tempers — `glass` (chrome), `glass--veil` (quiet), `glass--prism` (bright) — each with an occlusion floor so no text behind may ever display through.

### 2.2 Typography

| Family | Role | Access |
|---|---|---|
| Serif (display) | the voice — display, headings, quotes | `.serif`, `--t-display-xl…--t-h3` |
| Sans (interface) | the interface — body, controls | default, `--t-body-lg…--t-micro` |
| Mono (machine) | numbers, kickers, metadata | `.mono`, `.kicker` |
| Arabic | first-class, never squeezed into Latin metrics | `.ar` or `--font-arabic`; `--t-ayah`, `--t-ayah-lg` |

Arabic body/reading text always sits in a `dir="rtl"` container — RTL is a layout law, not a text-align hack. Numerals follow the user's choice (Western/Arabic-Indic) via the numerals law.

### 2.3 Spacing, radius, elevation

- **Space:** the 4px breath — `--sp-1…--sp-24` (4→96). Arbitrary pixel padding is a review finding.
- **Radius:** `--r-xs 8 / --r-sm 12 / --r-md 18 / --r-lg 26 / --r-xl 34` — soft architecture; the bigger the canvas, the softer the corner.
- **Elevation:** `--elev-1…--elev-4` — shadow as light: cool, large, quiet. No hard small shadows, ever.

### 2.4 Motion

| Token | Value | Used for |
|---|---|---|
| `--dur-instant` | 0.12s | taps, ripples |
| `--dur-swift` | 0.22s | hovers, small reveals |
| `--dur-glide` | 0.34s | sheets, panels |
| `--dur-rise` | 0.55s | screen entrance |
| `--dur-cinematic` | 0.85s | the boot, the celebration |

Easings: `--ease-glide` (default), `--ease-rise` (entrances), `--ease-breathe` (ambient), `--ease-swift` (exits). Framer equivalent: `EASE`, `DUR` in `lib/motion.ts`.

### 2.5 Z order

`ambient 0 → content 10 → rail 40 → header 50 → dock 60 → sheet 70 → toast 90 → veil 95 → boot 100` (`Z` in tokens.ts). Never improvise a z-index.

### 2.6 Breakpoints & touch

Four canvases: mobile 0 / tablet 640 / laptop 1024 / desktop 1280. Mobile is designed, not shrunk: bottom dock navigation, sheets instead of menus, 44px targets, `--rail-w` folds to 68px on laptop.

---

## 3 · Components (the kit)

**Founding set** (`components/app/kit.tsx`): `Screen`, `ScreenHead`, `BackButton`, `SectionTitle`, `Tabs`, `LightBar`, `Ring`, `StatNum`, `CoverArt`, `Sheet` (bottom sheet on mobile, modal on desktop), `Skeleton`, `LoadingRows`, `EmptyState`, `ErrorState`, `Toggle`, `Row`, `Toaster`, `NoorHint`, `SearchBar`, `useModal`.

**Lumen v2 layer** (same file): `Badge`, `StatusDot`, `Kbd`, `Divider`, `Segmented`, `Menu`, `useConfirm` + `ConfirmHost`, `Meter`, `Sparkline`, `BarSeries`, `DataTable`, `UploadWell`, `ActionTile`, `NotifRow`, `Tooltip`, `FocusRing`.

### Component laws

- **Sheet** is the only modal door on mobile (drag to dismiss, grab handle, safe-area padded). `Menu` hovers its trigger and never steals the page.
- **Destructive acts** go through `useConfirm()` — one dialog, one law, promise-based. Nothing destructive is one tap.
- **Meter** always carries a label stating what is measured; `Sparkline`/`BarSeries` render only real values — a chart never invents a trend.
- **DataTable** sticks its header, breathes on hover, and states its emptiness with `EmptyState` — a table never shows blank silence.
- **UploadWell** states what it accepts and its size cost before the attempt; failures are sentences, not codes.
- **Badge tones carry meaning:** `noor` brand · `ok` verified · `live` on air · `warn` honest simulation · `ai` Noor · `quiet` metadata.

### States every surface owns

| State | Component | Voice |
|---|---|---|
| Loading | `Skeleton`, `LoadingRows` | the shape of what is coming, at rest |
| Empty | `EmptyState` | a written sentence + the next step |
| Error | `ErrorState` | what happened, what to try, a retry that works |
| Success | `Toaster` | one line, factual, no confetti unless earned (`CelebrationHost`) |

---

## 4 · Accessibility (non-negotiable)

1. Focus is always visible (`--focus-ring`) — keyboard users never lose the light.
2. Every overlay: Escape closes, focus is trapped and restored (`useModal`).
3. Radios/checkboxes: `role="radio"/"menuitem"/"meter"/"alertdialog"` written with values.
4. Touch targets ≥ 44px; adjacent targets ≥ 8px apart.
5. Color never carries meaning alone — `Badge` adds text, `StatusDot` sits beside labels.
6. Reduced motion: `prefers-reduced-motion` and the user's own stillness switch strip travel; presence remains (`.anim-breathe` becomes stillness, not disappearance).
7. Large text mode scales the root (`112.5%`); no component hardcodes a line-height that breaks it.

---

## 5 · Themes

Ten temperatures of one building (`lib/themes.ts`): OLED Black (default), Light, Pure White, Warm Paper, Noor Gold, Royal Purple, Emerald, Ocean Blue, Sunset, System. A theme re-lights strata + glass + accent; structure, type and motion never change. The glass occlusion floors are theme tokens — legibility is never traded for atmosphere. `System` follows the device but refuses a light canvas at night (02:00 is not a preference, it is a luminance injury).

---

## 6 · Do / Don't

**Do** build on the kit; **don't** restyle primitives per screen.
**Do** import `tokens.ts`; **don't** write `#efe6d1` in a component.
**Do** write empty and error states like sentences; **don't** ship blank panels or "Error 500".
**Do** use `Sheet` for mobile decisions; **don't** invent a second modal pattern.
**Do** label every meter and chart; **don't** show a number without its meaning.
**Do** keep the amber `SIM` discipline; **don't** let a simulated number touch a real count.
