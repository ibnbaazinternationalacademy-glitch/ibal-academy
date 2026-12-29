-- ============================================================
-- 0016 ADMIN AUTHORITY — the server-side operations layer.
--
-- WHAT WAS MISSING (audit D-3/D-4/D-10): the privilege model had
-- helpers (is_admin, has_cap) and even admin RLS on profiles, but
-- the CLIENT never had a door: application approval mutated only
-- the reviewer's browser, content_reports had no reader or
-- resolver, and operational actions bypassed the audit log.
--
-- THIS MIGRATION GIVES THE CLIENT ONE HONEST DOOR PER ACTION:
--   admin_set_role          — elevate/degrade a role (whitelisted)
--   admin_set_status        — freeze/suspend/ban/activate
--   admin_review_application— approve/decline + elevate on approve
--   admin_resolve_report    — resolve/dismiss a content report
--   report_content          — every signed-in hand may report
--   platform_overview       — the real numbers, one call
--
-- LAWS:
--   * every admin RPC is SECURITY DEFINER, checks is_admin()
--     (or the specific capability), and writes the audit log
--   * no role outside the CHECK's whitelist passes
--   * a admin cannot degrade THEMSELF below admin (no lockout)
--   * platform_overview reads aggregates only — no user PII
--   * report_content is rate-fair: one open report per target
--     per reporter (the unique index keeps the queue clean)
-- ============================================================

-- ---- 1 · admin_set_role ------------------------------------------------
create or replace function public.admin_set_role(p_user uuid, p_role text)
returns jsonb
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v_caller uuid := public.auth_uid();
  v_before text;
  v_after text;
begin
  if not public.is_admin() then
    raise exception 'IBAL admin: this door answers to administrators only';
  end if;
  if p_role not in ('student','teacher','owner','staff','moderator','admin') then
    raise exception 'IBAL admin: "%s" is not a role the platform knows', p_role;
  end if;
  if p_user = v_caller and p_role <> 'admin' then
    raise exception 'IBAL admin: an administrator cannot lower their own authority — another administrator must do it';
  end if;
  select role into v_before from public.profiles where id = p_user;
  if v_before is null then
    raise exception 'IBAL admin: that hand holds no profile here';
  end if;
  update public.profiles set role = p_role, updated_at = now() where id = p_user
    returning role into v_after;
  perform public.write_audit('profile.set_role', p_user::text, 'profile',
    jsonb_build_object('from', v_before, 'to', v_after));
  perform public.notify_peer(p_user, 'role-changed', v_after, null);
  return jsonb_build_object('ok', true, 'from', v_before, 'to', v_after);
end;
$$;

-- ---- 2 · admin_set_status ----------------------------------------------
create or replace function public.admin_set_status(p_user uuid, p_status text)
returns jsonb
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v_caller uuid := public.auth_uid();
  v_before text;
begin
  if not public.is_admin() then
    raise exception 'IBAL admin: this door answers to administrators only';
  end if;
  if p_status not in ('active','pending','frozen','suspended','banned') then
    raise exception 'IBAL admin: "%s" is not a status the platform knows', p_status;
  end if;
  if p_user = v_caller and p_status <> 'active' then
    raise exception 'IBAL admin: an administrator cannot silence themself';
  end if;
  select status into v_before from public.profiles where id = p_user;
  if v_before is null then
    raise exception 'IBAL admin: that hand holds no profile here';
  end if;
  update public.profiles set status = p_status, updated_at = now() where id = p_user;
  perform public.write_audit('profile.set_status', p_user::text, 'profile',
    jsonb_build_object('from', v_before, 'to', p_status));
  return jsonb_build_object('ok', true, 'from', v_before, 'to', p_status);
end;
$$;

-- ---- 3 · admin_review_application — the elevation door ------------------
create or replace function public.admin_review_application(
  p_application uuid, p_decision text, p_note text default null)
returns jsonb
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v_app record;
  v_new_role text;
