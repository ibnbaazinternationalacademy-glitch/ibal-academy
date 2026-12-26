-- 0005_course_certificate_rpc.sql
-- THE COMPLETION CEREMONY — a student who has really finished every
-- lesson claims the certificate themselves; the database verifies the
-- completion honestly (SECURITY DEFINER checks, then writes) and the
-- course's teacher stands as issuer in the record. No row, no serial;
-- the certificate exists only where the work exists.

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
  select teacher_id, title into v_teacher, v_title from public.courses where id = p_course;
  if v_teacher is null then
    raise exception 'course-not-found';
  end if;
  if exists (select 1 from public.certificates where user_id = v_uid and title = v_title) then
    return 'already-issued';
  end if;
  v_serial := 'IBAL-' || to_char(now(), 'YYYY') || '-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8));
  insert into public.certificates (user_id, title, issuer_id, serial, grade)
  values (v_uid, v_title, v_teacher, v_serial, 'Complete');
  return v_serial;
end;
$$;

grant execute on function public.issue_course_certificate(uuid) to authenticated;
