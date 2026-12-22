# IBAL — Supabase Production Runbook

This runbook takes the IBAL Supabase foundation (migrations, seed, storage,
RLS) from zero to a verified production project.

Files in scope:

| File | Purpose |
|---|---|
| `supabase/migrations/0001_init.sql` | Full schema: 56 tables, RLS on every table, triggers, grants |
| `supabase/migrations/0002_storage.sql` | 9 storage buckets + object-level policies |
| `supabase/seed.sql` | Idempotent **demo** seed (flags, achievements, institutions, courses, lessons, library) |
| `supabase/config.toml` | Local dev config (`project_id = "ibal"`, email confirmations on) |
| `.env.example` | Client + server env contract |

---

## 1. Role elevation security model (read this first)

IBAL has six roles: `student`, `teacher`, `owner`, `staff`, `moderator`, `admin`
(see `lib/roles.ts` — the SQL `has_cap()` helper mirrors that capability matrix).

**The law of the platform, enforced in the database:**

1. **Self-signup is always `student`.** A trigger on `auth.users`
   (`trg_on_auth_user_created` → `handle_new_user()`) inserts a `profiles` row
   with `role='student'`. The same table is guarded by
   `trg_profiles_guard`, which **raises an exception** on any attempt by a
   non-admin to change `role`, `status`, or `verified`. A user literally
   cannot UPDATE themselves to `moderator` — the write is rejected, not filtered.
2. **`teacher` / `owner` are earned, never claimed.** A user submits an
   `applications` row (`kind = 'teacher' | 'institution' | 'staff'`). The
   trigger `trg_applications_force_pending` forces `status='pending'` on user
   inserts and nulls any review fields. Only an **admin** (or the relevant
   institution **owner** for institution-linked applications) can flip it to
   `approved` / `declined` — every status change stamps
   `reviewed_by`/`reviewed_at` and writes an **audit_log** row in the same
   transaction (`trg_applications_review` → `write_audit()`).
3. **`admin` is provisioned manually** via SQL run as `postgres` / `service_role`
   (SQL Editor or `psql`). It is **never** granted from any UI. The guard
   trigger explicitly whitelists `service_role`, `postgres`, `supabase_admin`
   callers (it checks `current_user`, which is why the guard runs as SECURITY
   INVOKER), so this snippet is the sanctioned path:

   ```sql
   -- Provision the first (or any) admin. Run as postgres in the SQL Editor,
   -- or via psql with DATABASE_URL. The user must have signed up first so
   -- the profiles row exists (auto-created by the auth.users trigger).
   update public.profiles
      set role     = 'admin',
          verified = true,
          status   = 'active'
    where id = (select id from auth.users where email = 'founder@ibal.app');

   -- Record the provisioning act in the audit log:
   select public.write_audit(
     'platform.admin_provisioned',
     (select id::text from auth.users where email = 'founder@ibal.app'),
     'profile',
     '{"via":"sql_runbook"}'
   );
   ```

   Revoking an admin is the same statement with `role = 'student'` (or
   `'moderator'`). Keep the list of admins in `audit_log` for traceability.

4. **`moderator`** is granted by an existing admin using the same UPDATE path
   (the guard allows admins), e.g. after reviewing a `mod_reports` history:

   ```sql
   update public.profiles set role = 'moderator'
    where id = (select id from auth.users where email = 'mod1@ibal.app');
   ```

5. **`service_role` bypasses RLS entirely** (Supabase grants it `bypassrls`)
   and is also whitelisted by the guards. Server code uses it for system
   writes: notifications insert, audit writes, message deletion (messages are
   user-immutable), storage jobs.

---

## 2. Prerequisites

- Supabase CLI ≥ 1.150 (`brew install supabase/tap/supabase` or equivalent)
- Node 18+, and this repo checked out
- A Supabase account with quota for a new project
- `psql` (Postgres 15 client) for the verification matrix

---

## 3. Create the project

1. Dashboard → **New project** → name `ibal-prod`, region closest to users.
2. Save the database password (used in `DATABASE_URL`).
3. Note the **project ref** (`abcdefg.supabase.co`) and API keys
   (Settings → API): `anon` (public) and `service_role` (server only).

---

## 4. Link the CLI and push migrations

```bash
cd /home/z/my-project

supabase login
supabase link --project-ref <PROJECT_REF>

# Dry-run first: review what will be applied
supabase db push --dry-run

# Apply 0001_init.sql and 0002_storage.sql in order
supabase db push
```

`supabase db push` runs each migration inside a transaction; `0001_init.sql`
creates all tables/functions/policies atomically, then `0002_storage.sql`
creates buckets and storage policies.

