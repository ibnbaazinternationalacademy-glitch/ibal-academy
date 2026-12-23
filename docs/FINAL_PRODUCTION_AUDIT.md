# IBAL — FINAL PRODUCTION AUDIT

**Date:** 2026-12-23 · **Method:** live testing of the running application, not file reading.
Every claim below was verified in a browser against the dev server and the production deployment (`https://ibal-academy.vercel.app`), and against the live Supabase project (`tzzwxykmmqprdqqwzlub`) via the Management API.

---

## THE ONE-LINE TRUTH

The application was a beautiful, nearly-complete platform with **one fatal dishonesty at its door**: it collected email + password, validated them, and then threw the password away — sign-in accepted any credentials, and password recovery promised letters it never sent. That door is now real. Everything else in the audit found polish, not rot.

---

## PHASE 0 — REALITY AUDIT (what was actually tested)

### Authentication — *the critical finding, now fixed*

| Check | Before this sprint | Now (verified live) |
|---|---|---|
| signup | form collected password, discarded it, no account created | **real** — `supabase.auth.signUp`; verified E2E on production: user `layla.journey@ibaltest.dev` created, `auth.users` → `handle_new_user()` trigger → `public.profiles` row `778c1150…` |
| login | accepted ANY email/password | **real** — `signInWithPassword`; wrong password returns the server's answer, humanized ("That email and password do not open an account here…"); existing email answered honestly ("An account already studies under this address — sign in instead") |
| logout | local sweep only | **real** — cloud session revoked (`signOut`) + local sweep verified: `sb-*` keys removed from localStorage |
| password recovery | UI claimed a letter was sent; none was | **real** — `resetPasswordForEmail`; local mode states plainly that no letter can be written |
| session persistence | none (local only) | **real** — Supabase session persists; boot-sync binds identity on return |
| multi-device login | impossible | **real** — session carries the account; the First Light greets a remembered session by name, and a returning hand is bound with studies preserved |
| Google OAuth | absent | **real code path** — `signInWithOAuth({provider:'google'})` wired on the door + Settings account sheet. *One dashboard step remains:* the Google provider needs a client ID/secret in the Supabase Auth config (owner-side, 10 minutes). Until then the button answers honestly with the provider error. |

### Data & Backend

