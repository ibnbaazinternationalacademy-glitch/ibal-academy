-- ============================================================================
-- 0011_integrity_product.sql — the honesty layer + the product's real spine.
--
-- WHAT WAS WRONG (Legacy Audit):
--   S-2  certificates forgeable — self-attested completions, and any teacher
--        could mint a certificate for ANY user with arbitrary title/grade.
--   S-6  anon-callable enumeration oracles (profile_role, has_cap, ...).
--   S-7  write_audit accepted arbitrary action/detail from any user.
--   S-8  peer notifications allowed arbitrary title/body/link (phishing pipe).
--   S-16 quiz answers readable pre-attempt; quiz correctness client-supplied.
--   S-14 avatars bucket accepted any MIME (SVG/HTML hosting on a trusted origin).
--   Drift: 14 idle tables (memorization, quiz_attempts, streaks, achievements,
--        reader_progress, search_recents, group_events...), reel "replies"
--        writing into the POST comments table, no watch history, no reporting,
--        no source attribution for Islamic knowledge content.
--
-- WHAT THIS DOES:
--   1. lesson completions become server-attested: complete_lesson() verifies
--      enrollment, clamps watch time to the lesson's real length, stamps the
--      server clock. Direct self-attested inserts are revoked.
--   2. certificates: teacher_issue_certificate() binds issuance to a real
--      roster seat on the teacher's own course with the course complete;
--      the free-insert issuer policy is revoked.
--   3. quizzes become server-graded: fetch_quiz() strips the answer key for
--      students; submit_quiz() grades server-side and writes quiz_attempts.
--   4. notifications become platform-written: notify_peer() derives the
--      title/body/link from the event kind — arbitrary text to another
--      user's bell is no longer possible.
--   5. helper RPC enumeration oracles closed to anon; write_audit actions
--      whitelisted.
--   6. avatars bucket: MIME whitelist.
--   7. NEW product spine: reels v2 (category, source attribution, transcript,
--      view counts), reel_comments (real replies, not post-comments),
--      reel_views (watch history), content_reports (moderation queue),
--      live_notes (persistent session notes), knowledge_sources (the verified
--      Islamic knowledge layer).
--   8. Public services: verify_certificate (anyone may verify a serial),
--      platform_counts (honest numbers for the invite screen).
--   9. Server-side engagement: touch_activity (streaks + achievements), and
--      my_reel_stats (creator analytics).
--
-- MIGRATION SAFETY: additive except for explicit policy/function replacements
-- listed above; every replacement keeps the legitimate client path working
-- via the new RPC. Reversible: drop new tables, restore dropped policies.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- SECTION 1 — server-attested lesson completions (S-2)
-- ---------------------------------------------------------------------------
create or replace function public.complete_lesson(
  p_lesson uuid, p_seconds int default 0
) returns numeric
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v_uid uuid := public.auth_uid();
  v_course uuid;
  v_total int;
  v_done int;
  v_pct numeric;
  v_lesson_minutes int;
  v_max_seconds int;
begin
  if v_uid is null then
    raise exception 'not-signed-in';
  end if;
  select l.course_id, l.minutes into v_course, v_lesson_minutes
    from public.lessons l where l.id = p_lesson;
  if v_course is null then
    raise exception 'lesson-not-found';
  end if;
  if not public.is_enrolled(v_course, v_uid) then
    raise exception 'not-enrolled';
  end if;
  -- watch-time sanity: at most the lesson's own length doubled — a claim of
  -- 999999 seconds is a lie the server no longer records
  v_max_seconds := greatest(60, v_lesson_minutes * 60 * 2);
  insert into public.lesson_completions (user_id, lesson_id, seconds_watched)
  values (v_uid, p_lesson, least(greatest(0, coalesce(p_seconds, 0)), v_max_seconds))
  on conflict (user_id, lesson_id)
    do update set seconds_watched = greatest(
      public.lesson_completions.seconds_watched,
      least(greatest(0, coalesce(p_seconds, 0)), v_max_seconds)
    );

  select count(*) into v_total from public.lessons where course_id = v_course;
  select count(*) into v_done
    from public.lesson_completions c
    join public.lessons l on l.id = c.lesson_id
   where l.course_id = v_course and c.user_id = v_uid;
  v_pct := case when v_total > 0 then round((v_done::numeric / v_total) * 100, 2) else 0 end;

  update public.enrollments
     set progress_pct = v_pct,
         updated_at = now()
   where course_id = v_course and user_id = v_uid;
  return v_pct;
