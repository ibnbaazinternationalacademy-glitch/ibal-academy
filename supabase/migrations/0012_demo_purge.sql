-- ============================================================================
-- 0012_demo_purge.sql — the honest start: demo and probe data leaves.
--
-- WHAT WAS WRONG (user directive + Legacy Audit S-12):
--   The platform launched with demo/seeded identities (admin@ibal.demo,
--   maryam@ibal.demo, … password IbalDemo!2024) and accumulated QA/probe
--   accounts from test scripts (ibalqa.teacher1224, ibalqa.student1224,
--   the audit's own account). Demo data presented as platform data violates
--   the app's own honesty law, and committed QA credentials are live
--   accounts.
--
-- WHAT THIS DOES:
--   Deletes every row owned by the known demo and probe identities, then
--   the identities themselves. Real users (the team, the malam, real
--   students) are untouched — the deletion is scoped to an explicit email
--   list, never a blanket wipe.
--
-- SAFETY:
--   * Reversible in spirit, not in bytes: before applying, take a verified
--     backup (see RELEASE_PLAN.md — pg_dump). This migration is the last
--     in the series and must be reviewed by the owner before running.
--   * It is idempotent: running it twice deletes nothing more.
--   * It only deletes accounts that still exist; any already-swept probe
--     account is a no-op.
-- ============================================================================

-- the identities whose presence is demo or probe residue — the explicit
-- list, extended as testing practices mature. Real hands are never here.
do $$
declare
  demo_emails text[] := array[
    'admin@ibal.demo',
    'yusuf@ibal.demo',
    'maryam@ibal.demo',
    'owner@ibal.demo',
    'talib@ibal.demo',
    'demo@ibal.demo',
    'student@ibal.demo',
    'teacher@ibal.demo',
    -- QA probe accounts from scripts/e2e_academy_probe.mjs (S-12)
    'ibalqa.teacher1224@gmail.com',
    'ibalqa.student1224@gmail.com',
    -- the legacy audit's own account (its report says: sweep it)
    'ibal.qa.legacy.audit@gmail.com',
    -- synthetic viewer tabs minted by the 26 Dec seminar flow probes —
    -- example.com is a reserved documentation domain, no real hand can
    -- receive mail there (found in the 27 Dec rehearsal backup)
    'viewer-1798133628@example.com',
    'viewer-1798134611@example.com'
  ];
  r record;
begin
  for r in
    select id from auth.users
     where lower(email) = any (select lower(x) from unnest(demo_emails) x)
  loop
    -- every table that carries user-owned rows cascades from profiles;
    -- deleting the profile is the single honest removal.
    delete from public.profiles where id = r.id;
    delete from auth.users where id = r.id;
    delete from auth.identities where user_id = r.id;
  end loop;
end $$;

-- feature flag rows that exist only as local-theater mirrors are gone; the
-- real flags live in the platform's own row store and the /api/turn route.
delete from public.feature_flags where key = 'turn';
