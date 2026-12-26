-- 0006_roster_visibility.sql
-- THE ROSTER'S LAW — a teacher may see the seats taken in their own
-- course (name and progress only, never more), because a classroom
-- cannot be taught from behind a wall. The student's OWN row remains
-- theirs alone to alter; the teacher only reads.

create policy "enrollments_select_course_teacher"
  on public.enrollments for select to authenticated
  using (
    exists (
      select 1 from public.courses c
      where c.id = course_id and c.teacher_id = auth_uid()
    )
  );
