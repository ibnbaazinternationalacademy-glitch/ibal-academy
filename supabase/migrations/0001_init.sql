-- ============================================================================
-- IBAL — 0001_init.sql
-- Supabase / Postgres 15 production schema.
--
--   • 56 public tables, every one with RLS enabled (deny-by-default)
--   • Role system: student / teacher / owner / staff / moderator / admin
--   • CRITICAL: profiles.role / status / verified are protected by trigger.
--     Teacher & owner elevation happens ONLY through `applications` review.
--     Admin is provisioned manually via SQL / service_role, never from the UI.
--   • audit_log is append-only (INSERT only via SECURITY DEFINER RPC/triggers)
--
-- NOTE: `force row level security` is intentionally NOT used so the table
-- owner (postgres, used by migrations & seed) and service_role keep working.
-- ============================================================================

create extension if not exists pgcrypto;

-- ============================================================================
-- SECTION 1 — TABLES (FK order respected; RLS enabled immediately per table)
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Institutions
-- ---------------------------------------------------------------------------
create table public.institutions (
  id                uuid primary key default gen_random_uuid(),
  name              text not null,
  name_ar           text,
  about             text,
  est_year          int check (est_year is null or est_year between 1800 and 2100),
  plan              text not null default 'open' check (plan in ('open','campus','charter')),
  verified          boolean not null default false,
  verified_at       timestamptz,
  storage_cap_bytes bigint default 5368709120,          -- 5 GiB
  health_score      int default 100 check (health_score between 0 and 100),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
alter table public.institutions enable row level security;

-- ---------------------------------------------------------------------------
-- Identity — 1:1 with auth.users
-- ---------------------------------------------------------------------------
create table public.profiles (
  id             uuid primary key references auth.users (id) on delete cascade,
  handle         text not null unique,
  name           text,
  name_ar        text,
  initials       text,
  avatar_url     text,
  role           text not null default 'student'
                 check (role in ('student','teacher','owner','staff','moderator','admin')),
  status         text not null default 'active'
                 check (status in ('active','pending','frozen','suspended','banned')),
  interests      text[] not null default '{}',
  arabic_level   text,
  goal_minutes   int not null default 30 check (goal_minutes between 0 and 600),
  intention      text,
  institution_id uuid references public.institutions (id) on delete set null,
  verified       boolean not null default false,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
alter table public.profiles enable row level security;

-- ---------------------------------------------------------------------------
-- Institution membership
-- ---------------------------------------------------------------------------
create table public.institution_members (
  id             uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions (id) on delete cascade,
  user_id        uuid not null references public.profiles (id) on delete cascade,
  member_role    text not null default 'student'
                 check (member_role in ('owner','staff','teacher','student')),
  status         text not null default 'active'
                 check (status in ('active','invited','removed')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (institution_id, user_id)
);
alter table public.institution_members enable row level security;

-- ---------------------------------------------------------------------------
-- Applications — THE gate for teacher / owner / staff elevation.
-- Status is forced to 'pending' on user insert; only admin / institution
-- owner can review; every status change is audited (trigger).
-- ---------------------------------------------------------------------------
create table public.applications (
  id               uuid primary key default gen_random_uuid(),
  applicant_id     uuid not null references public.profiles (id) on delete cascade,
  kind             text not null check (kind in ('teacher','institution','staff')),
  institution_name text,
  institution_id   uuid references public.institutions (id) on delete set null,
  note             text,
  status           text not null default 'pending'
                   check (status in ('pending','approved','declined')),
  reviewed_by      uuid references public.profiles (id) on delete set null,
  reviewed_at      timestamptz,
  review_note      text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  check (kind <> 'institution' or institution_name is not null)
);
alter table public.applications enable row level security;

-- ---------------------------------------------------------------------------
-- Courses & lessons
-- ---------------------------------------------------------------------------
create table public.courses (
  id             uuid primary key default gen_random_uuid(),
  slug           text not null unique,
  title          text not null,
  title_ar       text,
  teacher_id     uuid not null references public.profiles (id) on delete cascade,
  institution_id uuid references public.institutions (id) on delete set null,
  category       text,
  lessons_count  int not null default 0 check (lessons_count >= 0),
  lesson_minutes int not null default 15 check (lesson_minutes > 0),
  rating         numeric(3,2) not null default 0 check (rating between 0 and 5),
  students_count int not null default 0 check (students_count >= 0),
  level          text,
  lang           text not null default 'ar',
  about          text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
alter table public.courses enable row level security;

create table public.lessons (
  id         uuid primary key default gen_random_uuid(),
  course_id  uuid not null references public.courses (id) on delete cascade,
  n          int not null check (n >= 1),
  title      text not null,
  minutes    int not null default 15 check (minutes > 0),
  media_path text,
  transcript jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (course_id, n)
);
alter table public.lessons enable row level security;

create table public.enrollments (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references public.profiles (id) on delete cascade,
  course_id        uuid not null references public.courses (id) on delete cascade,
  current_lesson_n int not null default 1 check (current_lesson_n >= 1),
  progress_pct     numeric(5,2) not null default 0 check (progress_pct between 0 and 100),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (user_id, course_id)
);
alter table public.enrollments enable row level security;

create table public.lesson_completions (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles (id) on delete cascade,
  lesson_id       uuid not null references public.lessons (id) on delete cascade,
  seconds_watched int not null default 0 check (seconds_watched >= 0),
  completed_at    timestamptz not null default now(),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (user_id, lesson_id)
);
alter table public.lesson_completions enable row level security;

create table public.quiz_questions (
  id          uuid primary key default gen_random_uuid(),
  lesson_id   uuid not null references public.lessons (id) on delete cascade,
  q           text not null,
  options     text[] not null default '{}',
  correct_idx int not null default 0 check (correct_idx >= 0),
  why         text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table public.quiz_questions enable row level security;

create table public.quiz_attempts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  question_id uuid not null references public.quiz_questions (id) on delete cascade,
  answer_idx  int not null default 0 check (answer_idx >= 0),
  correct     boolean not null default false,
  created_at  timestamptz not null default now()
);
alter table public.quiz_attempts enable row level security;

-- ---------------------------------------------------------------------------
-- Live
-- ---------------------------------------------------------------------------
create table public.live_sessions (
  id              uuid primary key default gen_random_uuid(),
  host_id         uuid not null references public.profiles (id) on delete cascade,
  course_id       uuid references public.courses (id) on delete set null,
  title           text not null,
  room            text not null unique,
  starts_at       timestamptz not null default now(),
  ended_at        timestamptz,
  status          text not null default 'soon' check (status in ('soon','live','ended')),
  audience        text not null default 'everyone'
                  check (audience in ('everyone','institution','followers')),
  note            text,
  replay_path     text,
  replay_ready_at timestamptz,
  recording_path  text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
alter table public.live_sessions enable row level security;

create table public.live_registrations (
  id          uuid primary key default gen_random_uuid(),
  session_id  uuid not null references public.live_sessions (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  reminded_at timestamptz,
  created_at  timestamptz not null default now(),
  unique (session_id, user_id)
);
alter table public.live_registrations enable row level security;

create table public.live_chat_messages (
  id         uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.live_sessions (id) on delete cascade,
  sender_id  uuid not null references public.profiles (id) on delete cascade,
  body       text not null,
  elapsed_s  int not null default 0 check (elapsed_s >= 0),
  deleted_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.live_chat_messages enable row level security;

create table public.live_qa_questions (
  id            uuid primary key default gen_random_uuid(),
  session_id    uuid not null references public.live_sessions (id) on delete cascade,
  author_id     uuid not null references public.profiles (id) on delete cascade,
  anonymous     boolean not null default false,
  body          text not null,
  elapsed_s     int not null default 0 check (elapsed_s >= 0),
  answered_by   uuid references public.profiles (id) on delete set null,
  answered_text text,
  answered_at   timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
alter table public.live_qa_questions enable row level security;

create table public.live_qa_votes (
  id          uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.live_qa_questions (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  unique (question_id, user_id)
);
alter table public.live_qa_votes enable row level security;

create table public.live_polls (
  id         uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.live_sessions (id) on delete cascade,
  q          text not null,
  options    text[] not null default '{}',
  open       boolean not null default true,
  closed_at  timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.live_polls enable row level security;

create table public.live_poll_votes (
  id         uuid primary key default gen_random_uuid(),
  poll_id    uuid not null references public.live_polls (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  option_idx int not null check (option_idx >= 0),
  created_at timestamptz not null default now(),
  unique (poll_id, user_id)
);
alter table public.live_poll_votes enable row level security;

create table public.live_hands (
  id         uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.live_sessions (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  note       text,
  state      text not null default 'raised' check (state in ('raised','admitted','lowered')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (session_id, user_id)
);
alter table public.live_hands enable row level security;

create table public.live_attendance (
  id         uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.live_sessions (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  minutes    int not null default 0 check (minutes >= 0),
  spoke      boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (session_id, user_id)
);
alter table public.live_attendance enable row level security;

-- ---------------------------------------------------------------------------
-- Messaging
-- ---------------------------------------------------------------------------
create table public.conversations (
  id              uuid primary key default gen_random_uuid(),
  kind            text not null default 'dm'
                  check (kind in ('dm','group','classroom','institution','live')),
  title           text,
  title_ar        text,
  institution_id  uuid references public.institutions (id) on delete set null,
  live_session_id uuid references public.live_sessions (id) on delete set null,
  created_by      uuid references public.profiles (id) on delete set null,
  last_message_at timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
alter table public.conversations enable row level security;

create table public.conversation_members (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id         uuid not null references public.profiles (id) on delete cascade,
  role            text not null default 'member' check (role in ('host','moderator','member')),
  muted           boolean not null default false,
  archived        boolean not null default false,
  last_read_at    timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (conversation_id, user_id)
);
alter table public.conversation_members enable row level security;

-- messages are immutable except pinned / read_at / delivered_at (trigger-guarded)
create table public.messages (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id       uuid references public.profiles (id) on delete set null,
  kind            text not null default 'text'
                  check (kind in ('text','voice','image','video','doc','sticker',
                                  'system','poll','quiz','summary','celebrate')),
  body            text,
  media_path      text,
  media_meta      jsonb not null default '{}',
  duration_s      int check (duration_s is null or duration_s >= 0),
  payload         jsonb not null default '{}',
  reply_to_id     uuid references public.messages (id) on delete set null,
  pinned          boolean not null default false,
  sticker_ar      text,
  mentions        uuid[] not null default '{}',
  delivered_at    timestamptz,
  read_at         timestamptz,
  created_at      timestamptz not null default now(),
  check (sender_id is not null or kind in ('system','summary','celebrate'))
);
alter table public.messages enable row level security;

create table public.message_reactions (
  id             uuid primary key default gen_random_uuid(),
  message_id     uuid not null references public.messages (id) on delete cascade,
  user_id        uuid not null references public.profiles (id) on delete cascade,
  reaction_key   text not null,
  created_at     timestamptz not null default now(),
  unique (message_id, user_id, reaction_key)
);
alter table public.message_reactions enable row level security;

create table public.poll_votes (
  id          uuid primary key default gen_random_uuid(),
  message_id  uuid not null references public.messages (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  option_id   text not null,
  created_at  timestamptz not null default now(),
  unique (message_id, user_id)
);
alter table public.poll_votes enable row level security;

-- ---------------------------------------------------------------------------
-- Community — posts / comments / reels
-- ---------------------------------------------------------------------------
create table public.posts (
  id            uuid primary key default gen_random_uuid(),
  author_id     uuid not null references public.profiles (id) on delete cascade,
  body          text not null,
  tag           text,
  media         jsonb not null default '[]',
  lesson_ref    uuid references public.lessons (id) on delete set null,
  like_count    int not null default 0 check (like_count >= 0),
  comment_count int not null default 0 check (comment_count >= 0),
  removed_at    timestamptz,
  removed_by    uuid references public.profiles (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
alter table public.posts enable row level security;

create table public.post_reactions (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null references public.posts (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  reaction   text not null check (reaction in ('loved','amin','beneficial','beautiful')),
  created_at timestamptz not null default now(),
  unique (post_id, user_id)
);
alter table public.post_reactions enable row level security;

create table public.post_likes (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null references public.posts (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (post_id, user_id)
);
alter table public.post_likes enable row level security;

create table public.comments (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null references public.posts (id) on delete cascade,
  author_id  uuid not null references public.profiles (id) on delete cascade,
  body       text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.comments enable row level security;

create table public.reels (
  id                uuid primary key default gen_random_uuid(),
  author_id         uuid not null references public.profiles (id) on delete cascade,
  caption           text,
  tag               text,
  video_path        text not null,
  duration_s        int check (duration_s is null or duration_s >= 0),
  summary           text[] not null default '{}',
  like_count        int not null default 0 check (like_count >= 0),
  source_session_id uuid references public.live_sessions (id) on delete set null,
  removed_at        timestamptz,
  removed_by        uuid references public.profiles (id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
alter table public.reels enable row level security;

create table public.reel_likes (
  id         uuid primary key default gen_random_uuid(),
  reel_id    uuid not null references public.reels (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (reel_id, user_id)
);
alter table public.reel_likes enable row level security;

create table public.saved_items (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  entity_type text not null
              check (entity_type in ('post','library_item','surah','lesson','course','replay','reel')),
  entity_id   text not null,
  created_at  timestamptz not null default now(),
  unique (user_id, entity_type, entity_id)
);
alter table public.saved_items enable row level security;

create table public.follows (
  id          uuid primary key default gen_random_uuid(),
  follower_id uuid not null references public.profiles (id) on delete cascade,
  followee_id uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  unique (follower_id, followee_id),
  check (follower_id <> followee_id)
);
alter table public.follows enable row level security;

-- ---------------------------------------------------------------------------
-- Groups
-- ---------------------------------------------------------------------------
create table public.groups (
  id             uuid primary key default gen_random_uuid(),
  name           text not null,
  name_ar        text,
  host_id        uuid not null references public.profiles (id) on delete cascade,
  kind           text not null default 'interest' check (kind in ('interest','class','institution')),
  about          text,
  institution_id uuid references public.institutions (id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
alter table public.groups enable row level security;

create table public.group_members (
  id         uuid primary key default gen_random_uuid(),
  group_id   uuid not null references public.groups (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  role       text not null default 'member' check (role in ('host','moderator','member')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (group_id, user_id)
);
alter table public.group_members enable row level security;

create table public.group_threads (
  id            uuid primary key default gen_random_uuid(),
  group_id      uuid not null references public.groups (id) on delete cascade,
  author_id     uuid not null references public.profiles (id) on delete cascade,
  title         text not null,
  body          text,
  pinned        boolean not null default false,
  last_reply_at timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
alter table public.group_threads enable row level security;

create table public.group_thread_replies (
  id         uuid primary key default gen_random_uuid(),
  thread_id  uuid not null references public.group_threads (id) on delete cascade,
  author_id  uuid not null references public.profiles (id) on delete cascade,
  body       text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.group_thread_replies enable row level security;

create table public.group_resources (
  id          uuid primary key default gen_random_uuid(),
  group_id    uuid not null references public.groups (id) on delete cascade,
  uploaded_by uuid not null references public.profiles (id) on delete cascade,
  title       text not null,
  file_path   text,
  kind        text not null default 'doc',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table public.group_resources enable row level security;

create table public.group_events (
  id         uuid primary key default gen_random_uuid(),
  group_id   uuid not null references public.groups (id) on delete cascade,
  created_by uuid not null references public.profiles (id) on delete cascade,
  title      text not null,
  starts_at  timestamptz not null,
  ends_at    timestamptz,
  location   text,
  about      text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.group_events enable row level security;

-- ---------------------------------------------------------------------------
-- Notifications (INSERT only via service_role / SECURITY DEFINER)
-- ---------------------------------------------------------------------------
create table public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  category   text,
  priority   text not null default 'normal' check (priority in ('normal','high','critical')),
  title      text not null,
  body       text,
  link       text,
  kind       text,
  read_at    timestamptz,
  created_at timestamptz not null default now()
);
alter table public.notifications enable row level security;

create table public.notification_prefs (
  user_id    uuid primary key references public.profiles (id) on delete cascade,
  prefs      jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.notification_prefs enable row level security;

-- ---------------------------------------------------------------------------
-- Platform admin
-- ---------------------------------------------------------------------------
create table public.feature_flags (
  key        text primary key,
  label      text,
  note       text,
  enabled    boolean not null default false,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.feature_flags enable row level security;

-- Append-only: INSERT only via write_audit() RPC or trusted triggers.
create table public.audit_log (
  id         uuid primary key default gen_random_uuid(),
  actor_id   uuid references public.profiles (id) on delete set null,
  actor_role text,
  action     text not null,
  target     text,
  target_type text,
  detail     jsonb not null default '{}',
  at_time    timestamptz not null default now()   -- spec named it `at` (reserved word in PG)
);
alter table public.audit_log enable row level security;

create table public.mod_reports (
  id              uuid primary key default gen_random_uuid(),
  kind            text not null check (kind in ('post','live-chat','profile','group','reel','message')),
  what            text,
  reporter_id     uuid not null references public.profiles (id) on delete cascade,
  against_id      uuid references public.profiles (id) on delete set null,
  excerpt         text,
  reason          text,
  priority        text not null default 'normal' check (priority in ('normal','high','critical')),
  state           text not null default 'open' check (state in ('open','reviewing','resolved')),
  handled_by      uuid references public.profiles (id) on delete set null,
  resolution_note text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
alter table public.mod_reports enable row level security;

create table public.broadcasts (
  id         uuid primary key default gen_random_uuid(),
  author_id  uuid not null references public.profiles (id) on delete cascade,
  audience   text not null default 'everyone',
  title      text not null,
  body       text,
  sent_at    timestamptz not null default now(),
  created_at timestamptz not null default now()
);
alter table public.broadcasts enable row level security;

create table public.invites (
  id          uuid primary key default gen_random_uuid(),
  inviter_id  uuid not null references public.profiles (id) on delete cascade,
  audience    text not null default 'friend'
              check (audience in ('friend','classmate','teacher','institution')),
  code        text not null unique,
  accepted_by uuid references public.profiles (id) on delete set null,
  accepted_at timestamptz,
  status      text not null default 'open' check (status in ('open','accepted','expired')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table public.invites enable row level security;

-- ---------------------------------------------------------------------------
-- Gamification & library & personal notes
-- ---------------------------------------------------------------------------
create table public.achievements (
  key        text primary key,
  label      text not null,
  note       text,
  criteria   jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.achievements enable row level security;

create table public.user_achievements (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles (id) on delete cascade,
  achievement_key text not null references public.achievements (key) on delete cascade,
  earned_at       timestamptz not null default now(),
  unique (user_id, achievement_key)
);
alter table public.user_achievements enable row level security;

create table public.certificates (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  title      text not null,
  issuer_id  uuid references public.profiles (id) on delete set null,
  grade      text,
  serial     text not null unique,
  issued_at  timestamptz not null default now(),
  created_at timestamptz not null default now()
);
alter table public.certificates enable row level security;

create table public.streaks (
  user_id        uuid primary key references public.profiles (id) on delete cascade,
  current_days   int not null default 0 check (current_days >= 0),
  longest_days   int not null default 0 check (longest_days >= 0),
  last_active_on date,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
alter table public.streaks enable row level security;

create table public.library_items (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  author_id   uuid not null references public.profiles (id) on delete cascade,
  kind        text not null default 'pdf' check (kind in ('book','research','article','pdf','audio')),
  meta        jsonb not null default '{}',
  pages       int check (pages is null or pages >= 0),
  cover_seed  text,
  file_path   text,
  audio_path  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table public.library_items enable row level security;

create table public.reader_progress (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles (id) on delete cascade,
  item_id      uuid not null references public.library_items (id) on delete cascade,
  progress_pct numeric(5,2) not null default 0 check (progress_pct between 0 and 100),
  notes        jsonb not null default '{}',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (user_id, item_id)
);
alter table public.reader_progress enable row level security;

create table public.memorization_items (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  surah_n     int not null check (surah_n between 1 and 114),
  verse_range text,                                 -- spec named it `range` (reserved word in PG)
  state       text not null default 'new',
  pct         numeric(5,2) not null default 0 check (pct between 0 and 100),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table public.memorization_items enable row level security;

create table public.user_notes (
  id      uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  body    text not null,                              -- spec named it `text` (type-name collision)
  pinned  boolean not null default false,
  at_time timestamptz not null default now()
);
alter table public.user_notes enable row level security;

create table public.search_recents (
  id      uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  query   text not null,
  at_time timestamptz not null default now()
);
alter table public.search_recents enable row level security;

create table public.celebrations_seen (
  id      uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  key     text not null,
  at_time timestamptz not null default now(),
  unique (user_id, key)
);
alter table public.celebrations_seen enable row level security;

create table public.noor_messages (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  question   text not null,
  answer     text,
  sources    text[] not null default '{}',
  route      text,
  created_at timestamptz not null default now()
);
alter table public.noor_messages enable row level security;

-- ============================================================================
-- SECTION 2 — INDEXES
-- ============================================================================
create index idx_profiles_institution       on public.profiles (institution_id);
create index idx_profiles_role              on public.profiles (role);
create index idx_inst_members_user          on public.institution_members (user_id);
create index idx_applications_applicant     on public.applications (applicant_id);
create index idx_applications_status        on public.applications (status);
create index idx_applications_institution   on public.applications (institution_id);
create index idx_courses_teacher            on public.courses (teacher_id);
create index idx_courses_institution        on public.courses (institution_id);
create index idx_courses_category           on public.courses (category);
create index idx_lessons_course             on public.lessons (course_id);
create index idx_enrollments_course         on public.enrollments (course_id);
create index idx_enrollments_user           on public.enrollments (user_id);
create index idx_completions_lesson         on public.lesson_completions (lesson_id);
create index idx_quiz_questions_lesson      on public.quiz_questions (lesson_id);
create index idx_quiz_attempts_user         on public.quiz_attempts (user_id);
create index idx_quiz_attempts_question     on public.quiz_attempts (question_id);
create index idx_live_sessions_host         on public.live_sessions (host_id);
create index idx_live_sessions_status       on public.live_sessions (status);
create index idx_live_chat_session          on public.live_chat_messages (session_id, created_at);
create index idx_live_qa_session            on public.live_qa_questions (session_id);
create index idx_live_polls_session         on public.live_polls (session_id);
create index idx_live_attendance_session    on public.live_attendance (session_id);
create index idx_conversations_last_msg     on public.conversations (last_message_at);
create index idx_conversations_created_by   on public.conversations (created_by);
create index idx_conv_members_user          on public.conversation_members (user_id);
create index idx_messages_conversation      on public.messages (conversation_id, created_at);
create index idx_messages_reply_to          on public.messages (reply_to_id);
create index idx_msg_reactions_message      on public.message_reactions (message_id);
create index idx_poll_votes_message         on public.poll_votes (message_id);
create index idx_posts_author               on public.posts (author_id, created_at desc);
create index idx_posts_removed              on public.posts (removed_at);
create index idx_post_reactions_post        on public.post_reactions (post_id);
create index idx_post_likes_post            on public.post_likes (post_id);
create index idx_comments_post              on public.comments (post_id, created_at);
create index idx_reels_author               on public.reels (author_id);
create index idx_saved_items_user           on public.saved_items (user_id);
create index idx_follows_followee           on public.follows (followee_id);
create index idx_groups_host                on public.groups (host_id);
create index idx_group_members_user         on public.group_members (user_id);
create index idx_group_threads_group        on public.group_threads (group_id);
create index idx_group_replies_thread       on public.group_thread_replies (thread_id);
create index idx_group_resources_group      on public.group_resources (group_id);
create index idx_group_events_group         on public.group_events (group_id);
create index idx_notifications_user         on public.notifications (user_id, created_at desc);
create index idx_notifications_unread       on public.notifications (user_id)
                                            where read_at is null;
create index idx_audit_log_at               on public.audit_log (at_time desc);
create index idx_audit_log_actor            on public.audit_log (actor_id);
create index idx_mod_reports_state          on public.mod_reports (state);
create index idx_mod_reports_reporter       on public.mod_reports (reporter_id);
create index idx_broadcasts_author          on public.broadcasts (author_id);
create index idx_invites_inviter            on public.invites (inviter_id);
create index idx_user_ach_user              on public.user_achievements (user_id);
create index idx_certificates_user          on public.certificates (user_id);
create index idx_library_items_author       on public.library_items (author_id);
create index idx_memorization_user          on public.memorization_items (user_id);
create index idx_user_notes_user            on public.user_notes (user_id);
create index idx_search_recents_user        on public.search_recents (user_id, at_time desc);
create index idx_noor_messages_user         on public.noor_messages (user_id);

-- ============================================================================
-- SECTION 3 — HELPER FUNCTIONS (SECURITY DEFINER, search_path pinned)
--   All helpers bypass RLS so policies can be expressed without recursion.
-- ============================================================================

-- JWT subject as uuid (replicates auth.uid(); reads PostgREST GUCs)
create or replace function public.auth_uid()
returns uuid
language sql stable security definer
set search_path = public
as $fn$
  select coalesce(
    nullif(current_setting('request.jwt.claim.sub', true), '')::uuid,
    nullif(current_setting('request.jwt.claims', true)::jsonb ->> 'sub', '')::uuid
  )::uuid
$fn$;

-- Role of a profile (defaults to the caller)
create or replace function public.profile_role(p_uid uuid default null)
returns text
language sql stable security definer
set search_path = public
as $fn$
  select role from public.profiles where id = coalesce(p_uid, public.auth_uid())
$fn$;

create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public
as $fn$
  select public.profile_role(public.auth_uid()) = 'admin'
$fn$;

create or replace function public.is_moderator()
returns boolean
language sql stable security definer
set search_path = public
as $fn$
  select public.profile_role(public.auth_uid()) in ('moderator','admin')
$fn$;

-- Capability matrix (mirrors lib/roles.ts)
create or replace function public.has_cap(p_uid uuid default null, p_cap text default null)
returns boolean
language plpgsql stable security definer
set search_path = public
as $fn$
declare
  v_role text;
begin
  if p_uid is null then
    p_uid := public.auth_uid();
  end if;
  if p_uid is null or p_cap is null then
    return false;
  end if;
  v_role := public.profile_role(p_uid);
  if v_role is null then
    return false;
  end if;
  case
    when p_cap in ('teach','host.live') then
      return v_role in ('teacher','owner','admin');
    when p_cap = 'institution.manage' then
      return v_role in ('owner','admin');
    when p_cap in ('moderation.view','moderation.act','content.remove') then
      return v_role in ('moderator','admin');
    when p_cap like 'platform.%' then
      return v_role = 'admin';
    else
      return false;
  end case;
end
$fn$;

create or replace function public.is_enrolled(p_course uuid, p_uid uuid default null)
returns boolean
language sql stable security definer
set search_path = public
as $fn$
  select exists (
    select 1 from public.enrollments e
    where e.course_id = p_course
      and e.user_id = coalesce(p_uid, public.auth_uid())
  )
$fn$;

create or replace function public.is_conversation_member(p_conv uuid, p_uid uuid default null)
returns boolean
language sql stable security definer
set search_path = public
as $fn$
  select exists (
    select 1 from public.conversation_members m
    where m.conversation_id = p_conv
      and m.user_id = coalesce(p_uid, public.auth_uid())
  )
$fn$;

-- Returns member_role ('owner','staff','teacher','student') or null
create or replace function public.institution_role(p_inst uuid, p_uid uuid default null)
returns text
language sql stable security definer
set search_path = public
as $fn$
  select member_role from public.institution_members
  where institution_id = p_inst
    and user_id = coalesce(p_uid, public.auth_uid())
    and status = 'active'
$fn$;

create or replace function public.is_group_member(p_group uuid, p_uid uuid default null)
returns boolean
language sql stable security definer
set search_path = public
as $fn$
  select exists (
    select 1 from public.group_members gm
    where gm.group_id = p_group
      and gm.user_id = coalesce(p_uid, public.auth_uid())
  )
$fn$;

-- Live-session membership = host, registered participant, or admin
create or replace function public.is_live_participant(p_session uuid, p_uid uuid default null)
returns boolean
language plpgsql stable security definer
set search_path = public
as $fn$
declare
  v_uid uuid := coalesce(p_uid, public.auth_uid());
begin
  if v_uid is null then
    return false;
  end if;
  return exists (
    select 1 from public.live_sessions s
    where s.id = p_session and s.host_id = v_uid
  )
  or exists (
    select 1 from public.live_registrations r
    where r.session_id = p_session and r.user_id = v_uid
  )
  or public.is_admin();
end
$fn$;

-- The ONLY way authenticated callers write audit_log.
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
begin
  insert into public.audit_log (actor_id, actor_role, action, target, target_type, detail)
  values (
    public.auth_uid(),
    public.profile_role(),
    p_action,
    p_target,
    p_target_type,
    coalesce(p_detail, '{}'::jsonb)
  );
end
$fn$;

-- ============================================================================
-- SECTION 4 — TRIGGER FUNCTIONS
-- ============================================================================

-- shared privileged-caller check (must run as SECURITY INVOKER so current_user
-- reflects the real caller: service_role / postgres / authenticated)
create or replace function public.is_privileged_caller()
returns boolean
language plpgsql stable security invoker
set search_path = public
as $fn$
begin
  return
    coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role'
    or current_user in ('service_role','postgres','supabase_admin')
    or public.is_admin();
end
$fn$;

-- Auto-profile on signup (trigger on auth.users)
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer
set search_path = public
as $fn$
declare
  v_email  text;
  v_name   text;
  v_handle text;
begin
  v_email := lower(coalesce(new.email, ''));
  v_name  := coalesce(
    nullif(new.raw_user_meta_data ->> 'name', ''),
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    split_part(v_email, '@', 1)
  );
  v_handle := coalesce(
    nullif(new.raw_user_meta_data ->> 'handle', ''),
    split_part(v_email, '@', 1) || '-' || substr(md5(coalesce(new.id::text, v_email)), 1, 6)
  );
  insert into public.profiles (id, handle, name, initials, role, status)
  values (
    new.id,
    v_handle,
    v_name,
    upper(left(split_part(v_name, ' ', 1), 1) || left(split_part(trim(v_name), ' ', 2), 1)),
    'student',
    'active'
  )
  on conflict (id) do nothing;
  return new;
end
$fn$;

-- CRITICAL SECURITY RULE: nobody can write role/status/verified except
-- admins (and service_role/postgres). Inserts are forced to safe defaults.
create or replace function public.trg_profiles_guard()
returns trigger
language plpgsql security invoker
set search_path = public
as $fn$
begin
  if tg_op = 'INSERT' then
    if not public.is_privileged_caller() then
      new.role     := 'student';
      new.status   := 'active';
      new.verified := false;
    end if;
  elsif tg_op = 'UPDATE' then
    if not public.is_privileged_caller() then
      if new.role     is distinct from old.role
         or new.status is distinct from old.status
         or new.verified is distinct from old.verified then
        raise exception
          'IBAL profiles: role, status and verified are protected. '
          'Only admins may change them; teacher/owner elevation happens via applications review.';
      end if;
    end if;
  end if;
  return new;
end
$fn$;

-- Applications: force status='pending' on user insert
create or replace function public.trg_applications_force_pending()
returns trigger
language plpgsql security invoker
set search_path = public
as $fn$
begin
  if not public.is_privileged_caller() then
    new.status      := 'pending';
    new.reviewed_by := null;
    new.reviewed_at := null;
    new.review_note := null;
  end if;
  return new;
end
$fn$;

-- Applications: stamp reviewer + write audit row on every status change
create or replace function public.trg_applications_review()
returns trigger
language plpgsql security invoker
set search_path = public
as $fn$
begin
  if new.status is distinct from old.status then
    if new.status not in ('approved','declined') then
      raise exception 'IBAL applications: status may only move to approved or declined';
    end if;
    if new.reviewed_by is null then
      new.reviewed_by := public.auth_uid();
    end if;
    if new.reviewed_at is null then
      new.reviewed_at := now();
    end if;
    perform public.write_audit(
      'application.review',
      old.id::text,
      'application',
      jsonb_build_object(
        'kind',      old.kind,
        'applicant', old.applicant_id,
        'from',      old.status,
        'to',        new.status,
        'reviewer',  new.reviewed_by
      )
    );
  end if;
  return new;
end
$fn$;

-- group_members: only group host or admin may assign roles above 'member'
create or replace function public.trg_group_members_guard()
returns trigger
language plpgsql security invoker
set search_path = public
as $fn$
declare
  v_host uuid;
  v_priv boolean;
begin
  select g.host_id into v_host from public.groups g where g.id = new.group_id;
  v_priv := public.is_privileged_caller()
            or v_host is not distinct from public.auth_uid();
  if tg_op = 'INSERT' then
    if new.role is distinct from 'member' and not v_priv then
      new.role := 'member';
    end if;
  else
    if new.role is distinct from old.role and not v_priv then
      new.role := old.role;
    end if;
  end if;
  return new;
end
$fn$;

-- conversation_members: only conversation creator or admin may assign roles
create or replace function public.trg_conversation_members_guard()
returns trigger
language plpgsql security invoker
set search_path = public
as $fn$
declare
  v_creator uuid;
  v_priv    boolean;
begin
  select c.created_by into v_creator from public.conversations c where c.id = new.conversation_id;
  v_priv := public.is_privileged_caller()
            or v_creator is not distinct from public.auth_uid();
  if tg_op = 'INSERT' then
    if new.role is distinct from 'member' and not v_priv then
      new.role := 'member';
    end if;
  else
    if new.role is distinct from old.role and not v_priv then
      new.role := old.role;
    end if;
  end if;
  return new;
end
$fn$;

-- messages immutability: only pinned (creator/admin), read_at, delivered_at
create or replace function public.trg_messages_guard()
returns trigger
language plpgsql security invoker
set search_path = public
as $fn$
declare
  v_creator uuid;
begin
  if new.conversation_id is distinct from old.conversation_id
     or new.sender_id     is distinct from old.sender_id
     or new.kind          is distinct from old.kind
     or new.body          is distinct from old.body
     or new.media_path    is distinct from old.media_path
     or new.media_meta    is distinct from old.media_meta
     or new.duration_s    is distinct from old.duration_s
     or new.payload       is distinct from old.payload
     or new.reply_to_id   is distinct from old.reply_to_id
     or new.sticker_ar    is distinct from old.sticker_ar
     or new.mentions      is distinct from old.mentions then
    raise exception 'IBAL messages: immutable — only pinned, read_at and delivered_at may change';
  end if;

  if new.pinned is distinct from old.pinned then
    select c.created_by into v_creator from public.conversations c where c.id = new.conversation_id;
    if not public.is_privileged_caller()
       and v_creator is distinct from public.auth_uid() then
      raise exception 'IBAL messages: only the conversation creator or an admin may pin messages';
    end if;
  end if;

  return new;
end
$fn$;

-- conversations.last_message_at touch
create or replace function public.trg_messages_touch_conversation()
returns trigger
language plpgsql security definer
set search_path = public
as $fn$
begin
  update public.conversations
     set last_message_at = coalesce(new.created_at, now())
   where id = new.conversation_id;
  return new;
end
$fn$;

-- notifications: users may only flip read_at
create or replace function public.trg_notifications_guard()
returns trigger
language plpgsql security invoker
set search_path = public
as $fn$
begin
  if new.user_id  is distinct from old.user_id
     or new.category  is distinct from old.category
     or new.priority  is distinct from old.priority
     or new.title     is distinct from old.title
     or new.body      is distinct from old.body
     or new.link      is distinct from old.link
     or new.kind      is distinct from old.kind
     or new.created_at is distinct from old.created_at then
    raise exception 'IBAL notifications: only read_at may be updated by users';
  end if;
  return new;
end
$fn$;

-- generic updated_at stamper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $fn$
begin
  new.updated_at := now();
  return new;
end
$fn$;

-- ============================================================================
-- SECTION 5 — TRIGGERS (names globally unique)
-- ============================================================================
create trigger trg_on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create trigger trg_profiles_guard
  before insert or update on public.profiles
  for each row execute function public.trg_profiles_guard();

create trigger trg_applications_force_pending
  before insert on public.applications
  for each row execute function public.trg_applications_force_pending();

create trigger trg_applications_review
  before update on public.applications
  for each row execute function public.trg_applications_review();

create trigger trg_group_members_guard
  before insert or update on public.group_members
  for each row execute function public.trg_group_members_guard();

create trigger trg_conversation_members_guard
  before insert or update on public.conversation_members
  for each row execute function public.trg_conversation_members_guard();

create trigger trg_messages_guard
  before update on public.messages
  for each row execute function public.trg_messages_guard();

create trigger trg_messages_touch
  after insert on public.messages
  for each row execute function public.trg_messages_touch_conversation();

create trigger trg_notifications_guard
  before update on public.notifications
  for each row execute function public.trg_notifications_guard();

create trigger trg_profiles_updated_at            before update on public.profiles             for each row execute function public.set_updated_at();
create trigger trg_institutions_updated_at        before update on public.institutions         for each row execute function public.set_updated_at();
create trigger trg_inst_members_updated_at        before update on public.institution_members  for each row execute function public.set_updated_at();
create trigger trg_applications_updated_at        before update on public.applications         for each row execute function public.set_updated_at();
create trigger trg_courses_updated_at             before update on public.courses              for each row execute function public.set_updated_at();
create trigger trg_lessons_updated_at             before update on public.lessons              for each row execute function public.set_updated_at();
create trigger trg_enrollments_updated_at         before update on public.enrollments          for each row execute function public.set_updated_at();
create trigger trg_completions_updated_at         before update on public.lesson_completions   for each row execute function public.set_updated_at();
create trigger trg_quiz_questions_updated_at      before update on public.quiz_questions       for each row execute function public.set_updated_at();
create trigger trg_live_sessions_updated_at       before update on public.live_sessions        for each row execute function public.set_updated_at();
create trigger trg_live_qa_updated_at             before update on public.live_qa_questions    for each row execute function public.set_updated_at();
create trigger trg_live_polls_updated_at          before update on public.live_polls           for each row execute function public.set_updated_at();
create trigger trg_live_hands_updated_at          before update on public.live_hands           for each row execute function public.set_updated_at();
create trigger trg_live_attendance_updated_at     before update on public.live_attendance      for each row execute function public.set_updated_at();
create trigger trg_conversations_updated_at       before update on public.conversations        for each row execute function public.set_updated_at();
create trigger trg_conv_members_updated_at        before update on public.conversation_members for each row execute function public.set_updated_at();
create trigger trg_posts_updated_at               before update on public.posts                for each row execute function public.set_updated_at();
create trigger trg_comments_updated_at            before update on public.comments             for each row execute function public.set_updated_at();
create trigger trg_reels_updated_at               before update on public.reels                for each row execute function public.set_updated_at();
create trigger trg_groups_updated_at              before update on public.groups               for each row execute function public.set_updated_at();
create trigger trg_group_members_updated_at       before update on public.group_members        for each row execute function public.set_updated_at();
create trigger trg_group_threads_updated_at       before update on public.group_threads        for each row execute function public.set_updated_at();
create trigger trg_group_replies_updated_at       before update on public.group_thread_replies for each row execute function public.set_updated_at();
create trigger trg_group_resources_updated_at     before update on public.group_resources      for each row execute function public.set_updated_at();
create trigger trg_group_events_updated_at        before update on public.group_events         for each row execute function public.set_updated_at();
create trigger trg_notif_prefs_updated_at         before update on public.notification_prefs   for each row execute function public.set_updated_at();
create trigger trg_feature_flags_updated_at       before update on public.feature_flags        for each row execute function public.set_updated_at();
create trigger trg_mod_reports_updated_at         before update on public.mod_reports          for each row execute function public.set_updated_at();
create trigger trg_invites_updated_at             before update on public.invites              for each row execute function public.set_updated_at();
create trigger trg_achievements_updated_at        before update on public.achievements         for each row execute function public.set_updated_at();
create trigger trg_streaks_updated_at             before update on public.streaks              for each row execute function public.set_updated_at();
create trigger trg_library_items_updated_at       before update on public.library_items        for each row execute function public.set_updated_at();
create trigger trg_reader_progress_updated_at     before update on public.reader_progress      for each row execute function public.set_updated_at();
create trigger trg_memorization_updated_at        before update on public.memorization_items   for each row execute function public.set_updated_at();

-- ============================================================================
-- SECTION 6 — RLS POLICIES (deny-by-default; service_role bypasses RLS)
-- ============================================================================

-- ---- profiles --------------------------------------------------------------
create policy profiles_select_authenticated on public.profiles
  for select to authenticated using (true);
create policy profiles_insert_self on public.profiles
  for insert to authenticated with check (id = public.auth_uid());
create policy profiles_update_self on public.profiles
  for update to authenticated
  using (id = public.auth_uid()) with check (id = public.auth_uid());
create policy profiles_update_admin on public.profiles
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---- institutions ----------------------------------------------------------
create policy institutions_select_authenticated on public.institutions
  for select to authenticated using (true);
create policy institutions_insert_admin on public.institutions
  for insert to authenticated with check (public.is_admin());
create policy institutions_update_admin_or_owner on public.institutions
  for update to authenticated
  using (public.is_admin() or public.institution_role(id) = 'owner')
  with check (public.is_admin() or public.institution_role(id) = 'owner');
create policy institutions_delete_admin on public.institutions
  for delete to authenticated using (public.is_admin());

-- ---- institution_members ---------------------------------------------------
create policy inst_members_select on public.institution_members
  for select to authenticated
  using (
    user_id = public.auth_uid()
    or public.institution_role(institution_id) is not null
    or public.is_admin()
  );
create policy inst_members_manage on public.institution_members
  for insert to authenticated
  with check (public.is_admin() or public.institution_role(institution_id) = 'owner');
create policy inst_members_update on public.institution_members
  for update to authenticated
  using (public.is_admin() or public.institution_role(institution_id) = 'owner')
  with check (public.is_admin() or public.institution_role(institution_id) = 'owner');
create policy inst_members_delete on public.institution_members
  for delete to authenticated
  using (public.is_admin() or public.institution_role(institution_id) = 'owner');

-- ---- applications ----------------------------------------------------------
create policy applications_insert_self on public.applications
  for insert to authenticated with check (applicant_id = public.auth_uid());
create policy applications_select_self on public.applications
  for select to authenticated using (applicant_id = public.auth_uid());
create policy applications_select_reviewer on public.applications
  for select to authenticated
  using (
    public.is_admin()
    or (institution_id is not null and public.institution_role(institution_id) = 'owner')
  );
create policy applications_update_reviewer on public.applications
  for update to authenticated
  using (
    public.is_admin()
    or (institution_id is not null and public.institution_role(institution_id) = 'owner')
  )
  with check (
    public.is_admin()
    or (institution_id is not null and public.institution_role(institution_id) = 'owner')
  );

-- ---- courses ---------------------------------------------------------------
create policy courses_select_authenticated on public.courses
  for select to authenticated using (true);
create policy courses_insert_teacher on public.courses
  for insert to authenticated
  with check (
    public.is_admin()
    or (teacher_id = public.auth_uid() and public.has_cap(public.auth_uid(), 'teach'))
  );
create policy courses_update_teacher on public.courses
  for update to authenticated
  using (
    public.is_admin()
    or (teacher_id = public.auth_uid() and public.has_cap(public.auth_uid(), 'teach'))
  )
  with check (
    public.is_admin()
    or (teacher_id = public.auth_uid() and public.has_cap(public.auth_uid(), 'teach'))
  );
create policy courses_delete_teacher on public.courses
  for delete to authenticated
  using (
    public.is_admin()
    or (teacher_id = public.auth_uid() and public.has_cap(public.auth_uid(), 'teach'))
  );

-- ---- lessons (read requires enrollment / teacher / admin) -------------------
create policy lessons_select_enrolled on public.lessons
  for select to authenticated
  using (
    public.is_admin()
    or public.is_enrolled(course_id)
    or exists (
      select 1 from public.courses c
      where c.id = course_id and c.teacher_id = public.auth_uid()
    )
  );
create policy lessons_insert_teacher on public.lessons
  for insert to authenticated
  with check (
    public.is_admin()
    or (
      public.has_cap(public.auth_uid(), 'teach')
      and exists (
        select 1 from public.courses c
        where c.id = course_id and c.teacher_id = public.auth_uid()
      )
    )
  );
create policy lessons_update_teacher on public.lessons
  for update to authenticated
  using (
    public.is_admin()
    or (
      public.has_cap(public.auth_uid(), 'teach')
      and exists (
        select 1 from public.courses c
        where c.id = course_id and c.teacher_id = public.auth_uid()
      )
    )
  )
  with check (
    public.is_admin()
    or (
      public.has_cap(public.auth_uid(), 'teach')
      and exists (
        select 1 from public.courses c
        where c.id = course_id and c.teacher_id = public.auth_uid()
      )
    )
  );
create policy lessons_delete_teacher on public.lessons
  for delete to authenticated
  using (
    public.is_admin()
    or (
      public.has_cap(public.auth_uid(), 'teach')
      and exists (
        select 1 from public.courses c
        where c.id = course_id and c.teacher_id = public.auth_uid()
      )
    )
  );

-- ---- enrollments (own rows) --------------------------------------------------
create policy enrollments_select_own on public.enrollments
  for select to authenticated using (user_id = public.auth_uid());
create policy enrollments_insert_own on public.enrollments
  for insert to authenticated with check (user_id = public.auth_uid());
create policy enrollments_update_own on public.enrollments
  for update to authenticated
  using (user_id = public.auth_uid()) with check (user_id = public.auth_uid());
create policy enrollments_delete_own on public.enrollments
  for delete to authenticated using (user_id = public.auth_uid());

-- ---- lesson_completions (own rows) -------------------------------------------
create policy completions_select_own on public.lesson_completions
  for select to authenticated using (user_id = public.auth_uid());
create policy completions_insert_own on public.lesson_completions
  for insert to authenticated with check (user_id = public.auth_uid());
create policy completions_update_own on public.lesson_completions
  for update to authenticated
  using (user_id = public.auth_uid()) with check (user_id = public.auth_uid());
create policy completions_delete_own on public.lesson_completions
  for delete to authenticated using (user_id = public.auth_uid());

-- ---- quiz_questions -----------------------------------------------------------
create policy quiz_questions_select on public.quiz_questions
  for select to authenticated
  using (
    public.is_admin()
    or exists (
      select 1
      from public.lessons l
      join public.courses c on c.id = l.course_id
      where l.id = quiz_questions.lesson_id
        and (c.teacher_id = public.auth_uid() or public.is_enrolled(l.course_id))
    )
  );
create policy quiz_questions_insert on public.quiz_questions
  for insert to authenticated
  with check (
    public.is_admin()
    or (
      public.has_cap(public.auth_uid(), 'teach')
      and exists (
        select 1
        from public.lessons l
        join public.courses c on c.id = l.course_id
        where l.id = quiz_questions.lesson_id
          and c.teacher_id = public.auth_uid()
      )
    )
  );
create policy quiz_questions_update on public.quiz_questions
  for update to authenticated
  using (
    public.is_admin()
    or (
      public.has_cap(public.auth_uid(), 'teach')
      and exists (
        select 1
        from public.lessons l
        join public.courses c on c.id = l.course_id
        where l.id = quiz_questions.lesson_id
          and c.teacher_id = public.auth_uid()
      )
    )
  )
  with check (
    public.is_admin()
    or (
      public.has_cap(public.auth_uid(), 'teach')
      and exists (
        select 1
        from public.lessons l
        join public.courses c on c.id = l.course_id
        where l.id = quiz_questions.lesson_id
          and c.teacher_id = public.auth_uid()
      )
    )
  );
create policy quiz_questions_delete on public.quiz_questions
  for delete to authenticated
  using (
    public.is_admin()
    or (
      public.has_cap(public.auth_uid(), 'teach')
      and exists (
        select 1
        from public.lessons l
        join public.courses c on c.id = l.course_id
        where l.id = quiz_questions.lesson_id
          and c.teacher_id = public.auth_uid()
      )
    )
  );

-- ---- quiz_attempts (own rows) --------------------------------------------------
create policy quiz_attempts_select_own on public.quiz_attempts
  for select to authenticated using (user_id = public.auth_uid());
create policy quiz_attempts_insert_own on public.quiz_attempts
  for insert to authenticated with check (user_id = public.auth_uid());
create policy quiz_attempts_update_own on public.quiz_attempts
  for update to authenticated
  using (user_id = public.auth_uid()) with check (user_id = public.auth_uid());
create policy quiz_attempts_delete_own on public.quiz_attempts
  for delete to authenticated using (user_id = public.auth_uid());

-- ---- live_sessions --------------------------------------------------------------
create policy live_sessions_select on public.live_sessions
  for select to authenticated
  using (
    status in ('soon','live')
    or host_id = public.auth_uid()
    or public.is_admin()
    or exists (
      select 1 from public.live_registrations r
      where r.session_id = live_sessions.id and r.user_id = public.auth_uid()
    )
  );
create policy live_sessions_insert_host on public.live_sessions
  for insert to authenticated
  with check (
    host_id = public.auth_uid() and public.has_cap(public.auth_uid(), 'host.live')
  );
create policy live_sessions_update_host on public.live_sessions
  for update to authenticated
  using (host_id = public.auth_uid() or public.is_admin())
  with check (host_id = public.auth_uid() or public.is_admin());
create policy live_sessions_delete_host on public.live_sessions
  for delete to authenticated
  using (host_id = public.auth_uid() or public.is_admin());

-- ---- live_registrations (own rows) ----------------------------------------------
create policy live_reg_select_own on public.live_registrations
  for select to authenticated using (user_id = public.auth_uid());
create policy live_reg_insert_own on public.live_registrations
  for insert to authenticated with check (user_id = public.auth_uid());
create policy live_reg_delete_own on public.live_registrations
  for delete to authenticated using (user_id = public.auth_uid());

-- ---- live_chat_messages -----------------------------------------------------------
create policy live_chat_select on public.live_chat_messages
  for select to authenticated using (public.is_live_participant(session_id));
create policy live_chat_insert on public.live_chat_messages
  for insert to authenticated
  with check (sender_id = public.auth_uid() and public.is_live_participant(session_id));
create policy live_chat_update_own on public.live_chat_messages
  for update to authenticated
  using (sender_id = public.auth_uid()) with check (sender_id = public.auth_uid());
create policy live_chat_delete on public.live_chat_messages
  for delete to authenticated
  using (
    sender_id = public.auth_uid()
    or public.is_admin()
    or exists (
      select 1 from public.live_sessions s
      where s.id = live_chat_messages.session_id and s.host_id = public.auth_uid()
    )
  );

-- ---- live_qa_questions --------------------------------------------------------------
create policy live_qa_select on public.live_qa_questions
  for select to authenticated using (public.is_live_participant(session_id));
create policy live_qa_insert on public.live_qa_questions
  for insert to authenticated
  with check (author_id = public.auth_uid() and public.is_live_participant(session_id));
create policy live_qa_update on public.live_qa_questions
  for update to authenticated
  using (
    author_id = public.auth_uid()
    or public.is_admin()
    or exists (
      select 1 from public.live_sessions s
      where s.id = live_qa_questions.session_id and s.host_id = public.auth_uid()
    )
  )
  with check (
    author_id = public.auth_uid()
    or public.is_admin()
    or exists (
      select 1 from public.live_sessions s
      where s.id = live_qa_questions.session_id and s.host_id = public.auth_uid()
    )
  );
create policy live_qa_delete on public.live_qa_questions
  for delete to authenticated
  using (
    author_id = public.auth_uid()
    or public.is_admin()
    or exists (
      select 1 from public.live_sessions s
      where s.id = live_qa_questions.session_id and s.host_id = public.auth_uid()
    )
  );

-- ---- live_qa_votes -------------------------------------------------------------------
create policy live_qa_votes_select on public.live_qa_votes
  for select to authenticated
  using (
    public.is_admin()
    or user_id = public.auth_uid()
    or exists (
      select 1 from public.live_qa_questions q
      where q.id = live_qa_votes.question_id
        and public.is_live_participant(q.session_id)
    )
  );
create policy live_qa_votes_insert on public.live_qa_votes
  for insert to authenticated
  with check (
    user_id = public.auth_uid()
    and exists (
      select 1 from public.live_qa_questions q
      where q.id = live_qa_votes.question_id
        and public.is_live_participant(q.session_id)
    )
  );
create policy live_qa_votes_delete_own on public.live_qa_votes
  for delete to authenticated using (user_id = public.auth_uid());

-- ---- live_polls -----------------------------------------------------------------------
create policy live_polls_select on public.live_polls
  for select to authenticated using (public.is_live_participant(session_id));
create policy live_polls_insert_host on public.live_polls
  for insert to authenticated
  with check (
    public.is_admin()
    or exists (
      select 1 from public.live_sessions s
      where s.id = live_polls.session_id and s.host_id = public.auth_uid()
    )
  );
create policy live_polls_update_host on public.live_polls
  for update to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.live_sessions s
      where s.id = live_polls.session_id and s.host_id = public.auth_uid()
    )
  )
  with check (
    public.is_admin()
    or exists (
      select 1 from public.live_sessions s
      where s.id = live_polls.session_id and s.host_id = public.auth_uid()
    )
  );
create policy live_polls_delete_host on public.live_polls
  for delete to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.live_sessions s
      where s.id = live_polls.session_id and s.host_id = public.auth_uid()
    )
  );

-- ---- live_poll_votes --------------------------------------------------------------------
create policy live_poll_votes_select on public.live_poll_votes
  for select to authenticated
  using (
    public.is_admin()
    or user_id = public.auth_uid()
    or exists (
      select 1 from public.live_polls p
      where p.id = live_poll_votes.poll_id
        and public.is_live_participant(p.session_id)
    )
  );
create policy live_poll_votes_insert on public.live_poll_votes
  for insert to authenticated
  with check (
    user_id = public.auth_uid()
    and exists (
      select 1 from public.live_polls p
      where p.id = live_poll_votes.poll_id
        and public.is_live_participant(p.session_id)
    )
  );
create policy live_poll_votes_delete_own on public.live_poll_votes
  for delete to authenticated using (user_id = public.auth_uid());

-- ---- live_hands ---------------------------------------------------------------------------
create policy live_hands_select on public.live_hands
  for select to authenticated using (public.is_live_participant(session_id));
create policy live_hands_insert_own on public.live_hands
  for insert to authenticated
  with check (user_id = public.auth_uid() and public.is_live_participant(session_id));
create policy live_hands_update on public.live_hands
  for update to authenticated
  using (
    user_id = public.auth_uid()
    or public.is_admin()
    or exists (
      select 1 from public.live_sessions s
      where s.id = live_hands.session_id and s.host_id = public.auth_uid()
    )
  )
  with check (
    user_id = public.auth_uid()
    or public.is_admin()
    or exists (
      select 1 from public.live_sessions s
      where s.id = live_hands.session_id and s.host_id = public.auth_uid()
    )
  );
create policy live_hands_delete on public.live_hands
  for delete to authenticated
  using (
    user_id = public.auth_uid()
    or public.is_admin()
    or exists (
      select 1 from public.live_sessions s
      where s.id = live_hands.session_id and s.host_id = public.auth_uid()
    )
  );

-- ---- live_attendance -------------------------------------------------------------------------
create policy live_attendance_select on public.live_attendance
  for select to authenticated
  using (
    user_id = public.auth_uid()
    or public.is_admin()
    or exists (
      select 1 from public.live_sessions s
      where s.id = live_attendance.session_id and s.host_id = public.auth_uid()
    )
  );
create policy live_attendance_insert_own on public.live_attendance
  for insert to authenticated
  with check (user_id = public.auth_uid() and public.is_live_participant(session_id));
create policy live_attendance_update_own on public.live_attendance
  for update to authenticated
  using (user_id = public.auth_uid()) with check (user_id = public.auth_uid());

-- ---- conversations -----------------------------------------------------------------------------
create policy conversations_select_members on public.conversations
  for select to authenticated
  using (public.is_conversation_member(id) or public.is_admin());
create policy conversations_insert_creator on public.conversations
  for insert to authenticated with check (created_by = public.auth_uid());
create policy conversations_update_creator on public.conversations
  for update to authenticated
  using (created_by = public.auth_uid() or public.is_admin())
  with check (created_by = public.auth_uid() or public.is_admin());
create policy conversations_delete_creator on public.conversations
  for delete to authenticated
  using (created_by = public.auth_uid() or public.is_admin());

-- ---- conversation_members -----------------------------------------------------------------------
create policy conv_members_select on public.conversation_members
  for select to authenticated
  using (
    user_id = public.auth_uid()
    or public.is_conversation_member(conversation_id)
    or public.is_admin()
  );
create policy conv_members_insert_creator on public.conversation_members
  for insert to authenticated
  with check (
    public.is_admin()
    or exists (
      select 1 from public.conversations c
      where c.id = conversation_id and c.created_by = public.auth_uid()
    )
  );
create policy conv_members_update_own on public.conversation_members
  for update to authenticated
  using (user_id = public.auth_uid() or public.is_admin())
  with check (user_id = public.auth_uid() or public.is_admin());
create policy conv_members_delete_own on public.conversation_members
  for delete to authenticated
  using (
    user_id = public.auth_uid()
    or public.is_admin()
    or exists (
      select 1 from public.conversations c
      where c.id = conversation_id and c.created_by = public.auth_uid()
    )
  );

-- ---- messages (immutable except pinned/read_at/delivered_at) --------------------------------------
create policy messages_select_members on public.messages
  for select to authenticated
  using (public.is_conversation_member(conversation_id) or public.is_admin());
create policy messages_insert_members on public.messages
  for insert to authenticated
  with check (
    sender_id = public.auth_uid() and public.is_conversation_member(conversation_id)
  );
create policy messages_update_members on public.messages
  for update to authenticated
  using (public.is_conversation_member(conversation_id))
  with check (public.is_conversation_member(conversation_id));
-- no DELETE policy on messages: immutable. service_role only.

-- ---- message_reactions ------------------------------------------------------------------------------
create policy msg_reactions_select on public.message_reactions
  for select to authenticated
  using (
    public.is_conversation_member(
      (select m.conversation_id from public.messages m where m.id = message_reactions.message_id)
    )
    or public.is_admin()
  );
create policy msg_reactions_insert_own on public.message_reactions
  for insert to authenticated
  with check (
    user_id = public.auth_uid()
    and exists (
      select 1 from public.messages m
      where m.id = message_reactions.message_id
        and public.is_conversation_member(m.conversation_id)
    )
  );
create policy msg_reactions_delete_own on public.message_reactions
  for delete to authenticated using (user_id = public.auth_uid());

-- ---- poll_votes ---------------------------------------------------------------------------------------
create policy poll_votes_select on public.poll_votes
  for select to authenticated
  using (
    public.is_conversation_member(
      (select m.conversation_id from public.messages m where m.id = poll_votes.message_id)
    )
    or public.is_admin()
  );
create policy poll_votes_insert_own on public.poll_votes
  for insert to authenticated
  with check (
    user_id = public.auth_uid()
    and exists (
      select 1 from public.messages m
      where m.id = poll_votes.message_id
        and public.is_conversation_member(m.conversation_id)
    )
  );
create policy poll_votes_delete_own on public.poll_votes
  for delete to authenticated using (user_id = public.auth_uid());

-- ---- posts ---------------------------------------------------------------------------------------------
create policy posts_select on public.posts
  for select to authenticated
  using (removed_at is null or author_id = public.auth_uid() or public.is_moderator());
create policy posts_insert_own on public.posts
  for insert to authenticated with check (author_id = public.auth_uid());
create policy posts_update_author_or_mod on public.posts
  for update to authenticated
  using (author_id = public.auth_uid() or public.is_moderator())
  with check (author_id = public.auth_uid() or public.is_moderator());
create policy posts_delete_author_or_mod on public.posts
  for delete to authenticated
  using (author_id = public.auth_uid() or public.is_moderator());

-- ---- post_reactions (own rows) --------------------------------------------------------------------------
create policy post_reactions_select_own on public.post_reactions
  for select to authenticated using (user_id = public.auth_uid());
create policy post_reactions_insert_own on public.post_reactions
  for insert to authenticated with check (user_id = public.auth_uid());
create policy post_reactions_update_own on public.post_reactions
  for update to authenticated
  using (user_id = public.auth_uid()) with check (user_id = public.auth_uid());
create policy post_reactions_delete_own on public.post_reactions
  for delete to authenticated using (user_id = public.auth_uid());

-- ---- post_likes (own rows) -------------------------------------------------------------------------------
create policy post_likes_select_own on public.post_likes
  for select to authenticated using (user_id = public.auth_uid());
create policy post_likes_insert_own on public.post_likes
  for insert to authenticated with check (user_id = public.auth_uid());
create policy post_likes_delete_own on public.post_likes
  for delete to authenticated using (user_id = public.auth_uid());

-- ---- comments ---------------------------------------------------------------------------------------------
create policy comments_select_authenticated on public.comments
  for select to authenticated using (true);
create policy comments_insert_own on public.comments
  for insert to authenticated with check (author_id = public.auth_uid());
create policy comments_update_author_or_mod on public.comments
  for update to authenticated
  using (author_id = public.auth_uid() or public.is_moderator())
  with check (author_id = public.auth_uid() or public.is_moderator());
create policy comments_delete_author_or_mod on public.comments
  for delete to authenticated
  using (author_id = public.auth_uid() or public.is_moderator());

-- ---- reels --------------------------------------------------------------------------------------------------
create policy reels_select on public.reels
  for select to authenticated
  using (removed_at is null or author_id = public.auth_uid() or public.is_moderator());
create policy reels_insert_own on public.reels
  for insert to authenticated with check (author_id = public.auth_uid());
create policy reels_update_author_or_mod on public.reels
  for update to authenticated
  using (author_id = public.auth_uid() or public.is_moderator())
  with check (author_id = public.auth_uid() or public.is_moderator());
create policy reels_delete_author_or_mod on public.reels
  for delete to authenticated
  using (author_id = public.auth_uid() or public.is_moderator());

-- ---- reel_likes (own rows) -----------------------------------------------------------------------------------
create policy reel_likes_select_own on public.reel_likes
  for select to authenticated using (user_id = public.auth_uid());
create policy reel_likes_insert_own on public.reel_likes
  for insert to authenticated with check (user_id = public.auth_uid());
create policy reel_likes_delete_own on public.reel_likes
  for delete to authenticated using (user_id = public.auth_uid());

-- ---- saved_items (own rows) -----------------------------------------------------------------------------------
create policy saved_items_select_own on public.saved_items
  for select to authenticated using (user_id = public.auth_uid());
create policy saved_items_insert_own on public.saved_items
  for insert to authenticated with check (user_id = public.auth_uid());
create policy saved_items_update_own on public.saved_items
  for update to authenticated
  using (user_id = public.auth_uid()) with check (user_id = public.auth_uid());
create policy saved_items_delete_own on public.saved_items
  for delete to authenticated using (user_id = public.auth_uid());

-- ---- follows ----------------------------------------------------------------------------------------------------
create policy follows_select_own on public.follows
  for select to authenticated using (follower_id = public.auth_uid());
create policy follows_insert_own on public.follows
  for insert to authenticated
  with check (follower_id = public.auth_uid() and followee_id <> follower_id);
create policy follows_delete_own on public.follows
  for delete to authenticated using (follower_id = public.auth_uid());

-- ---- groups ------------------------------------------------------------------------------------------------------
create policy groups_select_authenticated on public.groups
  for select to authenticated using (true);
create policy groups_insert_host on public.groups
  for insert to authenticated with check (host_id = public.auth_uid());
create policy groups_update_host on public.groups
  for update to authenticated
  using (host_id = public.auth_uid() or public.is_admin())
  with check (host_id = public.auth_uid() or public.is_admin());
create policy groups_delete_host on public.groups
  for delete to authenticated
  using (host_id = public.auth_uid() or public.is_admin());

-- ---- group_members -------------------------------------------------------------------------------------------------
create policy group_members_select on public.group_members
  for select to authenticated
  using (
    user_id = public.auth_uid()
    or public.is_group_member(group_id)
    or public.is_admin()
  );
create policy group_members_insert on public.group_members
  for insert to authenticated
  with check (
    user_id = public.auth_uid()
    or public.is_admin()
    or exists (
      select 1 from public.groups g
      where g.id = group_id and g.host_id = public.auth_uid()
    )
  );
create policy group_members_update on public.group_members
  for update to authenticated
  using (
    user_id = public.auth_uid()
    or public.is_admin()
    or exists (
      select 1 from public.groups g
      where g.id = group_id and g.host_id = public.auth_uid()
    )
  )
  with check (
    user_id = public.auth_uid()
    or public.is_admin()
    or exists (
      select 1 from public.groups g
      where g.id = group_id and g.host_id = public.auth_uid()
    )
  );
create policy group_members_delete on public.group_members
  for delete to authenticated
  using (
    user_id = public.auth_uid()
    or public.is_admin()
    or exists (
      select 1 from public.groups g
      where g.id = group_id and g.host_id = public.auth_uid()
    )
  );

-- ---- group_threads --------------------------------------------------------------------------------------------------
create policy group_threads_select on public.group_threads
  for select to authenticated
  using (public.is_group_member(group_id) or public.is_admin());
create policy group_threads_insert on public.group_threads
  for insert to authenticated
  with check (
    author_id = public.auth_uid()
    and (public.is_group_member(group_id) or public.is_admin())
  );
create policy group_threads_update on public.group_threads
  for update to authenticated
  using (
    author_id = public.auth_uid()
    or public.is_admin()
    or exists (
      select 1 from public.groups g
      where g.id = group_threads.group_id and g.host_id = public.auth_uid()
    )
  )
  with check (
    author_id = public.auth_uid()
    or public.is_admin()
    or exists (
      select 1 from public.groups g
      where g.id = group_threads.group_id and g.host_id = public.auth_uid()
    )
  );
create policy group_threads_delete on public.group_threads
  for delete to authenticated
  using (
    author_id = public.auth_uid()
    or public.is_admin()
    or exists (
      select 1 from public.groups g
      where g.id = group_threads.group_id and g.host_id = public.auth_uid()
    )
  );

-- ---- group_thread_replies ---------------------------------------------------------------------------------------------
create policy group_replies_select on public.group_thread_replies
  for select to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.group_threads t
      where t.id = group_thread_replies.thread_id
        and public.is_group_member(t.group_id)
    )
  );
create policy group_replies_insert on public.group_thread_replies
  for insert to authenticated
  with check (
    author_id = public.auth_uid()
    and (
      public.is_admin()
      or exists (
        select 1 from public.group_threads t
        where t.id = group_thread_replies.thread_id
          and public.is_group_member(t.group_id)
      )
    )
  );
create policy group_replies_update on public.group_thread_replies
  for update to authenticated
  using (
    author_id = public.auth_uid()
    or public.is_admin()
    or exists (
      select 1
      from public.group_threads t
      join public.groups g on g.id = t.group_id
      where t.id = group_thread_replies.thread_id
        and g.host_id = public.auth_uid()
    )
  )
  with check (
    author_id = public.auth_uid()
    or public.is_admin()
    or exists (
      select 1
      from public.group_threads t
      join public.groups g on g.id = t.group_id
      where t.id = group_thread_replies.thread_id
        and g.host_id = public.auth_uid()
    )
  );
create policy group_replies_delete on public.group_thread_replies
  for delete to authenticated
  using (
    author_id = public.auth_uid()
    or public.is_admin()
    or exists (
      select 1
      from public.group_threads t
      join public.groups g on g.id = t.group_id
      where t.id = group_thread_replies.thread_id
        and g.host_id = public.auth_uid()
    )
  );

-- ---- group_resources ----------------------------------------------------------------------------------------------------
create policy group_resources_select on public.group_resources
  for select to authenticated
  using (public.is_group_member(group_id) or public.is_admin());
create policy group_resources_insert on public.group_resources
  for insert to authenticated
  with check (
    uploaded_by = public.auth_uid()
    and (public.is_group_member(group_id) or public.is_admin())
  );
create policy group_resources_update on public.group_resources
  for update to authenticated
  using (
    uploaded_by = public.auth_uid()
    or public.is_admin()
    or exists (
      select 1 from public.groups g
      where g.id = group_resources.group_id and g.host_id = public.auth_uid()
    )
  )
  with check (
    uploaded_by = public.auth_uid()
    or public.is_admin()
    or exists (
      select 1 from public.groups g
      where g.id = group_resources.group_id and g.host_id = public.auth_uid()
    )
  );
create policy group_resources_delete on public.group_resources
  for delete to authenticated
  using (
    uploaded_by = public.auth_uid()
    or public.is_admin()
    or exists (
      select 1 from public.groups g
      where g.id = group_resources.group_id and g.host_id = public.auth_uid()
    )
  );

-- ---- group_events ---------------------------------------------------------------------------------------------------------
create policy group_events_select on public.group_events
  for select to authenticated
  using (public.is_group_member(group_id) or public.is_admin());
create policy group_events_insert on public.group_events
  for insert to authenticated
  with check (
    created_by = public.auth_uid()
    and (public.is_group_member(group_id) or public.is_admin())
  );
create policy group_events_update on public.group_events
  for update to authenticated
  using (
    created_by = public.auth_uid()
    or public.is_admin()
    or exists (
      select 1 from public.groups g
      where g.id = group_events.group_id and g.host_id = public.auth_uid()
    )
  )
  with check (
    created_by = public.auth_uid()
    or public.is_admin()
    or exists (
      select 1 from public.groups g
      where g.id = group_events.group_id and g.host_id = public.auth_uid()
    )
  );
create policy group_events_delete on public.group_events
  for delete to authenticated
  using (
    created_by = public.auth_uid()
    or public.is_admin()
    or exists (
      select 1 from public.groups g
      where g.id = group_events.group_id and g.host_id = public.auth_uid()
    )
  );

-- ---- notifications (no insert/delete for users) ------------------------------------------------------------------------------
create policy notifications_select_own on public.notifications
  for select to authenticated using (user_id = public.auth_uid());
create policy notifications_update_read_own on public.notifications
  for update to authenticated
  using (user_id = public.auth_uid()) with check (user_id = public.auth_uid());

-- ---- notification_prefs (own row) ----------------------------------------------------------------------------------------------
create policy notif_prefs_select_own on public.notification_prefs
  for select to authenticated using (user_id = public.auth_uid());
create policy notif_prefs_insert_own on public.notification_prefs
  for insert to authenticated with check (user_id = public.auth_uid());
create policy notif_prefs_update_own on public.notification_prefs
  for update to authenticated
  using (user_id = public.auth_uid()) with check (user_id = public.auth_uid());
create policy notif_prefs_delete_own on public.notification_prefs
  for delete to authenticated using (user_id = public.auth_uid());

-- ---- feature_flags --------------------------------------------------------------------------------------------------------------
create policy feature_flags_select_authenticated on public.feature_flags
  for select to authenticated using (true);
create policy feature_flags_insert_admin on public.feature_flags
  for insert to authenticated with check (public.is_admin());
create policy feature_flags_update_admin on public.feature_flags
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy feature_flags_delete_admin on public.feature_flags
  for delete to authenticated using (public.is_admin());

-- ---- audit_log (SELECT moderators only; INSERT via write_audit() RPC only) --------------------------------------------------------
create policy audit_log_select_moderator on public.audit_log
  for select to authenticated using (public.is_moderator());

-- ---- mod_reports ------------------------------------------------------------------------------------------------------------------
create policy mod_reports_insert_own on public.mod_reports
  for insert to authenticated with check (reporter_id = public.auth_uid());
create policy mod_reports_select on public.mod_reports
  for select to authenticated
  using (reporter_id = public.auth_uid() or public.is_moderator());
create policy mod_reports_update_moderator on public.mod_reports
  for update to authenticated
  using (public.is_moderator()) with check (public.is_moderator());

-- ---- broadcasts (staff / moderator / admin) ----------------------------------------------------------------------------------------
create policy broadcasts_select_authenticated on public.broadcasts
  for select to authenticated using (true);
create policy broadcasts_insert_staff on public.broadcasts
  for insert to authenticated
  with check (
    author_id = public.auth_uid()
    and public.profile_role() in ('staff','moderator','admin')
  );
create policy broadcasts_update_staff on public.broadcasts
  for update to authenticated
  using (public.profile_role() in ('staff','moderator','admin'))
  with check (public.profile_role() in ('staff','moderator','admin'));
create policy broadcasts_delete_staff on public.broadcasts
  for delete to authenticated
  using (public.profile_role() in ('staff','moderator','admin'));

-- ---- invites ------------------------------------------------------------------------------------------------------------------------
create policy invites_insert_own on public.invites
  for insert to authenticated with check (inviter_id = public.auth_uid());
create policy invites_select_own on public.invites
  for select to authenticated
  using (
    inviter_id = public.auth_uid()
    or accepted_by = public.auth_uid()
    or public.is_admin()
  );
create policy invites_delete_own on public.invites
  for delete to authenticated using (inviter_id = public.auth_uid());

-- ---- achievements --------------------------------------------------------------------------------------------------------------------
create policy achievements_select_authenticated on public.achievements
  for select to authenticated using (true);
create policy achievements_insert_admin on public.achievements
  for insert to authenticated with check (public.is_admin());
create policy achievements_update_admin on public.achievements
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy achievements_delete_admin on public.achievements
  for delete to authenticated using (public.is_admin());

-- ---- user_achievements (awarded by service_role only) ----------------------------------------------------------------------------------
create policy user_achievements_select_authenticated on public.user_achievements
  for select to authenticated using (true);

-- ---- certificates ------------------------------------------------------------------------------------------------------------------------
create policy certificates_select_own on public.certificates
  for select to authenticated
  using (user_id = public.auth_uid() or issuer_id = public.auth_uid() or public.is_admin());
create policy certificates_insert_issuer on public.certificates
  for insert to authenticated
  with check (
    public.is_admin()
    or (issuer_id = public.auth_uid() and public.has_cap(public.auth_uid(), 'teach'))
  );

-- ---- streaks (own row) ----------------------------------------------------------------------------------------------------------------------
create policy streaks_select_own on public.streaks
  for select to authenticated using (user_id = public.auth_uid());
create policy streaks_insert_own on public.streaks
  for insert to authenticated with check (user_id = public.auth_uid());
create policy streaks_update_own on public.streaks
  for update to authenticated
  using (user_id = public.auth_uid()) with check (user_id = public.auth_uid());
create policy streaks_delete_own on public.streaks
  for delete to authenticated using (user_id = public.auth_uid());

-- ---- library_items --------------------------------------------------------------------------------------------------------------------------
create policy library_items_select_authenticated on public.library_items
  for select to authenticated using (true);
create policy library_items_insert_teacher on public.library_items
  for insert to authenticated
  with check (
    author_id = public.auth_uid()
    and (public.has_cap(public.auth_uid(), 'teach') or public.is_admin())
  );
create policy library_items_update_teacher on public.library_items
  for update to authenticated
  using (author_id = public.auth_uid() or public.is_admin())
  with check (author_id = public.auth_uid() or public.is_admin());
create policy library_items_delete_teacher on public.library_items
  for delete to authenticated
  using (author_id = public.auth_uid() or public.is_admin());

-- ---- reader_progress (own rows) ----------------------------------------------------------------------------------------------------------------
create policy reader_progress_select_own on public.reader_progress
  for select to authenticated using (user_id = public.auth_uid());
create policy reader_progress_insert_own on public.reader_progress
  for insert to authenticated with check (user_id = public.auth_uid());
create policy reader_progress_update_own on public.reader_progress
  for update to authenticated
  using (user_id = public.auth_uid()) with check (user_id = public.auth_uid());
create policy reader_progress_delete_own on public.reader_progress
  for delete to authenticated using (user_id = public.auth_uid());

-- ---- memorization_items (own rows) ---------------------------------------------------------------------------------------------------------------
create policy memorization_select_own on public.memorization_items
  for select to authenticated using (user_id = public.auth_uid());
create policy memorization_insert_own on public.memorization_items
  for insert to authenticated with check (user_id = public.auth_uid());
create policy memorization_update_own on public.memorization_items
  for update to authenticated
  using (user_id = public.auth_uid()) with check (user_id = public.auth_uid());
create policy memorization_delete_own on public.memorization_items
  for delete to authenticated using (user_id = public.auth_uid());

-- ---- user_notes (own rows) -------------------------------------------------------------------------------------------------------------------------
create policy user_notes_select_own on public.user_notes
  for select to authenticated using (user_id = public.auth_uid());
create policy user_notes_insert_own on public.user_notes
  for insert to authenticated with check (user_id = public.auth_uid());
create policy user_notes_update_own on public.user_notes
  for update to authenticated
  using (user_id = public.auth_uid()) with check (user_id = public.auth_uid());
create policy user_notes_delete_own on public.user_notes
  for delete to authenticated using (user_id = public.auth_uid());

-- ---- search_recents (own rows) -----------------------------------------------------------------------------------------------------------------------
create policy search_recents_select_own on public.search_recents
  for select to authenticated using (user_id = public.auth_uid());
create policy search_recents_insert_own on public.search_recents
  for insert to authenticated with check (user_id = public.auth_uid());
create policy search_recents_delete_own on public.search_recents
  for delete to authenticated using (user_id = public.auth_uid());

-- ---- celebrations_seen (own rows) ----------------------------------------------------------------------------------------------------------------------
create policy celebrations_select_own on public.celebrations_seen
  for select to authenticated using (user_id = public.auth_uid());
create policy celebrations_insert_own on public.celebrations_seen
  for insert to authenticated with check (user_id = public.auth_uid());
create policy celebrations_delete_own on public.celebrations_seen
  for delete to authenticated using (user_id = public.auth_uid());

-- ---- noor_messages (own rows) ----------------------------------------------------------------------------------------------------------------------------
create policy noor_messages_select_own on public.noor_messages
  for select to authenticated using (user_id = public.auth_uid());
create policy noor_messages_insert_own on public.noor_messages
  for insert to authenticated with check (user_id = public.auth_uid());
create policy noor_messages_update_own on public.noor_messages
  for update to authenticated
  using (user_id = public.auth_uid()) with check (user_id = public.auth_uid());
create policy noor_messages_delete_own on public.noor_messages
  for delete to authenticated using (user_id = public.auth_uid());

-- ============================================================================
-- SECTION 7 — GRANTS & REVOKES
--   Postgres default privileges in Supabase already grant DML to
--   anon/authenticated/service_role; we re-assert them explicitly and then
--   close the holes that must stay closed.
-- ============================================================================

grant usage on schema public to anon, authenticated, service_role;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on all tables in schema public to anon;
grant all on all tables in schema public to service_role;

-- audit_log: append-only. Users interact ONLY through public.write_audit().
revoke all on public.audit_log from anon;
revoke insert, update, delete on public.audit_log from authenticated;
grant select on public.audit_log to authenticated;   -- filtered by RLS (moderators only)

revoke all on function public.write_audit(text, text, text, jsonb) from public, anon;
grant execute on function public.write_audit(text, text, text, jsonb) to authenticated, service_role;

alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public
  grant select on tables to anon;
alter default privileges in schema public
  grant all on tables to service_role;
