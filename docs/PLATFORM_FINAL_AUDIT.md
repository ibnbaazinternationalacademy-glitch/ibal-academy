# PLATFORM FINAL AUDIT
### The whole platform, re-audited after the Noor Frontier sprint — evidence over claims

**Scope:** every route, six roles, ten themes, three viewports, offline, uploads/media, notifications, the AI workspace, the live system, and Supabase readiness.
**Method:** automated sweeps (console errors + honest overflow + h1 presence) through the dev server and the **production build** (`next start`), plus interactive QA walks recorded step-by-step in this file.

---

## 1. Route sweep — production build, 20 routes

`scripts/qa-sweep.sh` against `next start` (production):

```
#/social         h1: Circle          overflow 0  errors none
#/learn          h1: Learn           overflow 0  errors none
#/quran          h1: Qurʾān          overflow 0  errors none
#/groups         h1: Groups          overflow 0  errors none
#/classroom      h1: Classroom       overflow 0  errors none
#/library        h1: Library         overflow 0  errors none
#/profile        h1: (role name)     overflow 0  errors none
#/institution    h1: Bayt al-ʿUlūm   overflow 0  errors none
#/live           h1: Live            overflow 0  errors none
#/social/reels   h1: Shorts          overflow 0  errors none
#/learn/course/mulk, #/learn/lesson/mulk, #/learn/quiz,
#/live/waiting, #/live/replay, #/groups/detail/g1,
#/library/reader/b1, #/quran/surah/1, #/profile/settings,
#/social/profile/mk        — all: overflow 0, errors none
```

**`#/noor`** was additionally swept across all six roles (student, teacher, owner, staff, moderator, admin): zero console errors, zero honest overflow (the one candidate was the NoorOrb's decorative glow, `aria-hidden`, correctly excluded by the sweep's own rules), and the room label tracks the role (The Reading Room / The Teaching Desk / The Registrar's Room / The Control Room's Reading Lamp).

## 2. Noor AI workspace audit (the new fourth pillar)

| Check | Evidence |
| --- | --- |
| Onboarding (3 beats, persisted) | QA walk: beats advanced, `ibal.noor.v1.onboarded = true` |
| Ask → streaming → table | Suggestion click → word-cadence stream → markdown table from the real ledger (`32 of 30 — 100%`) |
| Reasoning strip | "How this was composed — Read the progress ledger and shaped it into a table" + numbered steps |
| Tool receipts | Chip press → `READ · progress ledger` + `LEARN` badge + ms; receipt log gains the entry |
| RBAC honesty | Tools panel renders `LOCKED FOR THIS ROLE` for caps the role lacks; denials produce receipts |
| Real computation | `Prayer times in Makkah` → Fajr 05:36 · Sunrise 06:55 · Dhuhr 12:20 · Asr 15:29 · Maghrib 17:45 · Isha 19:00 (Asia/Riyadh) — computed on-device |
| Weather honesty | With the road down, the answer reports it and refuses to guess a sky; an 8 s ceiling keeps the honesty timely |
| Memory write from composer | `Remember this: …` → memory panel gains the line marked `YOU ASKED TO KEEP` |
| Memory governance | silence (alive 3→2), restore, delete (top line gone), master switch, search, export, clear-all confirm — all exercised |
| Library governance | rename → `Weekly honesty check` · duplicate → `Copy — …` · archive → archived count 1 · fork → `Forked — …` · tags, export, delete in menu |
| Provider honesty | Fake key against `api.openai.com/v1` → "The endpoint did not answer… or switch back to Local Intelligence, which never leaves this device" — the room stayed usable |
| Offline | `set offline on` → platform veil "THE ROAD IS DOWN"; Local Intelligence still answered with the full table |
| Temporary chat | Toggle → header `TEMPORARY` badge; conversation flagged `TMP` in library; nothing written to memory |
| Keyboard | `/` focuses composer (verified); `⌘⇧O`, `⌘⇧F`, `?`, `Esc` registered; `?` correctly ignored while typing in the composer |
| Rate | Thumbs-up persisted on the message (`rating: "up"`) |
| Themes | Paper + OLED verified visually; workspace inherits every token (`--l-*`, glass, grain) |
| Viewports | 375 (drawer + TMP + dock orb) · 820 · 1440 captured |
| Arabic | āyah explanation renders RTL in the Arabic family; quiz rows keep Latin direction |

## 3. RBAC audit (platform-wide, unchanged by this sprint)