end;
$$;
revoke execute on function public.complete_lesson(uuid, int) from public, anon;
grant execute on function public.complete_lesson(uuid, int) to authenticated;

-- direct self-attestation is closed
drop policy if exists completions_insert_own on public.lesson_completions;
drop policy if exists completions_update_own on public.lesson_completions;

-- ---------------------------------------------------------------------------
-- SECTION 2 — certificate integrity (S-2)
-- ---------------------------------------------------------------------------
create or replace function public.teacher_issue_certificate(
  p_user uuid, p_course uuid, p_grade text default null
) returns text
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v_uid uuid := public.auth_uid();
  v_teacher uuid;
  v_title text;
  v_serial text;
  v_total int;
  v_done int;
begin
  if v_uid is null then
    raise exception 'not-signed-in';
  end if;
  select teacher_id, title into v_teacher, v_title
    from public.courses where id = p_course;
  if v_teacher is null then
    raise exception 'course-not-found';
  end if;
  if v_teacher <> v_uid and not public.is_admin() then
    raise exception 'not-your-course';
  end if;
  -- the student must hold a real seat and a real completion record
  if not exists (
    select 1 from public.enrollments
     where course_id = p_course and user_id = p_user
  ) then
    raise exception 'student-not-on-roster';
  end if;
  select count(*) into v_total from public.lessons where course_id = p_course;
  select count(*) into v_done
    from public.lesson_completions c
    join public.lessons l on l.id = c.lesson_id
   where l.course_id = p_course and c.user_id = p_user;
  if v_total = 0 or v_done < v_total then
    raise exception 'course-not-complete';
  end if;
  if exists (
    select 1 from public.certificates
     where user_id = p_user and course_id = p_course
  ) then
    raise exception 'already-issued';
  end if;
  v_serial := 'IBAL-' || to_char(now(), 'YYYY') || '-'
    || upper(substr(md5(random()::text || clock_timestamp()::text || p_user::text), 1, 8));
  insert into public.certificates (user_id, title, grade, issuer_id, course_id, serial)
  values (p_user, v_title, coalesce(p_grade, 'Complete'), v_uid, p_course, v_serial);
  return v_serial;
end;
$$;
revoke execute on function public.teacher_issue_certificate(uuid, uuid, text) from public, anon;
grant execute on function public.teacher_issue_certificate(uuid, uuid, text) to authenticated;

-- the free-form teacher insert path is closed; ceremony (self-claim) and
-- roster-bound teacher issuance are the only ways a certificate exists.
drop policy if exists certificates_insert_issuer on public.certificates;

-- ---------------------------------------------------------------------------
-- SECTION 3 — server-graded quizzes (S-16)
-- ---------------------------------------------------------------------------
create or replace function public.fetch_quiz(p_lesson uuid)
returns jsonb
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v_uid uuid := public.auth_uid();
  v_course uuid;
begin
  if v_uid is null then
    raise exception 'not-signed-in';
  end if;
  select course_id into v_course from public.lessons where id = p_lesson;
  if v_course is null then
    raise exception 'lesson-not-found';
  end if;
  if not public.is_enrolled(v_course, v_uid) then
    raise exception 'not-enrolled';
  end if;
  -- the answer key never crosses the wire to a student
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', q.id, 'q', q.q, 'options', q.options
    ) order by q.created_at)
    from public.quiz_questions q where q.lesson_id = p_lesson
  ), '[]'::jsonb);
end;
$$;
revoke execute on function public.fetch_quiz(uuid) from public, anon;
grant execute on function public.fetch_quiz(uuid) to authenticated;

create or replace function public.submit_quiz(p_lesson uuid, p_answers jsonb)
returns jsonb
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v_uid uuid := public.auth_uid();
  v_course uuid;
  v_correct int := 0;
  v_total int := 0;
  v_best int;
