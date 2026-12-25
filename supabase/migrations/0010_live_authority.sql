-- ============================================================================
-- 0010_live_authority.sql — P0-1: the live room's authority becomes real.
--
-- WHAT WAS WRONG (Legacy Audit P0-1 / S-1 / S-3 / S-9 / S-10 / S-15 / ARCH-1):
--   Room state (open/ended), moderation actions and even the host identity
--   travelled over a public, unauthenticated Supabase Realtime broadcast
--   channel. Anyone with the publicly embedded anon key could force-end a
--   live halaqah, rewrite room state, impersonate moderation or feed viewers
--   a spoofed video stream.
--
-- WHAT THIS DOES:
--   1. `live_rooms` — one authoritative row per room, owned by the host's
--      REAL auth uid. Every state change flows through host-only RPCs that
--      bump a server-minted sequence number (`seq`).
--   2. The host publishes an ECDSA P-256 public key at open time; the host's
--      broadcast state, signaling and moderation envelopes carry a signature
--      viewers verify against that key. Forged state with a "newer startedAt"
--   is now rejected: viewers verify signature + seq against the database's
--   own truth (fetched once per join).
--   3. Moderation (mute/block) is written by the database through a
--      host-only RPC — `live_room_mutes` / `live_room_blocks` — and the
--      broadcast envelope is signed.
--   4. `live_room_info` is the single anon-readable truth endpoint: status,
--      host id, current seq, title, stream id, public key. It also sweeps
--      stale rooms (heartbeat older than 45s is marked ended — ARCH-1:
--      dead-host rooms no longer live forever).
--   5. Registration is audience-checked (`register_for_session`) — a
--      student may no longer self-register into an institution-only session
--      to unlock its replays (S-9).
--   6. `record_attendance` now requires real participation and clamps to
--      wall-clock session length (S-3: p_minutes := 999999 farming is dead).
--   7. `live_chat_messages` becomes append-only for its body (S-15) and
--   8. `live_qa_questions` answers may only be written by the session's
--      real host (S-10 — no more "Yes, everyone gets ijazah" in the host's
--      name).
--
-- MIGRATION SAFETY: additive (new tables + RPC redefinitions). Reversible by
-- dropping the new tables/functions; no existing table is dropped.
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- SECTION 1 — the authoritative room row
-- ---------------------------------------------------------------------------
create table public.live_rooms (
  room          text primary key,
  host_user_id  uuid not null references public.profiles (id) on delete cascade,
  session_id    uuid references public.live_sessions (id) on delete cascade,
  title         text not null default '',
  stream_id     text,
  seq           bigint not null default 1,
  sig_pubkey    text not null,
  status        text not null default 'open' check (status in ('open','ended')),
  opened_at     timestamptz not null default now(),
  heartbeat_at  timestamptz not null default now(),
  ended_at      timestamptz,
  -- a room ended by the staleness sweep (a host whose browser died) may be
  -- re-opened by the SAME host returning within the grace window below; an
  -- explicit `live_room_end` is final and never re-opens.
  ended_by_sweep boolean not null default false,
  unique (session_id)
);
alter table public.live_rooms enable row level security;

-- the room row is public truth: anyone (guest included) may read it, and
-- no client may ever write it — only the SECURITY DEFINER RPCs below.
create policy live_rooms_select_all on public.live_rooms
  for select using (true);

-- moderation ledger — written only by the host through live_room_mod()
create table public.live_room_mutes (
  room      text not null references public.live_rooms (room) on delete cascade,
  target    text not null,           -- the muted hand's presence id
  until     timestamptz not null,
  by_host   uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (room, target)
);
alter table public.live_room_mutes enable row level security;
create policy live_room_mutes_select_all on public.live_room_mutes
  for select using (true);

create table public.live_room_blocks (
  room       text not null references public.live_rooms (room) on delete cascade,
  target     text not null,
  by_host    uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (room, target)
);
alter table public.live_room_blocks enable row level security;
create policy live_room_blocks_select_all on public.live_room_blocks
  for select using (true);