**Fallback (rare, hosted-only):** if `CREATE TRIGGER ... ON auth.users` is
refused by permissions on a given hosting configuration, create the
auto-profile trigger from the Dashboard SQL editor (runs as `postgres`) or via
a database webhook; everything else in the migration is unaffected.

Verify objects exist:

```bash
psql "$DATABASE_URL" -c "
  select count(*) as tables      from pg_tables where schemaname = 'public';
  select count(*) as rls_enabled from pg_tables where schemaname = 'public' and rowsecurity;
  select count(*) as policies    from pg_policies where schemaname = 'public';
  select count(*) as buckets     from storage.buckets;
"
-- expected: 56 / 56 / ~135 / 9
```

---

## 5. Storage buckets

`0002_storage.sql` creates and configures the buckets idempotently
(`ON CONFLICT (id) DO NOTHING`) — no dashboard clicking needed.

| Bucket | Public | Size limit | Read policy | Write policy | Path convention |
|---|---|---|---|---|---|
| `avatars` | ✅ | 2 MiB | everyone | owner only (`{uid}/…`) | `{uid}/{file}` |
| `chat-media` | ❌ | 25 MiB | conversation members | member, prefix = own uid | `{uid}/{conversation-id}/{file}` |
| `voice-notes` | ❌ | 10 MiB | conversation members | member, prefix = own uid | `{uid}/{conversation-id}/{file}` |
| `lesson-videos` | ❌ | 2 GiB | enrolled / course teacher / admin | course teacher / admin | `{course-id}/{lesson-n}/{file}` |
| `replays` | ❌ | 2 GiB | registrant / enrollee / host / admin | session host / admin | `{session-id}/{file}` |
| `live-recordings` | ❌ | 5 GiB | **service_role only** (no user policies) | service_role only | `{session-id}/{file}` |
| `library-documents` | ❌ | 50 MiB | any authenticated | teacher/admin, prefix = own uid | `{uid}/{file}` |
| `group-resources` | ❌ | 50 MiB | group members | member, prefix = own uid | `{uid}/{group-id}/{file}` |
| `institution-documents` | ❌ | 50 MiB | admin | admin | `{institution-id}/{file}` |

**Convention:** the *first path segment* is the authorization id. Upload code
must name objects accordingly (e.g. `supabase.storage.from('chat-media')
.upload(`${userId}/${conversationId}/${filename}`, …)`); the policies parse
`storage.foldername(name)` and authorize against IBAL helper functions
(`is_conversation_member`, `is_enrolled`, `is_group_member`, …).

---

## 6. Auth configuration

Dashboard → **Authentication**:

- **Providers → Email**: enabled; **Confirm email** = ON (matches
  `enable_confirmations = true` in `config.toml`). Magic links enabled.
- **URL configuration**:
  - Site URL: `https://app.yourdomain.com` (prod) / `http://localhost:3000` (dev)
  - Redirect allow-list: `https://app.yourdomain.com/auth/callback`,
    `https://app.yourdomain.com/login`
- **SMTP**: set a custom provider (Resend/Postmark/SES) — the built-in SMTP
  is rate-limited and for dev only.
- **OAuth placeholders** (enable when ready; callback is always
  `https://<PROJECT_REF>.supabase.co/auth/v1/callback`):
  - Google: client id/secret from Google Cloud console
  - GitHub / Apple / Twitter: same pattern
  - Until configured, leave them disabled — signup is email + magic link.

Every confirmed signup lands as `role='student'` automatically (trigger).
Moderators/teachers/owners/admins are created **only** via the elevation
process in §1 — there is no role field in any signup UI payload.

---

## 7. Seed (demo data)

```bash
# Local development — resets DB, replays migrations + seed:
supabase db reset

# Production (OPTIONAL — demo content!):
psql "$DATABASE_URL" -f supabase/seed.sql
```

The seed is idempotent (fixed UUID literals + `ON CONFLICT DO NOTHING` +
`NOT EXISTS` guards) and re-runnable. It inserts:

- 4 feature flags (`social.reels`, `live.polls`, `live.qa`, `growth.invite`)
- 8 achievements
- 5 demo users (admin / 2 teachers / institution owner / student;
  password `IbalDemo!2024`) with profiles auto-created by the trigger
- 4 verified institutions (Bayt al-Ulum, Madrasat al-Noor, Dar al-Hadith,
  Markaz al-Tajweed) + memberships
- 1 pending teacher application (demo of the approval workflow)
- 8 courses (Tajweed al-Mulk, Fiqh al-Ibadat, Seerah, Nahw, Tafsir Juz Amma,
  Riyad us-Saliheen, Aqidah Tahawiyyah, Hifz Lab)
- 5 lessons for course 1 + 6 library items + small student extras

**For a real production launch, skip the seed** (it's demo content with
`@ibal.demo` emails) or run only the flag/achievement blocks.

