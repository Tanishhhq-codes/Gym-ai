-- ============================================================
-- GymAI Supabase Schema
-- Run this in the Supabase SQL Editor (Dashboard → SQL Editor)
-- ============================================================

-- 1. PROFILES TABLE
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  age int,
  weight_kg numeric,
  height_cm numeric,
  goal text default 'muscle_gain',
  experience_level text default 'beginner',
  days_per_week int default 4,
  is_vegetarian boolean default false,
  created_at timestamptz default now()
);

alter table public.profiles enable row level security;

create policy "Users can read own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', '')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- 2. WORKOUT SESSIONS TABLE
create table if not exists public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  split text,
  exercises jsonb default '[]'::jsonb,
  notes text default '',
  completed_at timestamptz default now()
);

create index if not exists idx_workout_sessions_user on public.workout_sessions(user_id);
create index if not exists idx_workout_sessions_completed on public.workout_sessions(completed_at desc);

alter table public.workout_sessions enable row level security;

create policy "Users can read own sessions"
  on public.workout_sessions for select
  using (auth.uid() = user_id);

create policy "Users can insert own sessions"
  on public.workout_sessions for insert
  with check (auth.uid() = user_id);

create policy "Users can delete own sessions"
  on public.workout_sessions for delete
  using (auth.uid() = user_id);


-- 3. DIET PLANS TABLE
create table if not exists public.diet_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  calories_target int default 0,
  protein_target_g int default 0,
  carbs_target_g int default 0,
  fats_target_g int default 0,
  meals jsonb default '[]'::jsonb,
  is_vegetarian boolean default false,
  created_at timestamptz default now()
);

create index if not exists idx_diet_plans_user on public.diet_plans(user_id);

alter table public.diet_plans enable row level security;

create policy "Users can read own diet plans"
  on public.diet_plans for select
  using (auth.uid() = user_id);

create policy "Users can insert own diet plans"
  on public.diet_plans for insert
  with check (auth.uid() = user_id);

create policy "Users can update own diet plans"
  on public.diet_plans for update
  using (auth.uid() = user_id);

create policy "Users can delete own diet plans"
  on public.diet_plans for delete
  using (auth.uid() = user_id);


-- 4. GYM EQUIPMENT TABLE
create table if not exists public.gym_equipment (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  machine text not null,
  exercises text[] default '{}'
);

create index if not exists idx_gym_equipment_user on public.gym_equipment(user_id);

alter table public.gym_equipment enable row level security;

create policy "Users can read own equipment"
  on public.gym_equipment for select
  using (auth.uid() = user_id);

create policy "Users can insert own equipment"
  on public.gym_equipment for insert
  with check (auth.uid() = user_id);

create policy "Users can update own equipment"
  on public.gym_equipment for update
  using (auth.uid() = user_id);

create policy "Users can delete own equipment"
  on public.gym_equipment for delete
  using (auth.uid() = user_id);