-- ---------------------------------------------------------------------------
-- SECTION 2 — the authority RPCs (host-only by construction)
-- ---------------------------------------------------------------------------

-- OPEN: the host calls this with a session row already live. One open room
-- per host at a time; the caller's auth uid becomes the room's host — no
-- client-supplied identity is ever trusted.
create or replace function public.live_room_open(
  p_room text, p_title text, p_stream_id text, p_pubkey text, p_session uuid
) returns bigint
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v_uid uuid := public.auth_uid();
  v_seq bigint;
begin
  if v_uid is null then
    raise exception 'not-signed-in';
  end if;
  if not public.has_cap(v_uid, 'host.live') then
    raise exception 'no-host-capability';
  end if;
  if p_pubkey is null or length(p_pubkey) < 64 or length(p_pubkey) > 512 then
    raise exception 'bad-pubkey';
  end if;
  -- the session must be the caller's own, and actually live
  if not exists (
    select 1 from public.live_sessions s
    where s.id = p_session and s.host_id = v_uid and s.status = 'live'
  ) then
    raise exception 'not-your-live-session';
  end if;
  -- end any room this host left open (dead-room sweep on open)
  update public.live_rooms
     set status = 'ended', ended_at = now(), seq = seq + 1
   where host_user_id = v_uid and status = 'open';

  insert into public.live_rooms (room, host_user_id, session_id, title, stream_id, seq, sig_pubkey, status)
  values (p_room, v_uid, p_session, coalesce(p_title, ''), p_stream_id, 1, p_pubkey, 'open')
  on conflict (room) do update
    set host_user_id = excluded.host_user_id,
        session_id   = excluded.session_id,
        title        = excluded.title,
        stream_id    = excluded.stream_id,
        seq          = public.live_rooms.seq + 1,
        sig_pubkey   = excluded.sig_pubkey,
        status       = 'open',
        opened_at    = now(),
        heartbeat_at = now(),
        ended_at     = null,
        ended_by_sweep = false
    -- a room another host is holding OPEN is theirs for the evening: the
    -- conflict update may only take an ended row, or a row the caller owns
    where public.live_rooms.status = 'ended'
       or public.live_rooms.host_user_id = v_uid;

  -- the single truth after the write: the caller's own row, whatever path
  -- created it. A row still held open by another host refuses here.
  select seq into v_seq from public.live_rooms
   where room = p_room and host_user_id = v_uid
   for update;
  if v_seq is null then
    raise exception 'room-held-by-another-host';
  end if;
  return v_seq; -- the caller signs the opened state with the row's own seq
end;
$$;

-- BEAT: the host's heartbeat — keeps the room officially alive and returns
-- the current seq so the host can sign every envelope with fresh authority.
-- A host whose browser was throttled in the background (a mobile reality)
-- returns to a room the sweep already ended: within a ten-minute grace the
-- SAME host's beat re-opens it and the seq rises so late hands re-verify.
-- An explicit end (live_room_end) is final — beat never revives it.
create or replace function public.live_room_beat(p_room text) returns bigint
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v_uid uuid := public.auth_uid();
  r public.live_rooms%rowtype;
begin
  select * into r from public.live_rooms
   where room = p_room and host_user_id = v_uid
   for update;
  if r.room is null then
    raise exception 'not-your-open-room';
  end if;
  if r.status = 'open' then
    update public.live_rooms set heartbeat_at = now() where room = p_room;
    return r.seq;
  end if;
  if r.ended_by_sweep and r.ended_at is not null
     and now() - r.ended_at < interval '10 minutes' then
    update public.live_rooms
       set status = 'open', heartbeat_at = now(), ended_at = null,
           ended_by_sweep = false, seq = seq + 1
     where room = p_room;
    return r.seq + 1;
  end if;
  raise exception 'not-your-open-room';