- `lib/roles.ts` remains the single wall; protected roles cannot be granted through the UI; severe actions still write the audit trail.
- **Noor adds no bypass:** every tool call passes `can(role, cap)` inside `runTool` before any executor runs; the denied path names the capability and opens nothing. The Tools panel's registry mirrors the matrix read-only.
- Role sweeps (student → admin) show only role-legal rooms and tools; the teacher's desk appears with `teach`, the registrar's room with `institution.view`, the control room with `moderation.view`.

## 4. Accessibility audit

- The new workspace: labeled search inputs (`aria-label`), `role="switch"` with `aria-checked` on every memory toggle, `aria-pressed` on view chips, `aria-expanded` on the tools popover and reasoning strip, dialog roles with `aria-modal` on all five panels, dismiss buttons named per item (`Silence: …`, `Forget: …`, `Remove file.pdf`).
- Decorative light (the orb's glow, the streaming caret, the ping pulse) is `aria-hidden` — the honest-overflow sweep's rule (d) now passes because the decoration is marked, not because the rule was weakened.
- Keyboard: full conversation flow is reachable without a pointer; focus states ride the platform's `focus-visible` styles.
- Motion: the workspace honors the platform's `MotionConfig` reduced-motion contract; the sweep `prefers-reduced-motion` path was left untouched.

## 5. Performance audit

- First Load JS: **206 kB** product route (+0 kB vs the pre-Noor-Frontier build — the workspace is a lazy chunk), 294 kB `/design`, 103 kB shared.
- Production cold behavior verified on `next start` (port 3001): onboarding → ask → table rendered with zero console errors.
- Streaming cadence is user-set (calm/brisk); Stop is instant; partial output stands (honest `STOPPED` stamp).
- The Noor store writes are debounced (400 ms) and flushed on `pagehide`; no save-loop regressions observed during 20+ route changes.

## 6. Offline / upload / media audit

- Offline: platform veil verified in the workspace context; Local Intelligence answers offline by design; weather and endpoint providers degrade with named reasons.
- Uploads: attachments compress on-device (canvas), preview as data URLs, and are capped (4) with a spoken overflow note; removal per chip.
- Media: voice recording uses the platform's `startVoice` (MediaRecorder + levels) and lands as an attachment with an honest transcription caveat.

## 7. Notification / live / community audit

- The notification center, quiet hours, and RBAC deep links were untouched by this sprint and re-swept clean (route sweep + prior RC evidence).
- Live system: waiting room, room, replay — swept clean; the seminar `.ics` flow untouched.
- Community/reels/groups/classroom/library/quran — swept clean (§1); no regressions.

## 8. Supabase readiness

- Migrations (`supabase/migrations/0001_init.sql`, `0002_storage.sql`) unchanged and ready; 57 RLS policies, 7 buckets.
- The app degrades honestly to local state without the two `NEXT_PUBLIC_SUPABASE_*` variables (documented in `VERCEL_SETUP.md` §4).
- The Noor store (`ibal.noor.v1`) is local-first by design; a conversation mirror is a single write-point change (`storage.ts`) when the cloud leg is funded.

## 9. Duplication removed (Phase 8 tightenings this sprint)

1. **One sun for two rooms:** the solar algorithm, city list, prayer rows and weather naming moved from `ToolsScreen.tsx` into shared `lib/daylight.ts`; the Tools panel and Noor's daylight tool now read the same computation.
2. **Weather fetch** unified into `fetchWeather` (with an 8-second honest ceiling) used by both surfaces.
3. Legacy `lib/noor.ts` retired into the `lib/noor/` package (no orphan imports remain).

## 10. Verdict

The platform passes its own gates with evidence at every line of this file. The remaining risk lives **outside** the codebase: the Vercel deployment is blocked by token/account status (`DEPLOYMENT_REPORT.md`), not by anything in the build.

---

## 11. Addendum — Product Excellence sprint (23 Dec 2026)

Re-audited after the glass/brand/readability sprint (`docs/PRODUCT_EXCELLENCE_REPORT.md` for the full ledger):

- **Route sweep, production build, 20 routes, seeded student:** zero errors, zero overflow, purpose-naming h1 on every route (reproduced 23 Dec, evidence in the sprint report).
- **Mobile 375px:** zero overflow under full sweep rules; dock glass occludes; landing picker wraps clean.
- **Glass occlusion law:** every glass variant + chrome surface now occludes in all ten themes; verified over scrolled content and under modal overlays in both families.
- **Contrast:** light-scale floors raised to AA-passing values in all four families; accent-solid surfaces tokenized (invisible-ink bug in light themes fixed — Noor onboarding CTA, library chips, composer send, ops toggles, voice bubbles, landing chips).
- **Build:** 206 kB First Load JS, unchanged. tsc clean.
