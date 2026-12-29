# IBAL TRANSFORMATION — IMPLEMENTATION TRACKER

**Branch:** `transformation/v3` (from `transformation/v2` @ `bdabc05`)
**Sprint opened:** 29 December 2026
**Production at sprint start:** `00ff86e` on `ibal-academy.vercel.app` (v2 tip `bdabc05` is 2 commits ahead of production — `27d2372`, `bdabc05` undeployed)

---

## PHASE 0 — RECONCILIATION AND ENGINEERING BASELINE

### Git / deployment state (established, verified)

| Item | State |
|---|---|
| Local HEAD (fresh clone) | `transformation/v2` @ `bdabc05` |
| Remote state | `origin/main` = `613ff08` (10 commits behind), `origin/transformation/v2` = `bdabc05` |
| Production deployment | `00ff86e` (2026-12-26 20:02 UTC, per audit + served `ibal:build-commit` marker) |
| Reconciliation | `main` fast-forwarded to `bdabc05` (v2 contains all of main's history — no work lost); working branch `transformation/v3` created |
| Uncommitted files | none (fresh clone); the corrupted local clone `/home/z/my-project/ibal` (bad object HEAD, stale 24 Dec tree) is retired — all work happens in `/home/z/my-project/ibal-fresh` |

### Production database schema (established 29 Dec, verified live)

- 64 public tables, **64/64 RLS enabled**; 49 SECURITY DEFINER RPCs
- Privilege helpers already live: `auth_uid()`, `profile_role()`, `is_admin()` (SECURITY DEFINER, checks caller's profile role = admin), `is_privileged_caller()` (= service_role ∨ postgres ∨ is_admin)
- Migrations applied by direct SQL historically — **no `supabase_migrations` ledger exists**; the schema is verified by catalog inspection, not by a migrations table
- Live counts at baseline: profiles 11 (admin 1, teacher 1, student 9) · auth.users 11 · courses 0 · lessons 0 · enrollments 0 · certificates 0 · messages 0 · posts 2 · reels 3 · groups 0 · knowledge_sources 0 · content_reports 0
- Backup taken before any change: `/home/z/my-project/.secrets/prod-backup-20261229-140123.json` (114 rows / 64 tables, mode 600)

### Security & operational findings — resolved this sprint (Phase 0 gate)

| Audit ID | Action taken | Status |
|---|---|---|
| **D-1** (HIGH) mailer_autoconfirm=true | `PATCH /config/auth` → `mailer_autoconfirm=false` (verified by readback). Client `lib/auth.ts` already handles `needsEmailConfirm`; email-confirmation UX completed in Batch 1. Known limit: Supabase built-in SMTP = 2 emails/hour — branded SMTP remains open (operator decision). | **CLOSED** |
| **D-2** (HIGH) committed credentials | 1) Broadcaster/owner password **rotated** via bcrypt (`auth.users.encrypted_password`), new credentials stored only in sandbox vault `scripts/vault_broadcast.env` (mode 600, never printed); sign-in with the new password verified live. Old password is dead — its git-history exposure is now moot. 2) `scripts/settings_prefs_probe.py` now requires `HOST_EMAIL`/`HOST_PASS` env (fail-fast). 3) `scripts/e2e_academy_probe.mjs` no longer ships fallback QA credentials (env-only). 4) `hostile_*.py` throwaway-account passwords now random per run (`secrets.token_urlsafe`). QA probe accounts verified absent from production (count 0). | **CLOSED** |
| **D-3** (MED) no server-side elevation path | Planned: migration 0016 — admin RPCs (`admin_set_role`, `admin_review_application`, admin RLS) guarded by `is_admin()` + audit_log writes; Admin workspace (Phase 11) built on them. Owner account already holds `role=admin` — bootstrap exists. | **Batch 5** |
| **D-5** (MED) /api/translate unmetered | Per-IP budget (20 calls / 10 min, same law as /api/turn) added **before** any engine is configured; 429 + retry-after. | **CLOSED** |
| CI | `.github/workflows/ci.yml` — tsc + lint + vitest + build on every push/PR to `main`/`transformation/**`; never deploys. | **CLOSED (file)** |
| Error monitoring | No Sentry account/DSN can be created from the sandbox — documented as an operator task in the final report (not silently skipped). | **OPEN (operator)** |
| Backups | Verified backup path exists (`scripts/prod_backup.py`); a fresh verified backup taken this sprint. Restore drill remains an operator task (needs dashboard access). | **PARTIAL** |

### Baseline screenshots

`screenshots/ibal-transformation/baseline/` — captured from the running dev server before any transformation work (see Phase 18 for the full gallery plan).

---

## THE TRANSFORMATION — BATCH PLAN

Each batch: implement → connect backend → test (tsc/lint/vitest/e2e) → screenshots → commit → update this file.

- **Batch 1 (Phases 1–2):** Design system formalization (`lib/design/`, `docs/DESIGN_SYSTEM.md`, extended `components/ui/`) + the reimagined role-aware dashboard.
- **Batch 2 (Phases 3–4):** Learning ecosystem completion + full 114-surah Qurʾān from verified sources (Tanzil/alquran.cloud, attributed; nothing fabricated).
- **Batch 3 (Phases 5–8):** Live discovery + honest-scale surfaces; Noor knowledge-source grounding; group threads wired; messaging completion.
- **Batch 4 (Phases 9–10):** Marketplace (no simulated payments) + Teacher/Creator Studio.
- **Batch 5 (Phases 11–13):** Migration 0016 (admin/elevation RPCs), Admin workspace, Wallet ledger architecture, identity/roles completion.
- **Batch 6 (Phases 14–17):** Unified search, navigation, additional capabilities, mobile/desktop excellence.
- **Batch 7 (Phases 18–20):** Full screenshot gallery, visual QA report, quality gates, final report + exact commit.

## RULES OF THE SPRINT (held from start to finish)

1. Real persistence over mockups; no dead buttons; honesty labels preserved (SIM stays host-only and amber; counts never inflated).
2. No destructive production change; migrations additive, applied with backup first; client-before-migration ordering.
3. No secrets in the repo, the bundle, or the report.
4. Every claim in the final report traces to a test, probe, or screenshot that actually ran.

---

## SESSION CHECKPOINT

**Last completed:** Phase 0 (reconciliation, backup, D-1, D-2, D-5, CI file, tracker) — commit: see git log.
**Next:** Batch 1 — design system + dashboard.
**Environment facts for the next session:** dev server `npm run dev` (port 3000, detached via `setsid nohup`, log `/tmp/ibal-dev.log`); `.env.local` written (anon key + TURN vars, git-ignored); preview check `node skills/fullstack-dev/scripts/preview-check.mjs --log /tmp/ibal-dev.log`; Supabase management token in `scripts/vault_turn.env` (`SB`); broadcaster credentials in `scripts/vault_broadcast.env`; audit doc at `download/IBAL_COMPLETE_PLATFORM_AUDIT.md`.
