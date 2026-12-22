-- ============================================================================
-- IBAL — 0002_storage.sql
-- Storage buckets + row level security on storage.objects.
--
-- Authorization convention: the FIRST path segment of every object name is an
-- id that the policy authorizes against. Write policies additionally require
-- that segment to equal auth.uid() wherever the uploader is a person.
--
--   avatars              {uid}/{file}                          public read
--   chat-media           {uid}/{conversation-id}/{file}        conversation members
--   voice-notes          {uid}/{conversation-id}/{file}        conversation members
--   lesson-videos        {course-id}/{lesson-n}/{file}         enrolled / teacher / admin
--   replays              {session-id}/{file}                   registrant / enrollee / host / admin
--   live-recordings      {session-id}/{file}                   service_role only (no policies)
--   library-documents    {uid}/{file}                          authenticated read; teacher write
--   group-resources      {uid}/{group-id}/{file}               group members
--   institution-documents{institution-id}/{file}               admin only
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Buckets (idempotent)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('avatars',               'avatars',               true,  2097152,    null),
  ('chat-media',            'chat-media',            false, 26214400,   null),
  ('voice-notes',           'voice-notes',           false, 10485760,   null),
  ('lesson-videos',         'lesson-videos',         false, 2147483648, null),
  ('replays',               'replays',               false, 2147483648, null),
  ('library-documents',     'library-documents',     false, 52428800,   null),
  ('group-resources',       'group-resources',       false, 52428800,   null),
  ('live-recordings',       'live-recordings',       false, 5368709120, null),
  ('institution-documents', 'institution-documents', false, 52428800,   null)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- avatars — owner writes, everyone reads (public bucket)
-- ---------------------------------------------------------------------------
create policy "ibal_avatars_select_public"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'avatars');

create policy "ibal_avatars_insert_owner"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "ibal_avatars_update_owner"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "ibal_avatars_delete_owner"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ---------------------------------------------------------------------------
-- chat-media & voice-notes — {uid}/{conversation-id}/...
-- write: first segment must be the uploader's uid and they must be a member
-- read:  any conversation member (conversation id = second segment)
-- ---------------------------------------------------------------------------
create policy "ibal_chat_media_select_member"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'chat-media'
    and (storage.foldername(name))[2] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and public.is_conversation_member(((storage.foldername(name))[2])::uuid)
  );

create policy "ibal_chat_media_insert_member"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'chat-media'
    and (storage.foldername(name))[1] = auth.uid()::text
    and (storage.foldername(name))[2] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and public.is_conversation_member(((storage.foldername(name))[2])::uuid)
  );

create policy "ibal_chat_media_update_member"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'chat-media'
    and (storage.foldername(name))[1] = auth.uid()::text
    and (storage.foldername(name))[2] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and public.is_conversation_member(((storage.foldername(name))[2])::uuid)
  )
  with check (
    bucket_id = 'chat-media'
    and (storage.foldername(name))[1] = auth.uid()::text
    and (storage.foldername(name))[2] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and public.is_conversation_member(((storage.foldername(name))[2])::uuid)
  );

create policy "ibal_chat_media_delete_member"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'chat-media'
    and (storage.foldername(name))[1] = auth.uid()::text
    and (storage.foldername(name))[2] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and public.is_conversation_member(((storage.foldername(name))[2])::uuid)
  );

create policy "ibal_voice_notes_select_member"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'voice-notes'
    and (storage.foldername(name))[2] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and public.is_conversation_member(((storage.foldername(name))[2])::uuid)
  );

create policy "ibal_voice_notes_insert_member"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'voice-notes'
    and (storage.foldername(name))[1] = auth.uid()::text
    and (storage.foldername(name))[2] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and public.is_conversation_member(((storage.foldername(name))[2])::uuid)
  );