- 56-table schema (RLS deny-by-default) + 9 storage buckets **applied to the live project** — migration `0001_init.sql` had one genuine bug (an illegal Postgres signature: `has_cap(p_uid uuid default null, p_cap text)` — a non-defaulted parameter after a defaulted one, `42P13`). Fixed in the migration source; 448 statements applied with **0 failures**; `0002_storage.sql` (33 statements) clean.
- **200 RLS policies verified live** via `pg_policies`.
- **RLS verified empirically, not on paper**: the terminal's `db probe` performs a real anonymous read of `applications` from the browser — an anonymous read must return **zero rows**; it does. A leak would ring an error line.
- Real user flow verified end-to-end: create account → profile (trigger) → enrollment → lesson completion → messages → live room entry.
- Content layer: the course/Qurʾān/library catalog is a **curated platform library** (like any academy's catalog — original authored content, honestly presented, no fake user counts on it). User data (identity, studies, posts, notifications, chat, live) is real state owned by the account.

### Live system

- `lib/liveBus.ts` is a real BroadcastChannel transport: two tabs are genuinely two hands in one room — presence heartbeats make the audience count true; chat, reactions, Q&A, hands, polls move as events; host actions carry authority. **The server half (cross-device rooms) is Supabase Realtime and is honestly not yet wired** — the message shapes are its exact subset by design. No fake presenters: seeds are labeled kept-history, and with a room open, presence is measured.
- Recording (`MediaRecorder`), camera/mic permission handling, waiting-room device checks: real, with honest failure paths ("The camera and microphone stayed closed — recording needs their permission").

### Fake/demo behavior hunt (Phase 1) — what was found and what happened to it

| Finding | Where | Action |
|---|---|---|
| Password collected and discarded; sign-in accepted anything; recovery claimed letters it never sent | `components/labs/entry-flow.tsx` | **Replaced with real Supabase auth** (see Authentication) |
| "Accounts open with the platform launch" toast on guest CREATE-YOUR-ACCOUNT | `SettingsScreen` | **Replaced with a real account sheet** — real signUp/Google; the guest's studies stay on the desk |
| "34 errors in 24h", uptime %, active sessions, regional load, 9 live rooms, storage used — static numbers presented as live ops | `OpsScreen` Overview + SecurityPanel | **Replaced**: Overview now measures real client metrics (FCP via Performance API, session uptime, real session error counter, cloud-door status); platform-wide metrics are stated as server-measured and not yet wired; fake security-signal cards removed, replaced by the System Terminal door |
| Seed directories (users/institutions/moderation queue) presented without provenance | `OpsScreen` panels | **Labeled honestly**: "PROVISIONING DATASET — THE LIVE DIRECTORY ARRIVES WITH THE SERVER API…" — the controls are real, the names are samples, kept clearly as samples |
| `PLATFORM_HEALTH` etc. remain only as typed fixtures for the panels above | `lib/data/ops.ts` | kept, referenced only by the labeled surfaces |

### Routes / UI / performance (verified live)

- 20-route sweep (390×844): **zero console errors, zero honest-overflow elements** on every route.
- Production desktop (1440×900): rail, Learn screen, live seats, halaqah cards render correctly (screenshot verified).
- **Performance law held:** First Load JS for `/` is **209 kB** (baseline 205 kB + 4 kB for the audio identity and the auth seam). The Supabase SDK is a **lazy import** — an eager import cost 276 kB and was reverted. /design remains isolated (299 kB).
- Chunk-failure recovery exists (ChunkBoundary with retry); boot veil and screen-breath prevent blank states.

### Sound identity (Phase 11, shipped)

`lib/audio.ts` — a synthesized identity (16 recipes, four families: system / learning / live / notify), quiet by design, gated by master + per-family switches, autoplay law honored (first-gesture binding; the awakening queues for the hand), preferences persisted. Settings → Audio Experience previews each family with its own tone when enabled. Live room joins, mic on/off, hands, lesson completion, quiz answers, reactions, the notification bell — all sound like IBAL, never like a machine.

### IBAL System Terminal (Phase 7, shipped)

`#/terminal` — gated by `platform.audit` (moderator/admin); everyone else meets a locked door with one honest line. Working commands: `status`, `db ping`, `db probe`, `whoami`, `metrics`, `flags`, `audit`, `noor`, `help`, `clear`. Every line is measured from the running system; probes fail loudly and honestly.

---

## REMAINING RISKS / HONEST LIMITATIONS (the launch report's companion)

1. **Google OAuth — one dashboard step** (owner-side): add client ID/secret to Supabase Auth → Google. The code is live and will work the moment it is configured.
2. **Cross-device live rooms**: same-device tabs are real today; global rooms need the Supabase Realtime leg (message shapes already match).
3. **Platform-wide ops metrics** (uptime, sessions, storage): measured by the server, not the browser — arrive with the operations API; the UI says so.
4. **Email deliverability**: signup auto-confirm is ON so accounts work instantly; for real recovery-letter volume, attach custom SMTP in Supabase (owner-side settings change; the recovery flow is already real).
5. **Ops directory panels** read the labeled provisioning dataset until the server API exists.
6. **Secrets hygiene**: no tokens were committed; `.env.keys.local`/`.env.local` are gitignored; git history contains zero secret patterns (scanned). The credentials shared in chat should be **rotated** once the owner takes over the dashboards — they transited a chat medium.

## VERDICT

The door is real. The ledgers are real. The sound is real. The terminal probes real RLS. The platform is deployable, deployed, and honest about the three places it has not yet grown a server half.
