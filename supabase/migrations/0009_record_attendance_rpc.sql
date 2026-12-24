-- 0009_record_attendance_rpc.sql
-- THE ATTENDANCE LEDGER'S IDEMPOTENT HAND — two honest paths can close
-- the same evening (the End button and the leaving host's cleanup), so
-- the database itself keeps the sum: one row per (session, hand), the
-- minutes accumulate, the spoke flag stays true if any path saw speech.
-- A write that arrives twice is not an error; it is the same evening
-- remembered once, correctly.

create or replace function public.record_attendance(p_session uuid, p_minutes int, p_spoke boolean)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_uid uuid := public.auth_uid();
begin
  if v_uid is null then
    raise exception 'not-signed-in';
  end if;
  insert into public.live_attendance (session_id, user_id, minutes, spoke)
  values (p_session, v_uid, greatest(0, coalesce(p_minutes, 0)), coalesce(p_spoke, false))
  on conflict (session_id, user_id)
  do update set
    minutes = live_attendance.minutes + greatest(0, coalesce(p_minutes, 0)),
    spoke = live_attendance.spoke or coalesce(p_spoke, false);
end;
$$;

grant execute on function public.record_attendance(uuid, int, boolean) to authenticated;
