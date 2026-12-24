-- 0008_certificate_course_binding.sql
-- THE CEREMONY'S DEDUP LAW, CORRECTED — the certificate belonged to a
-- TITLE, so two different courses could never both mint for one student
-- (the second claim came back 'already-issued' because a prior course
-- shared its name). A certificate belongs to a COURSE. The table gains
-- course_id; the ceremony dedups on (user_id, course_id) and writes the
-- binding; teacher-issued honors (no course) keep course_id null and
-- are untouched by the unique law.

alter table public.certificates
  add column if not exists course_id uuid references public.courses(id) on delete set null;

create unique index if not exists certificates_one_per_course
  on public.certificates (user_id, course_id)
  where course_id is not null;

create or replace function public.issue_course_certificate(p_course uuid)
returns text
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_uid uuid := public.auth_uid();
  v_total int;
  v_done int;
  v_teacher uuid;
  v_title text;
  v_serial text;
begin
  if v_uid is null then
    raise exception 'not-signed-in';
  end if;

  select count(*) into v_total from public.lessons where course_id = p_course;
  select count(*) into v_done
    from public.lesson_completions c
    join public.lessons l on l.id = c.lesson_id
    where l.course_id = p_course and c.user_id = v_uid;
  if v_total = 0 or v_done < v_total then
    raise exception 'course-not-complete';
  end if;

  select teacher_id, title into v_teacher, v_title
    from public.courses where id = p_course;
  if v_teacher is null then
    raise exception 'course-not-found';
  end if;

  -- the law: one ceremony mint per (student, course) — title collisions
  -- across different courses can never silence a second completion
  if exists (select 1 from public.certificates
             where user_id = v_uid and course_id = p_course) then
    return 'already-issued';
  end if;

  v_serial := 'IBAL-' || to_char(now(), 'YYYY') || '-'
    || upper(substr(md5(random()::text || clock_timestamp()::text || v_uid::text), 1, 8));

  insert into public.certificates (user_id, title, issuer_id, course_id, serial)
  values (v_uid, v_title, v_teacher, p_course, v_serial);

  return v_serial;
end;
$$;

grant execute on function public.issue_course_certificate(uuid) to authenticated;
