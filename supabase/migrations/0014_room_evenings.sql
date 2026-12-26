-- ============================================================================
-- 0014_room_evenings.sql — a hall may meet twice.
--
-- THE FLAW THIS CLOSES (found live, 26 December 2026): live_sessions.room
-- carried a UNIQUE constraint from 0001 — unique FOREVER, regardless of
-- status. The first evening in a room (the seminar hall, the open hall)
-- opened its platform row; the SECOND evening could never open one:
-- the insert answered 409 and the room silently lost its ledger —
-- attendance, kept words, registrations and the replay shelf all
-- pointed nowhere. The replay list ("recent replays") could hold at
-- most ONE evening per room for the platform's whole life.
--
-- THE LAW THAT REPLACES IT: one LIVE evening per room at a time. An
-- ended evening keeps its row — the replay shelf keeps its history —
-- and a room that meets again simply opens a new row.
--
-- Safety notes:
--  * Idempotent: drop-if-exists on the old constraint, create-if-not-
--    -exists on the new index. Re-running changes nothing.
--  * The partial unique index enforces at most one status='live' row
--    per room; 'soon' and 'ended' rows are unlimited (a room may be
--    scheduled and may keep every evening it ever held).
--  * No data change: existing rows are untouched; the dedupe case
--    (two live rows for one room — impossible under the old law) does
--    not exist, so no backfill is needed.
-- ============================================================================

alter table public.live_sessions
  drop constraint if exists live_sessions_room_key;

/* belt and braces: whatever the unique constraint on (room) is
   named (0001 created it inline as `room text not null unique`,
   which Postgres names live_sessions_room_key on the standard
   pattern), it goes — found by shape, not by name */
do $$
declare c record;
begin
  for c in
    select con.conname
    from pg_constraint con
    where con.contype = 'u'
      and con.conrelid = 'public.live_sessions'::regclass
      and (select array_agg(a.attname::text order by a.attname)
           from unnest(con.conkey) k
           join pg_attribute a on a.attrelid = con.conrelid and a.attnum = k) = array['room']
  loop
    execute format('alter table public.live_sessions drop constraint %I', c.conname);
  end loop;
end $$;

/* the live cloud was reconciled by an earlier direct hotfix that
   created the same one-live-per-room law under a different name
   (live_sessions_room_live_key, found by the 27 Dec rehearsal
   preflight — the production schema never carried the full unique
   constraint the original 0001 text implies). The law this
   migration owns has ONE name: retire the twin, keep the index
   below as the single authority. */
drop index if exists live_sessions_room_live_key;

create unique index if not exists live_sessions_one_live_per_room
  on public.live_sessions (room)
  where (status = 'live');

-- the lookup the room's replay shelf speaks (one evening per row,
-- newest first) gets its own index — the old unique constraint was
-- also the query path
create index if not exists idx_live_sessions_room_created
  on public.live_sessions (room, created_at desc);