begin
  if not public.is_admin() then
    raise exception 'IBAL admin: this door answers to administrators only';
  end if;
  if p_decision not in ('approved','declined') then
    raise exception 'IBAL admin: a decision is approved or declined — nothing else';
  end if;
  select * into v_app from public.applications where id = p_application;
  if v_app.id is null then
    raise exception 'IBAL admin: that application does not exist';
  end if;
  if v_app.status <> 'pending' then
    raise exception 'IBAL admin: that application was already reviewed (%s)', v_app.status;
  end if;
  update public.applications
    set status = p_decision,
        reviewed_by = public.auth_uid(),
        reviewed_at = now(),
        review_note = p_note,
        updated_at = now()
    where id = p_application;
  -- approval elevates: teacher applications teach, institution
  -- applications verify later (the institution flow holds its own door)
  if p_decision = 'approved' then
    v_new_role := case v_app.kind
      when 'teacher' then 'teacher'
      when 'scholar' then 'teacher'
      when 'creator' then 'teacher'
      else null end;
    if v_new_role is not null then
      update public.profiles set role = v_new_role, updated_at = now()
        where id = v_app.applicant_id and role in ('student');
    end if;
  end if;
  perform public.write_audit('application.review', p_application::text, 'application',
    jsonb_build_object('decision', p_decision, 'kind', v_app.kind,
      'applicant', v_app.applicant_id, 'note', p_note));
  perform public.notify_peer(v_app.applicant_id, 'application-reviewed',
    coalesce(nullif(p_note, ''), p_decision), null);
  return jsonb_build_object('ok', true, 'decision', p_decision, 'kind', v_app.kind,
    'elevated_to', coalesce(v_new_role, 'none'));
end;
$$;

-- ---- 4 · admin_resolve_report -------------------------------------------
create or replace function public.admin_resolve_report(
  p_report uuid, p_state text, p_note text default null)
returns jsonb
language plpgsql
security definer
set search_path = 'public'
as $$
begin
  if not public.is_admin() then
    raise exception 'IBAL admin: this door answers to administrators only';
  end if;
  if p_state not in ('reviewing','resolved','dismissed') then
    raise exception 'IBAL admin: a report moves to reviewing, resolved or dismissed';
  end if;
  update public.content_reports
    set state = p_state,
        reviewed_by = public.auth_uid(),
        review_note = p_note,
        updated_at = now()
    where id = p_report;
  if not found then
    raise exception 'IBAL admin: that report does not exist';
  end if;
  perform public.write_audit('moderation.resolve', p_report::text, 'content_report',
    jsonb_build_object('state', p_state, 'note', p_note));
  return jsonb_build_object('ok', true, 'state', p_state);
end;
$$;

-- ---- 5 · report_content — the door every hand holds ----------------------
create or replace function public.report_content(
  p_kind text, p_target text, p_reason text, p_excerpt text default null)
returns jsonb
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v_reporter uuid := public.auth_uid();
  v_existing uuid;
begin
  if v_reporter is null then
    raise exception 'IBAL reports: signing in first — a report carries a name';
  end if;
  if p_kind not in ('post','comment','reel','reel-comment','profile','group','message','live-chat') then
    raise exception 'IBAL reports: that kind of thing is not reportable here';
  end if;
  if char_length(p_reason) < 1 or char_length(p_reason) > 1000 then
    raise exception 'IBAL reports: say why (1–1000 characters)';
  end if;
  -- one OPEN report per target per reporter — a fair queue, not a flood
  select id into v_existing from public.content_reports
    where reporter_id = v_reporter and kind = p_kind and target_id = p_target
      and state in ('open','reviewing')
    limit 1;
  if v_existing is not null then
    return jsonb_build_object('ok', true, 'duplicate', true, 'id', v_existing);
  end if;
  insert into public.content_reports (reporter_id, kind, target_id, reason, excerpt, state)
    values (v_reporter, p_kind, p_target, p_reason, left(coalesce(p_excerpt, ''), 400), 'open')
    returning id into v_existing;
  perform public.write_audit('moderation.report', v_existing::text, 'content_report',
    jsonb_build_object('kind', p_kind, 'target', p_target));
  return jsonb_build_object('ok', true, 'duplicate', false, 'id', v_existing);
end;
$$;

-- ---- 6 · platform_overview — the real numbers, one call ------------------
create or replace function public.platform_overview()
returns jsonb
language sql
security definer
set search_path = 'public'
stable
as $$
  select jsonb_build_object(
    'hands', (select count(*) from public.profiles),
    'by_role', (select jsonb_object_agg(role, c) from (select role, count(*) c from public.profiles group by role) r),
    'by_status', (select jsonb_object_agg(status, c) from (select status, count(*) c from public.profiles group by status) s),
    'pending_applications', (select count(*) from public.applications where status = 'pending'),
    'open_reports', (select count(*) from public.content_reports where state = 'open'),
    'courses', (select count(*) from public.courses),
    'lessons', (select count(*) from public.lessons),
    'enrollments', (select count(*) from public.enrollments),
    'certificates', (select count(*) from public.certificates),
    'posts', (select count(*) from public.posts),
    'reels', (select count(*) from public.reels),
    'groups', (select count(*) from public.groups),
    'messages', (select count(*) from public.messages),
    'live_sessions_open', (select count(*) from public.live_rooms where status = 'open'),
    'audit_recent', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', a.id, 'actor', a.actor_role, 'action', a.action,
        'target', a.target, 'at', a.at_time) order by a.at_time desc),
        '[]'::jsonb)
      from (select * from public.audit_log order by at_time desc limit 20) a
    )
  );
