-- Portable Postgres schema for user accounts, active workspace snapshots,
-- saved War-Room scenarios, and Yale ECON 159 Learning Arena progress.
-- Applied to Supabase; compatible with standard PostgreSQL (e.g., AWS RDS / Aurora).

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. User profiles
create table if not exists public.user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger user_profiles_set_updated_at
  before update on public.user_profiles
  for each row execute function public.set_updated_at();

-- 2. Active workspace snapshot ("save where they are")
create table if not exists public.user_workspace_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  active_view text not null default 'intake' check (active_view in ('intake', 'war-room', 'learning')),
  theme text not null default 'dark' check (theme in ('dark', 'light')),
  raw_scenario text not null default '' check (char_length(raw_scenario) <= 20000),
  current_model jsonb not null,
  slider_overrides jsonb not null default '{}'::jsonb,
  red_team_history jsonb not null default '[]'::jsonb,
  active_saved_scenario_id text,
  updated_at timestamptz not null default now()
);

create trigger user_workspace_state_set_updated_at
  before update on public.user_workspace_state
  for each row execute function public.set_updated_at();

-- 3. Saved & past War Room scenarios
create table if not exists public.saved_scenarios (
  id text not null check (char_length(id) > 0 and char_length(id) <= 120),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) > 0 and char_length(name) <= 200),
  model jsonb not null,
  slider_overrides jsonb not null default '{}'::jsonb,
  red_team_history jsonb not null default '[]'::jsonb,
  saved_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create index if not exists saved_scenarios_user_updated_idx
  on public.saved_scenarios (user_id, updated_at desc);

create trigger saved_scenarios_set_updated_at
  before update on public.saved_scenarios
  for each row execute function public.set_updated_at();

-- 4. Learning Arena progress (Yale ECON 159 drills)
create table if not exists public.learning_attempts (
  user_id uuid not null references auth.users(id) on delete cascade,
  drill_id text not null check (char_length(drill_id) > 0 and char_length(drill_id) <= 120),
  selected_choice_id text not null check (char_length(selected_choice_id) > 0 and char_length(selected_choice_id) <= 120),
  selected_factors jsonb not null default '[]'::jsonb,
  choice_correct boolean not null,
  factor_accuracy double precision not null check (factor_accuracy >= 0 and factor_accuracy <= 1),
  completed_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, drill_id)
);

create trigger learning_attempts_set_updated_at
  before update on public.learning_attempts
  for each row execute function public.set_updated_at();

-- Explicit privileges: authenticated only (no anon access)
revoke all on public.user_profiles from public, anon;
revoke all on public.user_workspace_state from public, anon;
revoke all on public.saved_scenarios from public, anon;
revoke all on public.learning_attempts from public, anon;

grant select, insert, update, delete on public.user_profiles to authenticated;
grant select, insert, update, delete on public.user_workspace_state to authenticated;
grant select, insert, update, delete on public.saved_scenarios to authenticated;
grant select, insert, update, delete on public.learning_attempts to authenticated;

-- Enable Row Level Security on every exposed table
alter table public.user_profiles enable row level security;
alter table public.user_workspace_state enable row level security;
alter table public.saved_scenarios enable row level security;
alter table public.learning_attempts enable row level security;

-- RLS policies: user_profiles
create policy "user_profiles_select_own"
  on public.user_profiles for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "user_profiles_insert_own"
  on public.user_profiles for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "user_profiles_update_own"
  on public.user_profiles for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "user_profiles_delete_own"
  on public.user_profiles for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- RLS policies: user_workspace_state
create policy "user_workspace_state_select_own"
  on public.user_workspace_state for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "user_workspace_state_insert_own"
  on public.user_workspace_state for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "user_workspace_state_update_own"
  on public.user_workspace_state for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "user_workspace_state_delete_own"
  on public.user_workspace_state for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- RLS policies: saved_scenarios
create policy "saved_scenarios_select_own"
  on public.saved_scenarios for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "saved_scenarios_insert_own"
  on public.saved_scenarios for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "saved_scenarios_update_own"
  on public.saved_scenarios for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "saved_scenarios_delete_own"
  on public.saved_scenarios for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- RLS policies: learning_attempts
create policy "learning_attempts_select_own"
  on public.learning_attempts for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "learning_attempts_insert_own"
  on public.learning_attempts for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "learning_attempts_update_own"
  on public.learning_attempts for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "learning_attempts_delete_own"
  on public.learning_attempts for delete
  to authenticated
  using ((select auth.uid()) = user_id);