create policy "ibal_voice_notes_update_member"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'voice-notes'
    and (storage.foldername(name))[1] = auth.uid()::text
    and (storage.foldername(name))[2] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and public.is_conversation_member(((storage.foldername(name))[2])::uuid)
  )
  with check (
    bucket_id = 'voice-notes'
    and (storage.foldername(name))[1] = auth.uid()::text
    and (storage.foldername(name))[2] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and public.is_conversation_member(((storage.foldername(name))[2])::uuid)
  );

create policy "ibal_voice_notes_delete_member"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'voice-notes'
    and (storage.foldername(name))[1] = auth.uid()::text
    and (storage.foldername(name))[2] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and public.is_conversation_member(((storage.foldername(name))[2])::uuid)
  );

-- ---------------------------------------------------------------------------
-- lesson-videos — {course-id}/...
-- read: enrolled in the course, its teacher, or admin
-- write: the course's teacher or admin (path must name their course)
-- ---------------------------------------------------------------------------
create policy "ibal_lesson_videos_select_enrolled"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'lesson-videos'
    and (storage.foldername(name))[1] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and (
      public.is_enrolled(((storage.foldername(name))[1])::uuid)
      or public.is_admin()
      or exists (
        select 1 from public.courses c
        where c.id = ((storage.foldername(name))[1])::uuid
          and c.teacher_id = auth.uid()
      )
    )
  );

create policy "ibal_lesson_videos_insert_teacher"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'lesson-videos'
    and (storage.foldername(name))[1] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and (
      public.is_admin()
      or (
        public.has_cap(auth.uid(), 'teach')
        and exists (
          select 1 from public.courses c
          where c.id = ((storage.foldername(name))[1])::uuid
            and c.teacher_id = auth.uid()
        )
      )
    )
  );

create policy "ibal_lesson_videos_update_teacher"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'lesson-videos'
    and (storage.foldername(name))[1] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and (
      public.is_admin()
      or (
        public.has_cap(auth.uid(), 'teach')
        and exists (
          select 1 from public.courses c
          where c.id = ((storage.foldername(name))[1])::uuid
            and c.teacher_id = auth.uid()
        )
      )
    )
  )
  with check (
    bucket_id = 'lesson-videos'
    and (storage.foldername(name))[1] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and (
      public.is_admin()
      or (
        public.has_cap(auth.uid(), 'teach')
        and exists (
          select 1 from public.courses c
          where c.id = ((storage.foldername(name))[1])::uuid
            and c.teacher_id = auth.uid()
        )
      )
    )
  );

create policy "ibal_lesson_videos_delete_teacher"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'lesson-videos'
    and (storage.foldername(name))[1] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and (
      public.is_admin()
      or (
        public.has_cap(auth.uid(), 'teach')
        and exists (
          select 1 from public.courses c
          where c.id = ((storage.foldername(name))[1])::uuid
            and c.teacher_id = auth.uid()
        )
      )
    )
  );

-- ---------------------------------------------------------------------------
-- replays — {session-id}/...
-- read: session host, registered participant, enrollee of session course, admin
-- write: session host (or admin)
-- ---------------------------------------------------------------------------
create policy "ibal_replays_select_participant"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'replays'
    and (storage.foldername(name))[1] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and (
      exists (
        select 1 from public.live_sessions s
        where s.id = ((storage.foldername(name))[1])::uuid
          and s.host_id = auth.uid()
      )
      or exists (
        select 1 from public.live_registrations r
        where r.session_id = ((storage.foldername(name))[1])::uuid
          and r.user_id = auth.uid()
      )
      or exists (
        select 1 from public.live_sessions s2
        where s2.id = ((storage.foldername(name))[1])::uuid
          and s2.course_id is not null
          and public.is_enrolled(s2.course_id)
      )
      or public.is_admin()
    )
  );

create policy "ibal_replays_insert_host"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'replays'
    and (storage.foldername(name))[1] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and (
      public.is_admin()
      or (
        public.has_cap(auth.uid(), 'host.live')
        and exists (
          select 1 from public.live_sessions s
          where s.id = ((storage.foldername(name))[1])::uuid
            and s.host_id = auth.uid()
        )
      )
    )
  );