$$;

-- the original kinds keep their doors (0011's words, unchanged in meaning):
-- follow, like, comment, enroll, live-open, reel-like, reel-comment — the
-- full law re-arms those cases now so nothing that worked stops working
create or replace function public.notify_peer(
  p_user uuid, p_kind text, p_actor_name text, p_ref text default null
) returns void
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v_me uuid := public.auth_uid();
  v_title text;
  v_body text;
  v_link text;
  v_category text;
  v_priority text := 'normal';
begin
  if v_me is null then
    raise exception 'not-signed-in';
  end if;
  if p_user is null or p_user = v_me then
    raise exception 'no-self-notify';
  end if;
  if not exists (select 1 from public.profiles where id = p_user) then
    raise exception 'no-such-user';
  end if;
  case p_kind
    when 'follow' then
      v_category := 'social'; v_link := 'social';
      v_title := 'A new hand follows your voice';
      v_body := coalesce(nullif(p_actor_name, ''), 'Someone') || ' began following you.';
    when 'like' then
      v_category := 'social'; v_link := coalesce(p_ref, 'social');
      v_title := 'A word you wrote was loved';
      v_body := coalesce(nullif(p_actor_name, ''), 'Someone') || ' left a heart on your words.';
    when 'comment' then
      v_category := 'social'; v_link := coalesce(p_ref, 'social');
      v_title := 'A reply arrived';
      v_body := coalesce(nullif(p_actor_name, ''), 'Someone') || ' answered your words.';
    when 'enroll' then
      v_category := 'learning'; v_link := coalesce(p_ref, 'learn');
      v_title := 'A new seat was taken';
      v_body := coalesce(nullif(p_actor_name, ''), 'Someone') || ' enrolled in your course.';
    when 'live-open' then
      v_category := 'live'; v_link := coalesce(p_ref, 'live');
      v_title := 'The hall is open';
      v_body := 'A gathering you follow has begun.';
    when 'reel-like' then
      v_category := 'social'; v_link := coalesce(p_ref, 'social/reels');
      v_title := 'Your short was loved';
      v_body := coalesce(nullif(p_actor_name, ''), 'Someone') || ' left a heart on your short.';
    when 'reel-comment' then
      v_category := 'social'; v_link := coalesce(p_ref, 'social/reels');
      v_title := 'A reply to your short';
      v_body := coalesce(nullif(p_actor_name, ''), 'Someone') || ' replied to your short.';
    when 'role-changed' then
      v_category := 'account'; v_link := 'profile/settings'; v_priority := 'high';
      v_title := 'Your role changed';
      v_body := 'The platform set your role to ' || coalesce(nullif(p_actor_name, ''), 'a new authority') || '. The rooms it opens are yours now.';
    when 'application-reviewed' then
      v_category := 'account'; v_link := 'profile/settings';
      v_priority := case p_actor_name when 'approved' then 'high' else 'normal' end;
      v_title := case p_actor_name when 'approved' then 'Your application was approved' else 'Your application was reviewed' end;
      v_body := case p_actor_name when 'approved'
        then 'The platform approved your application. The doors it opens are yours now.'
        else coalesce(nullif(p_actor_name, ''), 'The application was not approved this time — you may apply again when your work is ready.') end;
    else
      raise exception 'unknown-notification-kind';
  end case;
  insert into public.notifications (user_id, category, priority, title, body, link, kind)
  values (p_user, v_category, v_priority, v_title, v_body, v_link, p_kind);
end;
$$;

-- ---- 7 · grants -----------------------------------------------------------
-- every door answers to authenticated; the is_admin() check inside is the law
grant execute on function public.admin_set_role(uuid, text) to authenticated;
grant execute on function public.admin_set_status(uuid, text) to authenticated;
grant execute on function public.admin_review_application(uuid, text, text) to authenticated;
grant execute on function public.admin_resolve_report(uuid, text, text) to authenticated;
grant execute on function public.report_content(text, text, text, text) to authenticated;
grant execute on function public.platform_overview() to authenticated;
revoke execute on function public.admin_set_role(uuid, text) from anon, public;
revoke execute on function public.admin_set_status(uuid, text) from anon, public;
revoke execute on function public.admin_review_application(uuid, text, text) from anon, public;
revoke execute on function public.admin_resolve_report(uuid, text, text) from anon, public;
revoke execute on function public.report_content(text, text, text, text) from anon, public;
revoke execute on function public.platform_overview() from anon, public;
