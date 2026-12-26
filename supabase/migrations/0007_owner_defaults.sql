-- 0007_owner_defaults.sql
-- THE OWNER-COLUMN LAW, KEPT BY THE DATABASE ITSELF — every ledger row
-- names its own hand by default (auth.uid()), so a write that forgets
-- to carry the hand still signs itself truthfully, and the RLS policies
-- that compare the column to auth.uid() can never be defeated by an
-- omitted field. The app names the hand explicitly in cloud.ts; the
-- default is the safety net beneath the law, not a substitute for it.
--
-- Tables touched (the academy ledger + the live memory + the shorts
-- wall + the circles' voices + the saved shelf):
--   enrollments, lesson_completions, saved_items, live_attendance,
--   live_registrations, reel_likes            → user_id
--   group_threads, group_thread_replies, reels → author_id
--   live_sessions                              → host_id
--   live_chat_messages                         → sender_id

alter table public.enrollments           alter column user_id   set default auth.uid();
alter table public.lesson_completions    alter column user_id   set default auth.uid();
alter table public.saved_items           alter column user_id   set default auth.uid();
alter table public.live_attendance       alter column user_id   set default auth.uid();
alter table public.live_registrations    alter column user_id   set default auth.uid();
alter table public.reel_likes            alter column user_id   set default auth.uid();
alter table public.group_threads         alter column author_id set default auth.uid();
alter table public.group_thread_replies  alter column author_id set default auth.uid();
alter table public.reels                 alter column author_id set default auth.uid();
alter table public.live_sessions         alter column host_id   set default auth.uid();
alter table public.live_chat_messages    alter column sender_id set default auth.uid();
