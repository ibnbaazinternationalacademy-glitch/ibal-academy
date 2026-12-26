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

create unique index if not exists live_sessions_one_live_per_room
  on public.live_sessions (room)
  where (status = 'live');

-- the lookup the room's replay shelf speaks (one evening per row,
-- newest first) gets its own index — the old unique constraint was
-- also the query path
create index if not exists idx_live_sessions_room_created
  on public.live_sessions (room, created_at desc);