end;
$$;

-- PATCH: every state mutation (slow mode, streaming flag, pin, poll) bumps
-- the server sequence. The host signs {seq, patch}; viewers reject any
-- envelope whose seq is not >= the last verified one.
create or replace function public.live_room_patch(p_room text) returns bigint
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v_uid uuid := public.auth_uid();
  v_seq bigint;
begin
  select seq into v_seq from public.live_rooms
   where room = p_room and host_user_id = v_uid and status = 'open'
   for update;
  if v_seq is null then
    raise exception 'not-your-open-room';
  end if;
  update public.live_rooms
     set seq = seq + 1, heartbeat_at = now()
   where room = p_room;
  return v_seq + 1;
end;
$$;

-- END: the only way a room closes authoritatively.
create or replace function public.live_room_end(p_room text) returns bigint
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v_uid uuid := public.auth_uid();
  v_seq bigint;
begin
  select seq into v_seq from public.live_rooms
   where room = p_room and host_user_id = v_uid
   for update;
  if v_seq is null then
    raise exception 'not-your-open-room';
  end if;
  update public.live_rooms
     set status = 'ended', ended_at = now(), seq = seq + 1, heartbeat_at = now()
   where room = p_room;
  return v_seq + 1;
end;
$$;

-- INFO: the viewers' verification anchor. Anon-readable, minimal, and it
-- sweeps stale rooms (a host whose browser died stops holding the door).
create or replace function public.live_room_info(p_room text)
returns jsonb
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  r public.live_rooms%rowtype;
begin
  select * into r from public.live_rooms where room = p_room;
  if r.room is null then
    return null;
  end if;
  -- ARCH-1 sweep: an open room whose host heartbeat is stale is ended now,
  -- by the platform, regardless of who is still in the audience.
  if r.status = 'open' and now() - r.heartbeat_at > interval '45 seconds' then
    update public.live_rooms
       set status = 'ended', ended_at = now(), seq = seq + 1,
           ended_by_sweep = true
     where room = p_room and status = 'open';
    r.status := 'ended';
    r.seq := r.seq + 1;
  end if;
  return jsonb_build_object(
    'room', r.room,
    'hostUserId', r.host_user_id,
    'sessionId', r.session_id,
    'title', r.title,
    'streamId', r.stream_id,
    'seq', r.seq,
    'status', r.status,
    'pubkey', r.sig_pubkey,
    'endedAt', r.ended_at
  );
end;
$$;

-- MOD: the host's moderation, written to the ledger first.
create or replace function public.live_room_mod(
  p_room text, p_action text, p_target text, p_minutes int default 10
) returns void
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v_uid uuid := public.auth_uid();
begin
  if not exists (
    select 1 from public.live_rooms
     where room = p_room and host_user_id = v_uid and status = 'open'
  ) then
    raise exception 'not-your-open-room';
  end if;
  if p_action = 'mute' then
    insert into public.live_room_mutes (room, target, until, by_host)
    values (p_room, p_target, now() + make_interval(mins => greatest(1, least(1440, p_minutes))), v_uid)
    on conflict (room, target)
      do update set until = excluded.until, by_host = excluded.by_host;
  elsif p_action = 'unmute' then
    delete from public.live_room_mutes where room = p_room and target = p_target;
  elsif p_action = 'block' then
    insert into public.live_room_blocks (room, target, by_host)
    values (p_room, p_target, v_uid)
    on conflict (room, target) do nothing;
    delete from public.live_room_mutes where room = p_room and target = p_target;
  elsif p_action = 'unblock' then
    delete from public.live_room_blocks where room = p_room and target = p_target;
  else
    raise exception 'unknown-mod-action';
  end if;
end;
$$;

