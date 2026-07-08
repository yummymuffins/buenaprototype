-- 0001_init.sql
-- Schema for the AI Fitness Coach MVP. Mirrors src/types/index.ts.
-- Row Level Security ensures each user can only read/write their own rows.
-- All privileged logic (Claude calls, plan generation, outreach) runs in Edge
-- Functions using the service role, which bypasses RLS.

-- Extensions ----------------------------------------------------------------
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Enums ---------------------------------------------------------------------
create type goal as enum (
  'stay_strong_for_grandkids', 'improve_balance', 'maintain_independence',
  'feel_energetic', 'manage_condition'
);
create type activity_level as enum ('not_active', 'occasionally_active', 'regularly_active');
create type time_of_day as enum ('morning', 'midday', 'afternoon', 'evening');
create type consideration as enum (
  'none', 'bad_knees', 'bad_back', 'shoulder_issues',
  'balance_concerns', 'recovering_from_injury'
);
create type session_status as enum ('scheduled', 'completed', 'missed', 'rescheduled');
create type outreach_stage as enum ('none', 'first', 'second', 'backoff');
create type message_role as enum ('coach', 'user');
create type message_kind as enum ('text', 'options', 'session');

-- Profiles ------------------------------------------------------------------
create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  goal goal,
  activity_level activity_level,           -- not asked at intake; kept for later
  workout_days text[] not null default '{}', -- e.g. {'mon','wed','fri'}
  preferred_time time_of_day,
  considerations consideration[] not null default '{}',
  timezone text not null default 'America/Los_Angeles',
  expo_push_token text,
  created_at timestamptz not null default now()
);

-- Plans ---------------------------------------------------------------------
create table plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  week_start date not null,
  status text not null default 'active',
  created_at timestamptz not null default now()
);
create index plans_user_idx on plans (user_id);

-- Plan sessions (one workout) ----------------------------------------------
create table plan_sessions (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references plans (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  scheduled_date date not null,
  scheduled_time time_of_day not null,
  exercises jsonb not null default '[]', -- embedded Exercise[] at generation time
  status session_status not null default 'scheduled',
  completed_at timestamptz
);
create index plan_sessions_user_date_idx on plan_sessions (user_id, scheduled_date);

-- Chat messages -------------------------------------------------------------
create table messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  role message_role not null,
  kind message_kind not null default 'text',
  body text not null,
  options jsonb,
  created_at timestamptz not null default now()
);
create index messages_user_idx on messages (user_id, created_at);

-- Outreach state (one row per user) ----------------------------------------
create table outreach_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  stage outreach_stage not null default 'none',
  last_outreach_date date,
  backoff_until date,
  updated_at timestamptz not null default now()
);

-- Row Level Security --------------------------------------------------------
alter table profiles enable row level security;
alter table plans enable row level security;
alter table plan_sessions enable row level security;
alter table messages enable row level security;
alter table outreach_state enable row level security;

-- Each policy restricts rows to the authenticated owner.
create policy "own profile" on profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "own plans" on plans
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own plan_sessions" on plan_sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own messages" on messages
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own outreach_state" on outreach_state
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Create profile + outreach rows automatically on signup -------------------
create or replace function handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  insert into public.outreach_state (user_id) values (new.id) on conflict do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- Scheduled outreach --------------------------------------------------------
-- Runs daily at 6pm Pacific. pg_cron uses UTC; 01:00 UTC ≈ 6pm PDT / 5pm PST.
-- (The Edge Function itself skips users outside their local 8am–8pm window, so
-- exact trigger time isn't critical.) The function URL + service role key must
-- be set as Postgres settings — see docs/SETUP.md.
--
--   select cron.schedule(
--     'daily-outreach',
--     '0 1 * * *',
--     $$
--       select net.http_post(
--         url := current_setting('app.functions_base_url') || '/daily-outreach',
--         headers := jsonb_build_object(
--           'Content-Type', 'application/json',
--           'Authorization', 'Bearer ' || current_setting('app.service_role_key')
--         ),
--         body := '{}'::jsonb
--       );
--     $$
--   );
--
-- Uncomment and run after setting:
--   alter database postgres set app.functions_base_url = 'https://<ref>.functions.supabase.co';
--   alter database postgres set app.service_role_key = '<service-role-key>';