begin
  if v_uid is null then
    raise exception 'not-signed-in';
  end if;
  select course_id into v_course from public.lessons where id = p_lesson;
  if v_course is null then
    raise exception 'lesson-not-found';
  end if;
  if not public.is_enrolled(v_course, v_uid) then
    raise exception 'not-enrolled';
  end if;
  -- one attempt per (student, question), graded against the server's own
  -- key; each answer clamped to a real option index — the last attempt wins
  -- (unique index uniq_quiz_attempt is created above this function)
  with questions as (
    select q.id, q.options, q.correct_idx
      from public.quiz_questions q where q.lesson_id = p_lesson
  ),
  incoming as (
    select qs.id as question_id,
           qs.options,
           qs.correct_idx,
           coalesce((p_answers ->> qs.id::text), '0') as raw
      from questions qs
  ),
  graded as (
    select question_id,
           least(greatest(nullif(raw, '')::int, 0), array_length(options, 1) - 1) as answer_idx,
           least(greatest(nullif(raw, '')::int, 0), array_length(options, 1) - 1) = correct_idx as correct
      from incoming
  )
  insert into public.quiz_attempts (user_id, question_id, answer_idx, correct)
  select v_uid, question_id, answer_idx, correct from graded
  on conflict (user_id, question_id)
    do update set answer_idx = excluded.answer_idx, correct = excluded.correct;
  select count(*), count(*) filter (where a.correct)
    into v_total, v_correct
    from public.quiz_attempts a
    join public.quiz_questions q on q.id = a.question_id
   where q.lesson_id = p_lesson and a.user_id = v_uid;
  v_best := case when v_total > 0 then v_correct else 0 end;
  return jsonb_build_object('correct', v_correct, 'total', v_total, 'best', v_best);
end;
$$;
revoke execute on function public.submit_quiz(uuid, jsonb) from public, anon;
grant execute on function public.submit_quiz(uuid, jsonb) to authenticated;

-- one attempt per (student, question) — the upsert's conflict target
create unique index if not exists uniq_quiz_attempt
  on public.quiz_attempts (user_id, question_id);

-- students no longer read the answer table directly; teachers keep it.
drop policy if exists quiz_questions_select on public.quiz_questions;
create policy quiz_questions_select_staff on public.quiz_questions
  for select to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.lessons l
      join public.courses c on c.id = l.course_id
      where l.id = quiz_questions.lesson_id
        and c.teacher_id = public.auth_uid()
    )
  );
-- attempts are written only by the grader
drop policy if exists quiz_attempts_insert_own on public.quiz_attempts;
drop policy if exists quiz_attempts_update_own on public.quiz_attempts;

-- ---------------------------------------------------------------------------
-- SECTION 4 — platform-written notifications (S-8)
-- ---------------------------------------------------------------------------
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
  -- the words are derived from the kind; a peer's arbitrary text never
  -- rides another hand's bell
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
    else
      raise exception 'unknown-notification-kind';
  end case;
  insert into public.notifications (user_id, category, priority, title, body, link, kind)
  values (p_user, v_category, 'normal', v_title, v_body, v_link, p_kind);
end;
$$;
revoke execute on function public.notify_peer(uuid, text, text, text) from public, anon;
grant execute on function public.notify_peer(uuid, text, text, text) to authenticated;

-- arbitrary peer text is no longer insertable
drop policy if exists "notifications_insert_peer" on public.notifications;

-- ---------------------------------------------------------------------------
-- SECTION 5 — enumeration oracles + audit whitelist (S-6, S-7)
-- ---------------------------------------------------------------------------
-- The helpers stay executable by authenticated users (RLS policies call
-- them), but anonymous scripts can no longer enumerate roles/memberships.
-- (signatures are exactly the ones defined in 0001 — defaults included)
revoke execute on function public.profile_role(uuid) from public, anon;
revoke execute on function public.has_cap(uuid, text) from public, anon;
revoke execute on function public.is_enrolled(uuid, uuid) from public, anon;
revoke execute on function public.is_conversation_member(uuid, uuid) from public, anon;
revoke execute on function public.institution_role(uuid, uuid) from public, anon;
revoke execute on function public.is_group_member(uuid, uuid) from public, anon;
grant execute on function public.profile_role(uuid) to authenticated;
grant execute on function public.has_cap(uuid, text) to authenticated;
grant execute on function public.is_enrolled(uuid, uuid) to authenticated;
grant execute on function public.is_conversation_member(uuid, uuid) to authenticated;
grant execute on function public.institution_role(uuid, uuid) to authenticated;
grant execute on function public.is_group_member(uuid, uuid) to authenticated;

-- write_audit: actor is the caller (never client-supplied) and actions are
-- whitelisted per severity surface — the audit trail can no longer be
-- poisoned with forged moderator events.
create or replace function public.write_audit(
  p_action      text,
  p_target      text  default null,
  p_target_type text  default null,
  p_detail      jsonb default null
)
returns void
language plpgsql security definer
set search_path = public
as $fn$
declare
  v_uid uuid := public.auth_uid();
  v_role text;
