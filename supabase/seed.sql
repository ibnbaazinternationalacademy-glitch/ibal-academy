-- ============================================================================
-- IBAL — the honest seed.
--
-- THE HONESTY LAW (production contract): no fictional users, no fictional
-- institutions, no fabricated courses, ratings, enrollments or streaks —
-- ever. A fresh environment starts empty and real hands fill it through
-- the app's own flows.
--
-- WHAT REMAINS HERE (and why it is not user data):
--   * the achievements catalog — the platform's own definitions of what
--     an achievement IS. Like a schema, it is configuration, not content.
--
-- WHAT LEFT (see migration 0012_demo_purge.sql):
--   Demo logins (admin@ibal.demo … IbalDemo!2024), the fictional
--   university (Bayt al-Ulum & co., 8 courses with invented ratings and
--   student counts), demo enrollments, streaks and saves. If you need a
--   local test world, create it through the app itself, or write your own
--   uncommitted local seed — never commit one.
--
-- ADMIN PROVISIONING (the only privileged step, run once per environment):
--   Admin is granted by SQL, never by the UI. After a real person has
--   signed up once through the app:
--     update public.profiles
--        set role = 'admin', verified = true
--      where id = (select id from auth.users where email = 'THEIR_EMAIL');
--   (Runs as postgres / service_role — the profiles guard trigger allows it.)
-- ============================================================================

insert into public.achievements (key, label, note, criteria) values
  ('first_steps',       'First Steps',        'Completed your very first lesson.',
   '{"type":"lesson_completions","gte":1}'),
  ('week_streak',       'Steadfast Week',     'Learned 7 days in a row.',
   '{"type":"streak","gte":7}'),
  ('month_streak',      'Moon-to-Moon',       'Learned 30 days in a row.',
   '{"type":"streak","gte":30}'),
  ('quiz_ace',          'Quiz Ace',           'Answered 10 quiz questions correctly in a row.',
   '{"type":"quiz_streak","gte":10}'),
  ('hafiz_juz_amma',    'Hafiz of Juz Amma',  'Memorized all of Juz Amma.',
   '{"type":"memorization","surah_range":[78,114]}'),
  ('community_voice',   'Community Voice',    'Shared your first benefit with the community.',
   '{"type":"posts","gte":1}'),
  ('early_bird',        'Early Bird',         'Attended 5 live sessions on time.',
   '{"type":"live_attendance","gte":5}'),
  ('knowledge_sharer',  'Knowledge Sharer',   'Published 3 library items.',
   '{"type":"library_items","gte":3}'),
  ('first_reel',        'First Light',        'Published your first short.',
   '{"type":"reels","gte":1}')
on conflict (key) do nothing;