create policy "ibal_replays_update_host"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'replays'
    and (storage.foldername(name))[1] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and (
      public.is_admin()
      or exists (
        select 1 from public.live_sessions s
        where s.id = ((storage.foldername(name))[1])::uuid
          and s.host_id = auth.uid()
      )
    )
  )
  with check (
    bucket_id = 'replays'
    and (storage.foldername(name))[1] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and (
      public.is_admin()
      or exists (
        select 1 from public.live_sessions s
        where s.id = ((storage.foldername(name))[1])::uuid
          and s.host_id = auth.uid()
      )
    )
  );

create policy "ibal_replays_delete_host"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'replays'
    and (storage.foldername(name))[1] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and (
      public.is_admin()
      or exists (
        select 1 from public.live_sessions s
        where s.id = ((storage.foldername(name))[1])::uuid
          and s.host_id = auth.uid()
      )
    )
  );

-- ---------------------------------------------------------------------------
-- live-recordings — service_role ONLY.
-- Intentionally NO policies for anon/authenticated: RLS deny-by-default.
-- Recordings are uploaded/processed by server jobs holding the service key.
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- library-documents — {uid}/...
-- read: any authenticated user; write: owner of the prefix with teach cap/admin
-- ---------------------------------------------------------------------------
create policy "ibal_library_select_authenticated"
  on storage.objects for select to authenticated
  using (bucket_id = 'library-documents');

create policy "ibal_library_insert_teacher"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'library-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
    and (public.has_cap(auth.uid(), 'teach') or public.is_admin())
  );

create policy "ibal_library_update_teacher"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'library-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
    and (public.has_cap(auth.uid(), 'teach') or public.is_admin())
  )
  with check (
    bucket_id = 'library-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
    and (public.has_cap(auth.uid(), 'teach') or public.is_admin())
  );

create policy "ibal_library_delete_teacher"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'library-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
    and (public.has_cap(auth.uid(), 'teach') or public.is_admin())
  );

-- ---------------------------------------------------------------------------
-- group-resources — {uid}/{group-id}/...
-- read: group members; write: member whose uid is the first segment
-- ---------------------------------------------------------------------------
create policy "ibal_group_resources_select_member"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'group-resources'
    and (storage.foldername(name))[2] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and public.is_group_member(((storage.foldername(name))[2])::uuid)
  );

create policy "ibal_group_resources_insert_member"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'group-resources'
    and (storage.foldername(name))[1] = auth.uid()::text
    and (storage.foldername(name))[2] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and public.is_group_member(((storage.foldername(name))[2])::uuid)
  );

create policy "ibal_group_resources_update_member"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'group-resources'
    and (storage.foldername(name))[1] = auth.uid()::text
    and (storage.foldername(name))[2] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and public.is_group_member(((storage.foldername(name))[2])::uuid)
  )
  with check (
    bucket_id = 'group-resources'
    and (storage.foldername(name))[1] = auth.uid()::text
    and (storage.foldername(name))[2] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and public.is_group_member(((storage.foldername(name))[2])::uuid)
  );

create policy "ibal_group_resources_delete_member"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'group-resources'
    and (storage.foldername(name))[1] = auth.uid()::text
    and (storage.foldername(name))[2] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and public.is_group_member(((storage.foldername(name))[2])::uuid)
  );

-- ---------------------------------------------------------------------------
-- institution-documents — {institution-id}/... — admin only
-- ---------------------------------------------------------------------------
create policy "ibal_inst_docs_select_admin"
  on storage.objects for select to authenticated
  using (bucket_id = 'institution-documents' and public.is_admin());

create policy "ibal_inst_docs_insert_admin"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'institution-documents' and public.is_admin());

create policy "ibal_inst_docs_update_admin"
  on storage.objects for update to authenticated
  using (bucket_id = 'institution-documents' and public.is_admin())
  with check (bucket_id = 'institution-documents' and public.is_admin());

create policy "ibal_inst_docs_delete_admin"
  on storage.objects for delete to authenticated
  using (bucket_id = 'institution-documents' and public.is_admin());