---

## 8. RLS verification test matrix (QA)

Run with `psql "$DATABASE_URL"` (or the SQL editor, which runs as `postgres`).
Replace `<UID_A>` / `<UID_B>` with two real `profiles.id` values (e.g. the
seeded student `11111111-1111-4111-8111-111111111105` and teacher
`11111111-1111-4111-8111-111111111102`), and `<CONV_X>` with a conversation
A is **not** a member of.

### 8.1 Impersonation harness

RLS is evaluated for the `authenticated` role with a JWT claim context.
Emulate it in psql (each block must be wrapped in a transaction; `set_config`
with `is_local = true` auto-expires at `ROLLBACK`):

```sql
BEGIN;
  SELECT set_config('role', 'authenticated', true);
  SELECT set_config('request.jwt.claim.sub', '<UID_A>', true);
  SELECT set_config('request.jwt.claims',
    json_build_object('sub','<UID_A>','role','authenticated')::text, true);

  -- ... run one test from the matrix below ...

ROLLBACK;
```

> If `set_config('role', …)` reports a permission error in your environment,
> use `SET LOCAL ROLE authenticated;` instead (equivalent).

### 8.2 The matrix

| # | As | Statement | Expected outcome |
|---|----|-----------|------------------|
| T1 | student A | `update public.profiles set role='admin' where id='<UID_A>';` | **ERROR** `IBAL profiles: role, status and verified are protected…` (guard trigger, not RLS) |
| T2 | student A | `update public.profiles set verified=true where id='<UID_A>';` | **ERROR** — same protected-columns exception |
| T3 | student A | `update public.profiles set status='active', intention='x' where id='<UID_A>';` | **OK** — non-privileged profile fields update fine |
| T4 | student A | `select count(*) from public.saved_items where user_id <> '<UID_A>';` | **0 rows** (RLS own-rows-only; no error) |
| T5 | student A | `select count(*) from public.user_notes where user_id <> '<UID_A>';` | **0 rows** |
| T6 | student A | `select count(*) from public.enrollments where user_id <> '<UID_A>';` | **0 rows** |
| T7 | student A | `select count(*) from public.notifications where user_id <> '<UID_A>';` | **0 rows** |
| T8 | student A | `select count(*) from public.audit_log;` | **0 rows** — grant exists, but RLS policy requires `is_moderator()` |
| T9 | student A | `update public.audit_log set action='x';` | **ERROR** `permission denied for table audit_log` (INSERT/UPDATE/DELETE revoked from `authenticated`) |
| T10 | student A | `insert into public.audit_log (action) values ('hack');` | **ERROR** `permission denied for table audit_log` |
| T11 | student A | `insert into public.notifications (user_id, title) values ('<UID_A>', 'spoof');` | **ERROR** `new row violates row-level security policy for table "notifications"` (no INSERT policy for users) |
| T12 | student A | `insert into public.courses (slug, title, teacher_id) values ('hack','Hack','<UID_A>');` | **ERROR** `new row violates row-level security policy for table "courses"` (no `teach` capability) |
| T13 | student A | `insert into public.applications (applicant_id, kind) values ('<UID_A>','teacher') returning status, reviewed_by;` | **OK**, returns `pending \| null` — status forced by trigger even if client tries `'approved'` |
| T14 | student A | `update public.applications set status='approved' where applicant_id='<UID_A>';` | **ERROR** RLS violation (only admin / institution owner can review) |
| T15 | student A | `insert into public.messages (conversation_id, sender_id, kind, body) values ('<CONV_X>','<UID_A>','text','hi');` | **ERROR** RLS violation (not a conversation member) |
| T16 | student A | `select count(*) from public.messages where conversation_id='<CONV_X>';` | **0 rows** |
| T17 | student A | `insert into public.live_sessions (host_id, title, room, starts_at) values ('<UID_A>','x','room-hack',now());` | **ERROR** RLS violation (no `host.live` capability) |
| T18 | student A | `update public.messages set body='edited' where id=(select id from public.messages limit 1);` | **ERROR** `IBAL messages: immutable — only pinned, read_at and delivered_at may change` (if the row is in a conversation A is in; otherwise 0 rows via RLS) |
| T19 | teacher B | repeat T12 | **OK** — teacher creates a course they own |
| T20 | teacher B | repeat T17 | **OK** — teacher hosts a live session |
| T21 | teacher B | `update public.courses set title='Hacked' where teacher_id='<UID_A>';` | **0 rows updated** — cannot touch another teacher's course (no rows pass `USING`) |
| T22 | student A | `select count(*) from public.lessons;` | **0 rows** until A enrolls (lessons require enrollment / teacher / admin) |
| T23 | student A (after enrolling) | `select count(*) from public.lessons;` | **> 0** — enrolled students see lesson rows |
| T24 | admin (UID of `…1101`) | `select count(*) from public.audit_log;` | **> 0** once any audit row exists (application reviews, `write_audit` calls) |
| T25 | admin | `update public.profiles set role='teacher' where id='<UID_A>';` | **OK** — admins may elevate (guarded columns) |
| T26 | student A | `insert into public.mod_reports (kind, reporter_id, what) values ('post','<UID_A>','spam in a post');` | **OK** |
| T27 | student A | `select count(*) from public.mod_reports;` | **1** — reporter sees own report; others' rows are invisible |
| T28 | student A | `update public.notifications set title='x' where user_id='<UID_A>';` | **ERROR** `IBAL notifications: only read_at may be updated by users` |
| T29 | student A | `update public.notifications set read_at=now() where user_id='<UID_A>';` | **OK** |
| T30 | student A | `select public.write_audit('qa.smoke','t1','test','{"ok":true}');` then `select count(*) from public.audit_log;` | RPC **OK** (SECURITY DEFINER), but count still **0** — students can write audit rows via RPC yet never read them |

