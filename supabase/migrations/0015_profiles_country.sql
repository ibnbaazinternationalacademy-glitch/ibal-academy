-- ============================================================================
-- 0015_profiles_country.sql — the hand says where they gather from.
--
-- WHAT THIS DOES:
--   One nullable column on public.profiles: `country`, the ISO 3166-1
--   alpha-2 code (two letters, uppercase), set ONLY by the hand that
--   owns the row — the same RLS the profile already lives under. The
--   live room carries exactly what the hand wrote; a hand that said
--   nothing is never guessed for. No IP geolocation, no inference —
--   an invented country is a lie the room cannot afford.
--
-- WHY A MIGRATION: the live audience panel shows country flags for
--   the viewers who chose to share theirs. The column must exist on
--   the platform before any client can carry it.
--
-- SAFETY: purely additive (add column if not exists), nullable, with
--   a CHECK that refuses anything but a real two-letter code or null.
--   Idempotent: running it twice changes nothing.
-- ============================================================================

alter table public.profiles
  add column if not exists country text
  check (country is null or (country ~ '^[A-Z]{2}$'));

comment on column public.profiles.country is
  'ISO 3166-1 alpha-2, self-declared by the row owner; null means the hand said nothing';
