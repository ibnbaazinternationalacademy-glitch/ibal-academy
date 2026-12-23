# PRODUCT EXCELLENCE RESEARCH
### How the world's best products make a first-time user *understand* — and what IBAL changes because of it

**Sprint:** Final Frontier Polish — Product Excellence
**Method:** Live web research (December 2026) + the platform's own evidence base (`PRODUCT_AUDIT_FINAL.md` 32 captures, `NOOR_FRONTIER_RESEARCH.md` 12 principles, `ECOSYSTEM_GROWTH_AUDIT.md`). Every principle below is *extracted, never copied* — each is mapped to a concrete IBAL decision, and every decision ships in this sprint or is explicitly listed as shipped-earlier.

---

## 1. What we studied

| Product | What we studied it for |
| --- | --- |
| Apple HIG | Clarity, deference to content, predictable navigation, legibility law |
| ChatGPT | One primary action per screen; history *is* navigation; quiet chrome |
| Notion | Sidebar as the single home of hierarchy; content is the interface |
| Discord | Onboarding as a guided checklist, not a form; the welcome screen as a "front porch" |
| Duolingo | Guided path, small wins celebrated, streaks as return motivation |
| Linear / Stripe | Calm density, keyboard-first, precision of state |
| SaaS onboarding research (2025–26) | Time-to-value in minutes, progressive disclosure, day-0 → day-7 sequencing |

Web sources consulted (opened December 2026):

1. "How to Test Discord Onboarding Before a Launch: A Six-Step Load Test for the Join Flow" — danieljeong.org — https://danieljeong.org/articles/how-to-test-discord-onboarding-before-a-launch-a-six-step-load-test-for-the-join-flow
2. "Discord Server Onboarding Setup Guide" — Facebook Answers / Discord support mirror — https://www.facebook.com/fb-answers/discord-server-onboarding-setup-guide
3. "Discord onboarding tasks" flow captures — PageFlows — https://pageflows.com/screens/d71aaaff-b1e9-4c45-98b5-6ea887e535f7
4. "A Comprehensive Introduction To Apple's Human Interface Guidelines" — InRhythm / Medium — https://medium.com/@GetInRhythm/a-comprehensive-introduction-to-apples-human-interface-guidelines-87ff859df36
5. "The Apple Human Interface Guideline That Every App Ignores" — Medium (SWLH) — https://medium.com/swlh/the-apple-human-interface-guideline-that-every-app-ignores-91fe24fcad32
6. "Notion's sidebar is a masterclass in balanced, functional UI design" — LinkedIn / understanding-user-experience — https://www.linkedin.com/top-content/user-experience/understanding-user-experience/key-elements-of-a-successful-user-interface
7. "How to Build an App Like Notion" — rocket.new — https://www.rocket.new/blog/how-to-build-an-app-like-notion-step-by-step-guide
8. "Best SaaS onboarding software in 2025" — ProductFruits — https://productfruits.com/blog/saas-onboarding-software
9. "SaaS Onboarding Process: A 30-Day Checklist" — PLGOS — https://www.plgos.com/blogs/saas-onboarding-process
10. Prior in-repo: `NOOR_FRONTIER_RESEARCH.md` (sources 1–7 there), `PRODUCT_AUDIT_FINAL.md`.

---

## 2. Navigation principles (extracted)

### N1 — Every screen answers "What should I do now?"
Apple HIG's first law is **clarity**: a screen's purpose must be graspable before a single scroll. ChatGPT does this with one composer and nothing else competing; Linear does it with one highlighted next action.

**IBAL decision (this sprint):** every primary screen carries (or already carries) a *first-move* — Home greets with "Continue where you stopped" on real ledger data; Live states whether to go live, join, or schedule; Learn marks the exact next lesson. The audit sweep in `PLATFORM_FINAL_AUDIT.md` re-verifies this per screen at three widths.

### N2 — Predictable chrome, honest labels
HIG: navigation stays in one place, labels are words not riddles, depth never exceeds three taps. Discord's dock and Notion's sidebar both put *structure* (not features) in the chrome.

**IBAL decision:** the rail is grouped by intention (already shipped in the shell: wing labels, tooltips when folded, ⌘B fold, aria-current). This sprint adds the missing layer: **role-specific entry hints** — each rail destination for each role gets a one-line "what lives here" description surfaced in Search (⌘K) results, so an unfamiliar icon is always one query away from an explanation.

### N3 — Progressive disclosure beats feature walls
Discord onboards by *tasks in a checklist*, revealed as the member needs them — never a wall of features. Notion hides everything behind the sidebar until a page asks for it.

**IBAL decision (shipped earlier, verified this sprint):** the 13-step First Light journey reveals one beat at a time; Home's "Your first week" path stages the first five minutes; advanced surfaces (Seminar desk, Institution console, Ops) appear only for the roles that own them via RBAC rails.

### N4 — The empty state is the onboarding
ChatGPT's empty conversation state is three starter cards. An empty screen must teach, not apologize.

**IBAL decision:** every screen's zero-data state pairs an explanation with the action that fills it (existing pattern in Library/Groups/Live; audited per-screen this sprint in `PLATFORM_FINAL_AUDIT.md`).

### N5 — Time-to-value is measured in minutes
SaaS onboarding research (sources 8–9): day-0 must reach first value inside one session; celebrate the first win; schedule day-1..7 follow-ups, not feature tours.

**IBAL decision (shipped earlier, hardened this sprint):** the journey ends with a shelf of three real items (course/short/live) so the first session already touches value; milestone recognition and streak celebration fire on *real* ledger multiples only; notifications are preference-gated at the door, never default-spam.

---

## 3. Landing & theme principles

### T1 — The canvas is chosen before the account
Nothing Phone / Apple / OpenAI landings commit to a look instantly; asking a stranger to read a dark page they dislike loses them before the story starts.

**IBAL decision (this sprint):** the landing gains a **pre-account theme picker** — five named lights (OLED Dark, Light, Warm Paper, Midnight, Purple) drawn from the *existing* ten-theme engine (no new system), applying live through `data-theme` with zero reload, zero flash, persisted through onboarding.

### T2 — Readability outranks aesthetics
HIG legibility law + the sprint's own directive: text never floats over noise.

**IBAL decision (this sprint):** glass gains an **occlusion floor** — a near-opaque theme-colored backing beneath the luminance gradient — so no text behind any glass panel can ever display through it, in any theme, on any platform. Veil and prism variants get their own floors. Nested blur stacks are reduced on phones (GPU tax) because the floor does the occlusion work.

### T3 — Motion carries intent, not decoration
Fast exits (120–160ms), crisp shifts (180–260ms), deliberate entrances (260–380ms); GPU-composited properties only; `prefers-reduced-motion` collapses travel.

**IBAL decision:** the token system (`--dur-instant/swift/glide/rise/cinematic`, `--ease-*`) already encodes this; the sweep verifies no large-container width/height/top/left animations and adds `tabular-nums` wherever numbers count (timers, XP, attendance, elapsed).

---

## 4. What we deliberately did NOT copy
- Discord's rules-screening wall (a gate before value) — IBAL's covenant is shown, not enforced as a barrier.
- Notion's density for its own sake — IBAL keeps the 60–75ch measure and generous air.
- ChatGPT's "upgrade" interstitials — IBAL never monetizes attention mid-flow.
- Apple's tab-bar sameness — IBAL's rail is role-shaped by design (a student's building differs from a teacher's studio) while keeping one architecture.
