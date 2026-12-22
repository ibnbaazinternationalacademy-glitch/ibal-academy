-- ============================================================================
-- IBAL — seed.sql (DEMO DATA — idempotent)
--
-- Safe to re-run: every insert is guarded by ON CONFLICT DO NOTHING or
-- NOT EXISTS. All ids are fixed UUID literals so reruns hit the same rows.
--
-- DEMO LOGIN (local dev only): password for every seeded account is
--   IbalDemo!2024
-- DO NOT run this against a production project unless you accept demo rows.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Feature flags (4)
-- ---------------------------------------------------------------------------
insert into public.feature_flags (key, label, note, enabled) values
  ('social.reels',    'Reels feed',        'Short vertical reels feed with summaries.', true),
  ('live.polls',      'Live polls',        'Host-run polls inside live sessions.',      true),
  ('live.qa',         'Live Q&A',          'Upvoted Q&A queue with host answers.',      true),
  ('growth.invite',   'Invite growth loop','Invite codes for friends & classmates.',    true)
on conflict (key) do nothing;

-- ---------------------------------------------------------------------------
-- 2. Achievements (8)
-- ---------------------------------------------------------------------------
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
   '{"type":"library_items","gte":3}')
on conflict (key) do nothing;

-- ---------------------------------------------------------------------------
-- 3. Demo auth users (profiles are auto-created by trg_on_auth_user_created)
--    Fixed UUID literals keep the seed deterministic & re-runnable.
-- ---------------------------------------------------------------------------
insert into auth.users
  (id, instance_id, aud, role, email, encrypted_password,
   email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data)
select u.id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
       u.email, crypt('IbalDemo!2024', gen_salt('bf')),
       now(), now(), now(),
       '{"provider":"email","providers":["email"]}'::jsonb,
       u.meta
from (values
  ('11111111-1111-4111-8111-111111111101'::uuid, 'admin@ibal.demo',
   '{"name":"IBAL Admin","name_ar":"مدير المنصة"}'::jsonb),
  ('11111111-1111-4111-8111-111111111102'::uuid, 'yusuf@ibal.demo',
   '{"name":"Yusuf Rahman","name_ar":"يوسف رحمن"}'::jsonb),
  ('11111111-1111-4111-8111-111111111103'::uuid, 'maryam@ibal.demo',
   '{"name":"Maryam Siddiqui","name_ar":"مريم صديقي"}'::jsonb),
  ('11111111-1111-4111-8111-111111111104'::uuid, 'owner@ibal.demo',
   '{"name":"Umar Aziz","name_ar":"عمر عزيز"}'::jsonb),
  ('11111111-1111-4111-8111-111111111105'::uuid, 'talib@ibal.demo',
   '{"name":"Talib Idris","name_ar":"طالب إدريس"}'::jsonb)
) as u(id, email, meta)
where not exists (select 1 from auth.users a where a.email = u.email);

-- Elevate demo roles.
-- Runs as postgres / service_role, which the profiles guard trigger allows.
update public.profiles set role = 'admin',    handle = 'ibal-admin', verified = true,
       arabic_level = 'advanced', goal_minutes = 45, intention = 'Serve the platform'
 where id = '11111111-1111-4111-8111-111111111101';
update public.profiles set role = 'teacher',  handle = 'ustadh-yusuf', verified = true,
       arabic_level = 'advanced', goal_minutes = 60, intention = 'Teach tajweed with ihsan',
       interests = '{tajweed,quran}'
 where id = '11111111-1111-4111-8111-111111111102';
update public.profiles set role = 'teacher',  handle = 'ustadha-maryam', verified = true,
       arabic_level = 'advanced', goal_minutes = 50, intention = 'Make seerah come alive',
       interests = '{seerah,history}'
 where id = '11111111-1111-4111-8111-111111111103';
update public.profiles set role = 'owner',    handle = 'bayt-umar', verified = true,
       arabic_level = 'intermediate', intention = 'Grow Bayt al-Ulum online'
 where id = '11111111-1111-4111-8111-111111111104';
update public.profiles set handle = 'talib-idris', arabic_level = 'beginner', goal_minutes = 30,
       intention = 'Learn tajweed properly this year',
       interests = '{tajweed,hifz}'
 where id = '11111111-1111-4111-8111-111111111105';

