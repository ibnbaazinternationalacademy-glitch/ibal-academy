-- ============================================================================
-- 0013_invite_consume.sql — an invitation is a row, and its acceptance is
-- written by the platform.
--
-- The invites table (0001) already exists with author-scoped RLS: only the
-- inviter (or an admin) may read or change a row. That law stays. But the
-- hand who ACCEPTS an invitation is a different account — under plain RLS
-- they can never mark the row they answered, so the inviter's honest count
-- ("walked through") could never exist without this RPC.
--
-- consume_invite(p_code) is security definer by necessity: the accepting
-- hand writes the one field the invitation is about (accepted_by/accepted_at),
-- and only on a row that is still open. The inviter's other fields are
-- untouchable. The code is matched exactly (case-insensitive, trimmed) —
-- a wrong code writes nothing and says so.
-- ============================================================================

create or replace function public.consume_invite(p_code text)
returns boolean
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v_uid uuid := public.auth_uid();
  v_row public.invites%rowtype;
begin
  if v_uid is null then
    raise exception 'not-signed-in';
  end if;
  select * into v_row
    from public.invites
   where upper(code) = upper(trim(coalesce(p_code, '')))
     and status = 'open'
   limit 1;
  if v_row.id is null then
    return false;  -- an unknown or already-accepted code: nothing is written
  end if;
  if v_row.inviter_id = v_uid then
    return false;  -- no hand accepts its own letter
  end if;
  update public.invites
     set accepted_by = v_uid,
         accepted_at = now(),
         status = 'accepted',
         updated_at = now()
   where id = v_row.id;
  return true;
end;
$$;
revoke execute on function public.consume_invite(text) from public, anon;
grant execute on function public.consume_invite(text) to authenticated;
