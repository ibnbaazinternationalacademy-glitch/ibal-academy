-- 0004_media_and_notifications.sql
-- WHAT THE APP SHIPS TODAY: real uploads and real peer notifications.
--
-- 1) THE REELS BUCKET — reels.video_path needs real bytes somewhere.
--    Convention: {author-uid}/{reel-id}/{file} — the first segment is
--    the author (writes are author-only), reads are authenticated-wide
--    because the reels wall is a signed-in surface.
-- 2) PEER NOTIFICATIONS — notifications had no INSERT policy (a
--    service-only table by design). The social legs now write them
--    directly (comment / like / reaction / follow), so the policy is
--    opened narrowly: authenticated hands may notify OTHER hands
--    only, in the social kinds the app actually emits. No self-notify,
--    no arbitrary kinds, no anonymous writes.

-- ---------------------------------------------------------------------------
-- reels bucket
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('reels', 'reels', false, 209715200, null)
on conflict (id) do nothing;

create policy "ibal_reels_select_authenticated"
  on storage.objects for select to authenticated
  using (bucket_id = 'reels');

create policy "ibal_reels_insert_author"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'reels'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "ibal_reels_delete_author"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'reels'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ---------------------------------------------------------------------------
-- peer notifications — narrow, honest, no self-notify
-- ---------------------------------------------------------------------------
create policy "notifications_insert_peer"
  on public.notifications for insert to authenticated
  with check (
    user_id <> auth_uid()
    and category in ('social', 'learning', 'live')
    and kind in ('comment', 'like', 'reaction', 'follow', 'enroll', 'live-open')
  );

-- ---------------------------------------------------------------------------
-- reel likes keep their own count — the count column is the likes' truth
-- ---------------------------------------------------------------------------
create or replace function public.bump_reel_likes() returns trigger
language plpgsql security definer set search_path to 'public' as $$
begin
  if (tg_op = 'INSERT') then
    update public.reels set like_count = like_count + 1 where id = new.reel_id;
    return new;
  elsif (tg_op = 'DELETE') then
    update public.reels set like_count = greatest(0, like_count - 1) where id = old.reel_id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists reel_likes_bump on public.reel_likes;
create trigger reel_likes_bump
  after insert or delete on public.reel_likes
  for each row execute function public.bump_reel_likes();