-- ---------------------------------------------------------------------------
-- 4. Institutions (4, verified)
-- ---------------------------------------------------------------------------
insert into public.institutions (id, name, name_ar, about, est_year, plan, verified, verified_at) values
  ('22222222-2222-4222-8222-222222222201', 'Bayt al-Ulum',     'بيت العلم',
   'A traditional seminary bridging classical scholarship and online learning.', 1998, 'campus',  true, now()),
  ('22222222-2222-4222-8222-222222222202', 'Madrasat al-Noor', 'مدرسة النور',
   'Community madrasa focused on quranic literacy for beginners.',              2005, 'open',    true, now()),
  ('22222222-2222-4222-8222-222222222203', 'Dar al-Hadith',    'دار الحديث',
   'Specialized institute for hadith sciences and memorization.',               1985, 'charter', true, now()),
  ('22222222-2222-4222-8222-222222222204', 'Markaz al-Tajweed','مركز التجويد',
   'Dedicated center for tajweed teacher certification.',                       2012, 'open',    true, now())
on conflict (id) do nothing;

-- Institution membership: Umar owns Bayt al-Ulum; Maryam teaches there.
insert into public.institution_members (institution_id, user_id, member_role, status) values
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111104', 'owner',   'active'),
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111103', 'teacher', 'active'),
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111105', 'student', 'active'),
  ('22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111102', 'teacher', 'active')
on conflict (institution_id, user_id) do nothing;

-- ---------------------------------------------------------------------------
-- 5. Sample application — Talib applied to become a teacher (pending).
--    Reviewers (admin) approve this through the applications workflow.
-- ---------------------------------------------------------------------------
insert into public.applications (id, applicant_id, kind, institution_id, note, status) values
  ('66666666-6666-4666-8666-666666666601',
   '11111111-1111-4111-8111-111111111105',
   'teacher',
   '22222222-2222-4222-8222-222222222201',
   'Completed tajweed ijazah prep; requesting teacher access to run hifz circles.',
   'pending')
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- 6. Courses (8) — teachers are Yusuf (…102) and Maryam (…103)
-- ---------------------------------------------------------------------------
insert into public.courses
  (id, slug, title, title_ar, teacher_id, institution_id, category,
   lessons_count, lesson_minutes, rating, students_count, level, lang, about) values
  ('33333333-3333-4333-8333-333333333301', 'tajweed-al-mulk',
   'Tajweed al-Mulk', 'تجويد الملك',
   '11111111-1111-4111-8111-111111111102', '22222222-2222-4222-8222-222222222201',
   'tajweed', 12, 20, 4.90, 128, 'beginner', 'ar',
   'Master the articulation points and rules of recitation with precision.'),
  ('33333333-3333-4333-8333-333333333302', 'fiqh-al-ibadat',
   'Fiqh al-Ibadat', 'فقه العبادات',
   '11111111-1111-4111-8111-111111111102', '22222222-2222-4222-8222-222222222201',
   'fiqh', 16, 25, 4.80, 96, 'intermediate', 'ar',
   'Purification, prayer, zakat, fasting and hajj — the fiqh of worship.'),
  ('33333333-3333-4333-8333-333333333303', 'seerah-al-nabawiyyah',
   'Al-Seerah al-Nabawiyyah', 'السيرة النبوية',
   '11111111-1111-4111-8111-111111111103', null,
   'seerah', 20, 25, 4.95, 210, 'beginner', 'ar',
   'The life of the Prophet ﷺ told as a connected narrative.'),
  ('33333333-3333-4333-8333-333333333304', 'arabic-nahw-foundations',
   'Arabic: Nahw Foundations', 'أسس النحو',
   '11111111-1111-4111-8111-111111111103', null,
   'arabic', 18, 30, 4.70, 143, 'beginner', 'ar',
   'Grammar foundations for understanding the quranic text.'),
  ('33333333-3333-4333-8333-333333333305', 'tafsir-juz-amma',
   'Tafsir of Juz Amma', 'تفسير جزء عمّ',
   '11111111-1111-4111-8111-111111111102', '22222222-2222-4222-8222-222222222202',
   'tafsir', 10, 22, 4.85, 172, 'intermediate', 'ar',
   'The short surahs we recite most — opened with classical tafsir.'),
  ('33333333-3333-4333-8333-333333333306', 'riyad-us-saliheen',
   'Riyad us-Saliheen', 'رياض الصالحين',
   '11111111-1111-4111-8111-111111111103', null,
   'hadith', 14, 20, 4.75, 88, 'intermediate', 'ar',
   'Gardens of the righteous — hadith on character and worship.'),
  ('33333333-3333-4333-8333-333333333307', 'aqidah-tahawiyyah',
   'Aqidah Tahawiyyah', 'العقيدة الطحاوية',
   '11111111-1111-4111-8111-111111111102', null,
   'aqidah', 12, 28, 4.60, 64, 'advanced', 'ar',
   'Creed made clear through al-Tahawi''s classical text.'),
  ('33333333-3333-4333-8333-333333333308', 'quran-memorization-lab',
   'Quran Memorization Lab', 'مختبر الحفظ',
   '11111111-1111-4111-8111-111111111103', null,
   'hifz', 24, 15, 4.90, 301, 'beginner', 'ar',
   'A spaced-repetition driven hifz workshop with weekly muraja''ah.')
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- 7. Lessons for course 1 (Tajweed al-Mulk)
-- ---------------------------------------------------------------------------
insert into public.lessons (id, course_id, n, title, minutes, transcript) values
  ('44444444-4444-4444-8444-444444444401',
   '33333333-3333-4333-8333-333333333301', 1,
   'Introduction & the etiquette of recitation', 15,
   '{"ar":"أهلاً بك في أول درس…","en":"Welcome to the first lesson…"}'),
  ('44444444-4444-4444-8444-444444444402',
   '33333333-3333-4333-8333-333333333301', 2,
   'Makharij: articulation points overview', 20,
   '{"ar":"مخارج الحروف…","en":"The articulation points of letters…"}'),
  ('44444444-4444-4444-8444-444444444403',
   '33333333-3333-4333-8333-333333333301', 3,
   'Rules of Noon: idgham, ikhfa, iqlab, izhar', 25,
   '{"ar":"أحكام النون الساكنة والتنوين…","en":"Rules of the silent noon and tanween…"}'),
  ('44444444-4444-4444-8444-444444444404',
   '33333333-3333-4333-8333-333333333301', 4,
   'Rules of Meem & qalqalah', 20,
   '{"ar":"أحكام الميم الساكنة والقلقلة…","en":"Rules of the silent meem and qalqalah…"}'),
  ('44444444-4444-4444-8444-444444444405',
   '33333333-3333-4333-8333-333333333301', 5,
   'Madd: lengths and applications', 22,
   '{"ar":"أنواع المدود ومدادها…","en":"Types of elongation and their counts…"}')