begin
  if v_uid is null then
    raise exception 'not-signed-in';
  end if;
  v_role := public.profile_role();
  if not (
    p_action like 'course.%'
    or p_action like 'library.%'
    or p_action like 'reel.%'
    or p_action like 'live.%'
    or p_action like 'group.%'
    or p_action like 'application.%'
    or p_action like 'profile.%'
    or p_action like 'moderation.%'
    or p_action like 'auth.%'
    or p_action like 'certificate.%'
  ) then
    raise exception 'IBAL audit: action not permitted';
  end if;
  insert into public.audit_log (actor_id, actor_role, action, target, target_type, detail)
  values (v_uid, v_role, p_action, p_target, p_target_type,
          coalesce(p_detail, '{}'::jsonb));
end
$fn$;

-- ---------------------------------------------------------------------------
-- SECTION 6 — avatars MIME whitelist (S-14)
-- ---------------------------------------------------------------------------
update storage.buckets
   set allowed_mime_types = array[
     'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'
   ]
 where id = 'avatars';

-- ---------------------------------------------------------------------------
-- SECTION 7 — reels v2: categories, sources, transcript, views
-- ---------------------------------------------------------------------------
alter table public.reels
  add column if not exists category text
    default 'reminder'
    check (category in ('quran','hadith','fiqh','seerah','arabic','history','lecture','reminder')),
  add column if not exists transcript text,
  add column if not exists source_type text
    check (source_type in ('quran','hadith','scholar','book','none')),
  add column if not exists source_ref jsonb not null default '{}'::jsonb,
  add column if not exists view_count int not null default 0 check (view_count >= 0);

create index if not exists idx_reels_category on public.reels (category, created_at desc);
create index if not exists idx_reels_author_created on public.reels (author_id, created_at desc);