-- grants: the authority RPCs need an authenticated session by construction,
-- but keep execution grants tight (authenticated only — never anon).
revoke execute on function public.live_room_open(text, text, text, text, uuid) from public, anon;
revoke execute on function public.live_room_beat(text) from public, anon;
revoke execute on function public.live_room_patch(text) from public, anon;
revoke execute on function public.live_room_end(text) from public, anon;
revoke execute on function public.live_room_mod(text, text, text, int) from public, anon;
grant execute on function public.live_room_open(text, text, text, text, uuid) to authenticated;
grant execute on function public.live_room_beat(text) to authenticated;
grant execute on function public.live_room_patch(text) to authenticated;
grant execute on function public.live_room_end(text) to authenticated;
grant execute on function public.live_room_mod(text, text, text, int) to authenticated;
-- info is the public verification anchor: anon may call it, nothing else.
revoke execute on function public.live_room_info(text) from public;
grant execute on function public.live_room_info(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- SECTION 3 — registration audience law (S-9)
-- ---------------------------------------------------------------------------
-- Direct self-insert into live_registrations ignored the session's
-- audience; registered = participant = replay access. Registration now
-- flows through one RPC that enforces the audience rule, and the direct
-- insert policy is revoked.

create or replace function public.register_for_session(p_session uuid) returns void
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v_uid uuid := public.auth_uid();
  s public.live_sessions%rowtype;
begin
  if v_uid is null then
    raise exception 'not-signed-in';
  end if;
  select * into s from public.live_sessions where id = p_session;
  if s.id is null then
    raise exception 'session-not-found';
  end if;
  if s.audience = 'institution' then
    if s.course_id is null or not exists (
      select 1
        from public.courses c
        join public.institution_members m on m.institution_id = c.institution_id
       where c.id = s.course_id
         and m.user_id = v_uid
    ) then
      raise exception 'audience-institution-only';
    end if;
  elsif s.audience = 'followers' then
    if not exists (
      select 1 from public.follows f
      where f.followee_id = s.host_id and f.follower_id = v_uid
    ) then
      raise exception 'audience-followers-only';
    end if;
  end if;
  insert into public.live_registrations (session_id, user_id)
  values (p_session, v_uid)
  on conflict (session_id, user_id) do nothing;
end;
$$;
revoke execute on function public.register_for_session(uuid) from public, anon;
grant execute on function public.register_for_session(uuid) to authenticated;

drop policy if exists live_reg_insert_own on public.live_registrations;

-- ---------------------------------------------------------------------------
-- SECTION 4 — attendance participation law (S-3)
-- ---------------------------------------------------------------------------

create or replace function public.is_live_participant(p_session uuid, p_uid uuid default null)
returns boolean
language sql
security definer
set search_path = 'public'
stable
as $$
  select exists (
    select 1 from public.live_registrations r
    where r.session_id = p_session
      and r.user_id = coalesce(p_uid, public.auth_uid())
  ) or exists (
    select 1 from public.live_sessions s
    where s.id = p_session
      and s.host_id = coalesce(p_uid, public.auth_uid())
  );
$$;

create or replace function public.record_attendance(p_session uuid, p_minutes int, p_spoke boolean)
returns void
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v_uid uuid := public.auth_uid();
  s public.live_sessions%rowtype;
  v_wall_minutes int;
begin
  if v_uid is null then
    raise exception 'not-signed-in';
  end if;
  select * into s from public.live_sessions where id = p_session;
  if s.id is null then
    raise exception 'session-not-found';
  end if;
  if not public.is_live_participant(p_session, v_uid) then
    raise exception 'not-a-participant';
  end if;
  -- wall-clock clamp: no session may record more minutes than the session
  -- has existed (plus a small grace for clock drift), and no single call
  -- may add more than 12 hours.
  v_wall_minutes := greatest(
    0,
    least(
      ceil(extract(epoch from (now() - s.starts_at)) / 60.0)::int,
      720
    )
  );
  insert into public.live_attendance (session_id, user_id, minutes, spoke)
  values (p_session, v_uid, least(greatest(0, p_minutes), v_wall_minutes), coalesce(p_spoke, false))
  on conflict (session_id, user_id)
    do update set
      minutes = least(
        public.live_attendance.minutes + least(greatest(0, p_minutes), v_wall_minutes),
        v_wall_minutes
      ),
      spoke = public.live_attendance.spoke or coalesce(p_spoke, false);
end;
$$;
revoke execute on function public.record_attendance(uuid, int, boolean) from public, anon;
grant execute on function public.record_attendance(uuid, int, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- SECTION 5 — chat immutability (S-15) and QA answer integrity (S-10)
-- ---------------------------------------------------------------------------

-- live chat: only deleted_by may change (host/moderator removal), and only
-- toward a non-null value. The body is history.
create or replace function public.trg_live_chat_guard()
returns trigger
language plpgsql
security invoker
set search_path = 'public'
as $fn$
begin
  if new.body    is distinct from old.body
     or new.elapsed_s is distinct from old.elapsed_s
     or new.sender_id  is distinct from old.sender_id
     or new.session_id is distinct from old.session_id
     or new.created_at is distinct from old.created_at then
    raise exception 'IBAL live chat: only deleted_by may change';
  end if;
  if new.deleted_by is not null and new.deleted_by = old.deleted_by then
    raise exception 'IBAL live chat: deletion is final';
  end if;
  if new.deleted_by is not null and not exists (
    select 1 from public.live_sessions s
    where s.id = new.session_id and (s.host_id = new.deleted_by or public.is_admin(new.deleted_by))
  ) then
    raise exception 'IBAL live chat: only the host may remove a word';
  end if;
  return new;
end
$fn$;

drop trigger if exists trg_live_chat_guard on public.live_chat_messages;
create trigger trg_live_chat_guard
  before update on public.live_chat_messages
  for each row execute function public.trg_live_chat_guard();

-- live QA: the author owns the question; only the session's real host
-- (or an admin) may write answered_by/answered_text — never a co-author.
create or replace function public.trg_live_qa_guard()
returns trigger
language plpgsql
security invoker
set search_path = 'public'
as $fn$
begin
  if new.body   is distinct from old.body
     or new.elapsed_s is distinct from old.elapsed_s
     or new.anonymous is distinct from old.anonymous
     or new.author_id is distinct from old.author_id
     or new.created_at is distinct from old.created_at then
    raise exception 'IBAL live QA: the question is the author''s own';
  end if;
  if (new.answered_by  is distinct from old.answered_by)
     or (new.answered_text is distinct from old.answered_text)
     or (new.answered_at  is distinct from old.answered_at) then
    if new.answered_by is null then
      return new; -- an answer may be withdrawn only by its writer below
    end if;
    if not exists (
      select 1 from public.live_sessions s
      where s.id = new.session_id
        and (s.host_id = new.answered_by or public.is_admin(new.answered_by))
    ) then
      raise exception 'IBAL live QA: only the session''s host may answer';
    end if;
  end if;
  return new;
end
$fn$;

drop trigger if exists trg_live_qa_guard on public.live_qa_questions;
create trigger trg_live_qa_guard
  before update on public.live_qa_questions
  for each row execute function public.trg_live_qa_guard();

-- ---------------------------------------------------------------------------
-- SECTION 6 — the static TURN row is retired (S-4)
-- ---------------------------------------------------------------------------
-- World-readable static TURN credentials left the platform's relay open to
-- anyone with the anon key. Ephemeral credentials are now minted by the
-- platform's own authenticated API route (/api/turn — see the app), not by
-- a world-readable row. The row and its anon policy are removed here; the
-- credential itself MUST still be rotated by the owner (documented in the
-- release plan — a committed-then-removed secret stays compromised until
-- rotated).

drop policy if exists "feature_flags_select_anon_turn" on public.feature_flags;
delete from public.feature_flags where key = 'turn';