on conflict (course_id, n) do nothing;

-- ---------------------------------------------------------------------------
-- 8. Library items (6)
-- ---------------------------------------------------------------------------
insert into public.library_items
  (id, title, author_id, kind, meta, pages, cover_seed, file_path) values
  ('55555555-5555-4555-8555-555555555501', 'Riyad us-Saliheen (annotated)',
   '11111111-1111-4111-8111-111111111103', 'book',
   '{"lang":"ar","translator":null}', 640, 'riyad-saliheen', null),
  ('55555555-5555-4555-8555-555555555502', 'Tafsir Ibn Kathir — Juz Amma',
   '11111111-1111-4111-8111-111111111102', 'book',
   '{"lang":"ar","volumes":1}', 412, 'tafsir-juz-amma', null),
  ('55555555-5555-4555-8555-555555555503', 'Tajweed Primer — charts & drills',
   '11111111-1111-4111-8111-111111111102', 'pdf',
   '{"lang":"en","format":"a4"}', 48, 'tajweed-primer', null),
  ('55555555-5555-4555-8555-555555555504', 'The Effects of Prayer on the Heart',
   '11111111-1111-4111-8111-111111111103', 'research',
   '{"lang":"en","peer_reviewed":true}', 22, 'effects-prayer', null),
  ('55555555-5555-4555-8555-555555555505', 'How Hadith Were Authenticated',
   '11111111-1111-4111-8111-111111111101', 'article',
   '{"lang":"en","reading_minutes":14}', null, 'hadith-auth', null),
  ('55555555-5555-4555-8555-555555555506', 'Tarteel Audio Drills — Noon Rules',
   '11111111-1111-4111-8111-111111111102', 'audio',
   '{"lang":"ar","tracks":9}', null, 'tarteel-drills', null)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- 9. Small demo extras — streak + enrollment + saved course for Talib
-- ---------------------------------------------------------------------------
insert into public.enrollments (user_id, course_id, current_lesson_n, progress_pct) values
  ('11111111-1111-4111-8111-111111111105', '33333333-3333-4333-8333-333333333301', 3, 16.67)
on conflict (user_id, course_id) do nothing;

insert into public.streaks (user_id, current_days, longest_days, last_active_on) values
  ('11111111-1111-4111-8111-111111111105', 4, 9, current_date)
on conflict (user_id) do nothing;

insert into public.saved_items (user_id, entity_type, entity_id) values
  ('11111111-1111-4111-8111-111111111105', 'course', '33333333-3333-4333-8333-333333333301')
on conflict (user_id, entity_type, entity_id) do nothing;