### 8.3 Positive path smoke test after seed

```sql
BEGIN;
  SELECT set_config('role', 'authenticated', true);
  SELECT set_config('request.jwt.claims',
    '{"sub":"11111111-1111-4111-8111-111111111105","role":"authenticated"}', true);

  select count(*) from public.courses;        -- expect 8
  select count(*) from public.lessons;        -- expect 5 (Talib is enrolled in course 1)
  select count(*) from public.institutions;   -- expect 4
  select count(*) from public.feature_flags;  -- expect 4
  select count(*) from public.achievements;   -- expect 8
  select role from public.profiles
   where id = '11111111-1111-4111-8111-111111111105';  -- expect 'student'
ROLLBACK;
```

### 8.4 Signup auto-profile test

```sql
-- After a fresh signup through the app (or a test insert into auth.users):
select role, status, verified from public.profiles
 where id = (select id from auth.users where email = 'newcomer@test.dev');
-- expect: student | active | false
```

---

## 9. Connect the application

1. Copy `.env.example` → `.env.local`; fill:
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (client)
   - `SUPABASE_SERVICE_ROLE_KEY` — **server-only**. Never prefix with
     `NEXT_PUBLIC_`; never import into client components. It bypasses all RLS.
   - `DATABASE_URL` — server ops/migrations/psql only.
2. The app migrates from localStorage to Supabase client-by-client:
   auth via `@supabase/ssr` (email + magic link), then reads/writes hit the
   RLS-guarded tables. The DB role/status fields are authoritative —
   `lib/roles.ts` capabilities map 1:1 onto `has_cap()`.
3. Server-side operations that intentionally use the service key:
   notifications insert, audit writes outside user actions, live-recording
   upload to `live-recordings`, message system events, moderation removals.

---

## 10. Deploy checklist

- [ ] `supabase db push` applied cleanly (0001, 0002); counts verified per §4
- [ ] 9 buckets present; upload smoke test for `avatars` (public URL works)
- [ ] Email provider configured; confirmation email delivered; magic link works
- [ ] OAuth providers disabled until creds exist (no half-configured login)
- [ ] First admin provisioned via §1 snippet; `audit_log` shows the act
- [ ] RLS matrix §8 executed and recorded (all 30 tests match expectations)
- [ ] Demo seed only if accepted; otherwise production starts clean
- [ ] `.env.local` on hosts; service key present **only** in server envs
- [ ] Backups/PITR enabled (Dashboard → Database → Backups)
- [ ] Branch protection: no direct `db push` to prod without review
- [ ] Advisor/security scan clean: `supabase db lint` + Dashboard Advisors
- [ ] Monitor: slow queries + RLS-denied error rates in Log Explorer

## 11. Operational notes

- **RLS is deny-by-default**: every table has RLS enabled with explicit
  policies; `service_role` bypasses RLS but not grants.
- **audit_log is append-only**: `INSERT`/`UPDATE`/`DELETE` revoked from
  `authenticated` and `anon`; users only write through
  `public.write_audit(action, target, target_type, detail)` or trusted
  triggers; moderators/admins read.
- **Messages are immutable**: users can change only `pinned` (creator/admin),
  `read_at`, `delivered_at`; deletion is service_role only.
- **Naming deviations from the spec** (Postgres reserved words):
  `audit_log.at_time` (spec `at`), `user_notes.body` (spec `text`),
  `memorization_items.verse_range` (spec `range`).
- No `FORCE ROW LEVEL SECURITY` on tables: the migration/seed owner
  (`postgres`) must be able to load data; end users are always `authenticated`.
