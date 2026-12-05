-- Thompson Family — Faith & Wellness Challenge
-- Phase 1 schema: households, profiles, PIN reset requests.
-- Later phases (weigh-ins, habits, meals, workouts, leaderboard recaps, etc.)
-- add their own tables as those phases are built — see build plan doc.

create extension if not exists "pgcrypto";

-- One row per family ("household"). This app is single-household,
-- but keeping the table makes multi-family support possible later
-- without a schema change.
create table if not exists households (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

-- One row per family member. A profile belongs to exactly one household.
create table if not exists profiles (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  display_name text not null,
  photo_url text not null, -- required at signup; Vercel Blob URL
  pin_hash text not null, -- bcrypt hash of the 4-digit PIN, never store plaintext
  needs_pin_reset boolean not null default false, -- true after admin resets; person must set a new PIN on next unlock attempt
  is_admin boolean not null default false,
  goal_weight_lb numeric(6,2),
  weekly_pace_lb numeric(4,2), -- target lbs/week, e.g. 1.00
  starting_weight_lb numeric(6,2), -- captured at first weigh-in; milestones (1% increments) are computed from this
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_household on profiles(household_id);

-- "Forgot PIN?" requests, surfaced to the admin via email + an in-app badge.
create table if not exists pin_reset_requests (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  requested_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references profiles(id)
);

create index if not exists idx_pin_reset_pending
  on pin_reset_requests(profile_id)
  where resolved_at is null;

-- Keep updated_at current on profile edits.
create or replace function set_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_profiles_updated_at on profiles;
create trigger trg_profiles_updated_at
  before update on profiles
  for each row execute function set_updated_at();