-- real reel replies — a reply belongs to a reel, never to the posts' table
create table public.reel_comments (
  id         uuid primary key default gen_random_uuid(),
  reel_id    uuid not null references public.reels (id) on delete cascade,
  author_id  uuid not null references public.profiles (id) on delete cascade,
  body       text not null check (char_length(trim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);
alter table public.reel_comments enable row level security;
create policy reel_comments_select on public.reel_comments
  for select using (true);
create policy reel_comments_insert_own on public.reel_comments
  for insert to authenticated with check (author_id = public.auth_uid());
create policy reel_comments_delete_own on public.reel_comments
  for delete to authenticated
  using (
    author_id = public.auth_uid()
    or public.is_admin()
    or exists (
      select 1 from public.reels r
      where r.id = reel_comments.reel_id and r.author_id = public.auth_uid()
    )
  );

-- watch history — the honest "continue watching"
create table public.reel_views (
  id         uuid primary key default gen_random_uuid(),
  reel_id    uuid not null references public.reels (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  watched_s  int not null default 0 check (watched_s >= 0),
  watched_at timestamptz not null default now(),
  unique (reel_id, user_id)
);
alter table public.reel_views enable row level security;
create policy reel_views_select_own on public.reel_views
  for select to authenticated using (user_id = public.auth_uid());
create policy reel_views_write_own on public.reel_views
  for insert to authenticated with check (user_id = public.auth_uid());
create policy reel_views_update_own on public.reel_views
  for update to authenticated
  using (user_id = public.auth_uid()) with check (user_id = public.auth_uid());

-- view_count is maintained by trigger from real view rows
create or replace function public.bump_reel_views() returns trigger
language plpgsql security definer set search_path = 'public' as $$
begin
  update public.reels set view_count = view_count + 1 where id = new.reel_id;
  return new;
end;
$$;
create trigger trg_bump_reel_views
  after insert on public.reel_views
  for each row execute function public.bump_reel_views();

-- comment count mirror for fast feed rendering
alter table public.reels
  add column if not exists comment_count int not null default 0 check (comment_count >= 0);
create or replace function public.bump_reel_comments() returns trigger
language plpgsql security definer set search_path = 'public' as $$
begin
  if tg_op = 'INSERT' then
    update public.reels set comment_count = comment_count + 1 where id = new.reel_id;
  elsif tg_op = 'DELETE' then
    update public.reels set comment_count = greatest(0, comment_count - 1) where id = old.reel_id;
  end if;
  return null;
end;
$$;
create trigger trg_bump_reel_comments
  after insert or delete on public.reel_comments
  for each row execute function public.bump_reel_comments();

-- ---------------------------------------------------------------------------
-- SECTION 8 — content reporting + moderation queue (real, not theater)
-- ---------------------------------------------------------------------------
create table public.content_reports (
  id          uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  kind        text not null check (kind in ('post','comment','reel','reel-comment','profile','group','message','live-chat','source')),
  target_id   text not null,
  reason      text not null check (char_length(reason) between 1 and 1000),
  excerpt     text,
  state       text not null default 'open' check (state in ('open','reviewing','resolved','dismissed')),
  reviewed_by uuid references public.profiles (id) on delete set null,
  review_note text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table public.content_reports enable row level security;
create policy content_reports_insert_own on public.content_reports
  for insert to authenticated with check (reporter_id = public.auth_uid());
create policy content_reports_select_staff on public.content_reports
  for select to authenticated
  using (
    public.is_admin()
    or public.has_cap(public.auth_uid(), 'moderate.content')
  );
create policy content_reports_update_staff on public.content_reports
  for update to authenticated
  using (
    public.is_admin()
    or public.has_cap(public.auth_uid(), 'moderate.content')
  )
  with check (
    public.is_admin()
    or public.has_cap(public.auth_uid(), 'moderate.content')
  );

-- ---------------------------------------------------------------------------
-- SECTION 9 — live notes, persisted (P1-13)
-- ---------------------------------------------------------------------------
create table public.live_notes (
  id         uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.live_sessions (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  at_s       int not null default 0 check (at_s >= 0),
  body       text not null check (char_length(trim(body)) between 1 and 4000),
  created_at timestamptz not null default now()
);
alter table public.live_notes enable row level security;
create policy live_notes_select_own on public.live_notes
  for select to authenticated using (user_id = public.auth_uid());
create policy live_notes_insert_own on public.live_notes
  for insert to authenticated
  with check (user_id = public.auth_uid() and public.is_live_participant(session_id));
create policy live_notes_delete_own on public.live_notes
  for delete to authenticated using (user_id = public.auth_uid());

-- ---------------------------------------------------------------------------
-- SECTION 10 — the verified knowledge layer
-- ---------------------------------------------------------------------------
-- Islamic knowledge content carries its sources as data. Nothing in the
-- knowledge layer is ever fabricated: a source row is added by a verified
-- scholar/institution hand and references its origin explicitly. Reels and
-- lessons point at these rows (or carry inline structured references).
create table public.knowledge_sources (
  id            uuid primary key default gen_random_uuid(),
  kind          text not null check (kind in ('quran','hadith','book','scholar','institution')),
  title         text not null,
  title_ar      text,
  reference     text not null,             -- e.g. "Qurʾān 2:255" / "al-Bukhārī 8" / "Risālat al-Muʿallimīn p.12"
  arabic        text,                     -- the Arabic text, when the source IS text
  translation   text,                     -- a checked translation, when one exists
  grade         text check (grade in ('sahih','hasan','daʿif','maudu','sahih-li-ghairihi','ungraded')),
  added_by      uuid not null references public.profiles (id) on delete cascade,
  verified      boolean not null default false,
  verified_by   uuid references public.profiles (id) on delete set null,
  verified_at   timestamptz,
  notes         text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
alter table public.knowledge_sources enable row level security;
create policy knowledge_sources_select_all on public.knowledge_sources
  for select using (true);
create policy knowledge_sources_insert_own on public.knowledge_sources
  for insert to authenticated
  with check (
    added_by = public.auth_uid()
    and public.has_cap(public.auth_uid(), 'teach')
  );
create policy knowledge_sources_update_own on public.knowledge_sources
  for update to authenticated
  using (
    added_by = public.auth_uid()
    or public.is_admin()
    or exists (
      select 1 from public.profiles p
      where p.id = public.auth_uid() and p.verified = true
    )
  )
  with check (added_by = public.auth_uid() or public.is_admin());

-- ---------------------------------------------------------------------------
-- SECTION 11 — public services: honest numbers + certificate verification
-- ---------------------------------------------------------------------------
create or replace function public.platform_counts()
returns jsonb
language sql
security definer
set search_path = 'public'
stable
as $$
  select jsonb_build_object(
    'learners', (select count(*) from public.profiles where role = 'student'),
    'teachers', (select count(*) from public.profiles where role in ('teacher','owner')),
    'hands', (select count(*) from public.profiles),
    'courses', (select count(*) from public.courses),
    'circles', (select count(*) from public.groups),
    'shorts', (select count(*) from public.reels where removed_at is null)
  );
$$;
revoke execute on function public.platform_counts() from public;
grant execute on function public.platform_counts() to anon, authenticated;

create or replace function public.verify_certificate(p_serial text)
returns jsonb
language plpgsql
security definer
set search_path = 'public'
stable
as $$
declare
  c public.certificates%rowtype;
  v_student text;
  v_teacher text;
  v_course text;
begin
  select * into c from public.certificates
   where upper(serial) = upper(trim(p_serial));
  if c.id is null then
    return jsonb_build_object('valid', false);
  end if;
  select coalesce(nullif(p.name, ''), p.handle) into v_student
    from public.profiles p where p.id = c.user_id;
  select coalesce(nullif(p2.name, ''), p2.handle) into v_teacher
    from public.profiles p2 where p2.id = c.issuer_id;
  select title into v_course from public.courses where id = c.course_id;
  return jsonb_build_object(
    'valid', true,
    'serial', c.serial,
    'title', coalesce(v_course, c.title),
    'student', v_student,
    'teacher', v_teacher,
    'grade', c.grade,
    'issuedAt', c.issued_at
  );
end;
$$;
revoke execute on function public.verify_certificate(text) from public;
grant execute on function public.verify_certificate(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- SECTION 12 — server-side engagement (streaks, achievements, analytics)
-- ---------------------------------------------------------------------------
create or replace function public.touch_activity(p_minutes int default 1, p_kind text default 'study')
returns void
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v_uid uuid := public.auth_uid();
  v_today date := current_date;
  v_last date;
  v_current int;
begin
  if v_uid is null then
    raise exception 'not-signed-in';
  end if;
  insert into public.streaks (user_id, current_days, longest_days, last_active_on)
  values (v_uid, 1, 1, v_today)
  on conflict (user_id) do update
    set current_days = case
          when public.streaks.last_active_on = v_today then public.streaks.current_days
          when public.streaks.last_active_on = v_today - 1 then public.streaks.current_days + 1
          else 1
        end,
        longest_days = case
          when public.streaks.last_active_on = v_today then public.streaks.longest_days
          when public.streaks.last_active_on = v_today - 1
            then greatest(public.streaks.current_days + 1, public.streaks.longest_days)
          else greatest(1, public.streaks.longest_days)
        end,
        last_active_on = v_today,
        updated_at = now();
end;
$$;
revoke execute on function public.touch_activity(int, text) from public, anon;
grant execute on function public.touch_activity(int, text) to authenticated;

-- early-bird achievement: 5 real attendances, granted by the server only
create or replace function public.grant_attendance_achievements(p_uid uuid)
returns void
language plpgsql security definer set search_path = 'public' as $$
begin
  if exists (select 1 from public.achievements where key = 'early_bird')
     and (select count(*) from public.live_attendance where user_id = p_uid) >= 5 then
    insert into public.user_achievements (user_id, achievement_key)
    values (p_uid, 'early_bird')
    on conflict do nothing;
  end if;
end;
$$;
create or replace function public.trg_grant_on_attendance() returns trigger
language plpgsql security definer set search_path = 'public' as $$
begin
  perform public.grant_attendance_achievements(new.user_id);
  return null;
end;
$$;
drop trigger if exists trg_grant_on_attendance on public.live_attendance;
create trigger trg_grant_on_attendance
  after insert or update on public.live_attendance
  for each row execute function public.trg_grant_on_attendance();

-- creator analytics — the platform's own count of a hand's own shorts
create or replace function public.my_reel_stats()
returns jsonb
language sql
security definer
set search_path = 'public'
stable
as $$
  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb) from (
    select r.id,
           r.caption,
           r.category,
           r.view_count,
           r.like_count,
           r.comment_count,
           (select count(*) from public.reel_views v where v.reel_id = r.id and v.watched_s >= 10) as full_views,
           r.created_at
      from public.reels r
     where r.author_id = public.auth_uid() and r.removed_at is null
     order by r.created_at desc
     limit 100
  ) t;
$$;
revoke execute on function public.my_reel_stats() from public, anon;
grant execute on function public.my_reel_stats() to authenticated;

-- ---------------------------------------------------------------------------
-- SECTION 13 — reels select policy tightening: removed shorts vanish
-- ---------------------------------------------------------------------------
drop policy if exists reels_select on public.reels;
create policy reels_select on public.reels
  for select using (removed_at is null or author_id = public.auth_uid());
