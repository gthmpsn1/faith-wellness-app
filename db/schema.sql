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

-- Phase 2: daily habits + weight & goals.

alter table profiles add column if not exists height_in numeric(5,2);

-- One row per profile per calendar day: water count, devotion check-off,
-- and whether a weigh-in was logged that day (the weight itself lives in
-- weigh_ins). Workout taps are weekly, not daily — see workout_taps below.
create table if not exists daily_habit_logs (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  log_date date not null,
  water_count smallint not null default 0,
  devotion_done boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (profile_id, log_date),
  constraint water_count_range check (water_count between 0 and 4)
);

create index if not exists idx_daily_habit_logs_profile_date
  on daily_habit_logs(profile_id, log_date);

drop trigger if exists trg_daily_habit_logs_updated_at on daily_habit_logs;
create trigger trg_daily_habit_logs_updated_at
  before update on daily_habit_logs
  for each row execute function set_updated_at();

-- One row per profile per ISO week (week_start = that week's Monday).
-- 3 taps/week is the target; all 3 earns the weekly workout trophy.
create table if not exists workout_taps (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  week_start date not null,
  taps smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (profile_id, week_start),
  constraint taps_range check (taps between 0 and 3)
);

create index if not exists idx_workout_taps_profile_week
  on workout_taps(profile_id, week_start);

drop trigger if exists trg_workout_taps_updated_at on workout_taps;
create trigger trg_workout_taps_updated_at
  before update on workout_taps
  for each row execute function set_updated_at();

-- One row per logged weigh-in. A profile can log at most once per day
-- (enforced in the app, not the schema, to keep edits simple).
create table if not exists weigh_ins (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  weight_lb numeric(6,2) not null,
  waist_in numeric(5,2),
  logged_date date not null,
  created_at timestamptz not null default now(),
  unique (profile_id, logged_date)
);

create index if not exists idx_weigh_ins_profile_date
  on weigh_ins(profile_id, logged_date);

-- Which 1%-body-weight-lost milestones each profile has hit, and when.
-- Never deleted once earned — milestones are never taken away.
create table if not exists milestones_earned (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  milestone_pct smallint not null,
  weight_lb_at_time numeric(6,2) not null,
  earned_at timestamptz not null default now(),
  unique (profile_id, milestone_pct)
);

create index if not exists idx_milestones_earned_profile
  on milestones_earned(profile_id);

-- Dec 2026 update: About me fields + exercise as a daily item.
-- (The app also adds these on its own at startup; see lib/ensure-schema.ts.)
alter table profiles add column if not exists age smallint;
alter table profiles add column if not exists sex text;
alter table daily_habit_logs add column if not exists exercise_done boolean not null default false;
