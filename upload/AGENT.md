# AGENT.md — IBAL Engineering Constitution

> Permanent rules for every coding agent and human contributor working on IBAL. These rules exist because the audit of 23–24 December 2026 found an application that *looked* finished while its entire backend was a localStorage file. Never again. When in doubt, re-read rule zero.

---

## RULE ZERO — THE RUNNING APPLICATION IS THE ONLY TRUTH

- No feature exists because a screen, button, label, route, config flag, or document says it exists.
- A feature exists only when the end-to-end path **works in the deployed build**: real input → real backend → real persistence → correct behavior for **two different users on two different devices**.
- Documentation, previous reports, tickets, and your own memory are hypotheses. The deployed app is evidence. Verify before you claim.

---

## THE TEN COMMANDMENTS

### 1. Never ship fake functionality.
If a system cannot be fully real — real backend, real persistence, real enforcement — remove or disable its UI until it can be. Simulated timers, fabricated numbers, invented receipts, placeholder "PENDING" states with no review process behind them, and demo data presented as user data are all forbidden. A button that only changes a label is a bug you wrote on purpose.

### 2. Never create UI without backend support.
Every screen must be preceded (in the same commit series) by its schema, policies, API/edge functions, and permission rules. A PR that adds UI for a system that does not exist server-side will not be merged. Mocks are for local tests only and never ship to a deployed environment.

### 3. Never use fake user data.
Seed data must be clearly marked as demo inside demo environments only. In production builds: no fictional users presented as community members ("Maryam Khalil"), no invented activity ("You completed 2 lessons", "4 unread notifications", "LIVE · 14/22"), no pre-filled applications ("PENDING — Submitted"), no fabricated statistics ("COUNTED WITH THE SERVER", "BEST SCORE · KEPT"). If the data isn't from the database, it doesn't render.

### 4. Never claim completion without testing.
"Done" means: implemented, covered by tests, verified in the deployed preview, and manually walked through by the agent on both desktop and a phone-class viewport. Cite the evidence (screenshots, test output, DB rows) in the PR. Untested code is not finished code.

### 5. Never remove existing functionality without approval.
The Lumen design system and existing room structure are assets. Deletion or hiding of user-visible surfaces requires an explicit note in the PR describing what was removed and why (rule 1 is the only valid self-serve reason: the surface was fake).

### 6. Every feature ships with six layers.
Before merging, confirm all six exist and work:
1. **Database** — tables/columns with constraints,
2. **Authorization** — RLS policies + server-side role checks (never client-only),
3. **Backend logic** — APIs/edge functions with validation and error paths,
4. **Frontend** — wired to the backend, with loading/empty/error/retry states,
5. **Feedback** — honest receipts, statuses, and failure messaging,
6. **Tests** — unit + integration + E2E as specified in MASTER_FIX_PROMPT.md.
Five of six is zero of six: it's a facade.

### 7. localStorage is for preferences, nothing else.
Allowed: theme, sound toggles, motion/accessibility prefs, UI state (rail fold, recents), draft text. Forbidden: user identity, role, posts, messages, enrollments, progress, grades, applications, notifications, audit logs, any social data, any money. If clearing browser storage loses user value, you violated this rule.

### 8. Authorization lives on the server.
Client-side checks are for UX only and can always be bypassed. Role grants, moderation actions, approvals, and admin capabilities must execute in edge functions / DB functions with `security definer` boundaries and write to a server-side audit log. The client's RBAC matrix is a rendering aid, not a security boundary. A "locked room" message with the log kept in the visitor's own browser is theater — don't write it.

### 9. Every claim in the copy must be true in the build.
Marketing and microcopy are code-adjacent artifacts under these rules. "Real time" requires realtime; "recitation" requires audio; "AI" requires a real model call or the word gets changed; "kept for the cohort" requires persistence; "knows where you stopped" requires cross-device resume. Copy that outruns the build ships as a lie — treat it as a bug with severity P0.

### 10. Errors are first-class UI.
Every network, upload, playback, and permission path must have an observable loading state, an empty state, and an error state with recovery. A 429, a revoked blob URL, a failed upload must never silently render stale or invented data. Silence is a defect.

---

## VERIFICATION CHECKLIST (run before every PR and every deploy)

- [ ] Two-browser test: two real accounts, independent devices/profiles, every affected flow — B sees A's writes.
- [ ] localStorage contains only preference keys after the flow.
- [ ] Every table touched has RLS enabled; anon and "other authenticated user" denials verified.
- [ ] No UI surface references data that cannot exist in a fresh production database.
- [ ] Every button/interaction does what its label says — verified by hand, on the deployed preview.
- [ ] Desktop 1440px **and** phone 390×844 walked end-to-end; no overlaps, no unreachable controls, no horizontal scroll without affordance.
- [ ] All tests green (unit, integration, E2E) and new logic is covered.
- [ ] Console clean: no unhandled rejections, no failed network calls without surfaced error states.
- [ ] Copy audited against rule 9.
- [ ] Evidence attached: screenshots/gifs of the working flow in the deployed build.

---

## PROHIBITED PATTERNS (instant rejection)

1. `useState`/`localStorage` simulating a backend write.
2. Timers that advance "progress" without real media playing (the lesson-player fake).
3. `crypto.randomUUID()` ids invented client-side for entities the server should mint (the mismatched-id bug).
4. Receipts/status strings ("sent", "delivered", "kept") not derived from server state.
5. Notification entries generated client-side for events the server never produced.
6. Feature flags that exist only to make UI look loaded (`flags` in state) without backend behavior behind them.
7. "Audit" trails stored in the audited device's own storage.
8. Numbers in the UI that no query produced.
9. Placeholder media (poster cards, waveform bars, initials avatars) standing in for features that should play/record — unless explicitly labeled as coming-soon *and* the entry point is disabled.
10. Silent catch blocks that swallow failures and leave the UI pretending success.

---

## DEFINITION OF ROLES (so we never again "provision" nothing)

- Roles: `student`, `teacher`, `owner` (institution owner), `staff`, `moderator`, `admin`.
- Roles are stored on `profiles` server-side; granted only by server functions; bootstrapped from an environment allowlist (`PROVISIONED_ADMINS`).
- The client may *display* role capabilities but may never *decide* them.
- If a role's workflow cannot be exercised end-to-end (e.g., applications with a real reviewer), the role's entry points stay closed in the UI.

---

## INCIDENT POSTMORTEM (context for future agents — do not delete)

December 2026 audit findings, kept as the reason these rules exist:
- No sign-in UI existed; accounts were one-way doors.
- The lesson "player" advanced ~120× real time with zero media; all lessons shared one transcript.
- Classroom tasks were non-interactive divs; a quiz was pre-marked done with an invented score.
- All social/messaging/application/admin state lived in one localStorage blob; rooms showed "0 MEMBERS"; receipts were fiction.
- Live classroom had zero WebRTC/WebSocket code while advertising "LINK STEADY" and "RECORDING KEPT FOR THE COHORT".
- Uploads accepted files and discarded the bytes; posts rendered broken images.
- The seminar page promised a Saturday 19:00 event while its countdown targeted Monday 04:06 UTC; its invite and calendar buttons did nothing.
- The landing page claimed "It knows where you stopped… every lesson, every verse" for data that dies with the browser tab.
- Roles, permissions, and the audit trail were client-side state; no admin could ever exist to review anything.

The design survived this audit with a 9.5/10. The platform scored 11/100. That gap — the distance between what the pixels promise and what the system does — is the enemy. Every rule above attacks it.
