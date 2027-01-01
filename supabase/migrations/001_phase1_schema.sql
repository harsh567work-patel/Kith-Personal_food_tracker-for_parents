-- Kith Health Phase 1 Schema, Hardened Join-Code Auth & Row-Level Security
-- Run this in Supabase SQL Editor, then run supabase/seed.sql to seed public.dishes.

create extension if not exists pgcrypto;

-- 1. Families table (8+ char high-entropy join code)
create table if not exists public.families (
  id uuid primary key default gen_random_uuid(),
  join_code text not null unique check (char_length(join_code) >= 8),
  name text not null,
  created_at timestamptz not null default now()
);

-- 2. Profiles table (linked to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  family_id uuid not null references public.families(id) on delete cascade,
  display_name text not null,
  role text not null check (role in ('parent', 'child')),
  preferred_lang text not null default 'hi' check (preferred_lang in ('en', 'hi')),
  created_at timestamptz not null default now()
);

-- 3. Dishes table (seeded from Anuvaad INDB via supabase/seed.sql)
create table if not exists public.dishes (
  id text primary key,
  food_code text not null unique,
  name_en text not null,
  name_hi text not null default '',
  group_name text not null default 'Cooked Dish',
  serving_unit text not null default 'katori / bowl',
  serving_kcal integer not null default 0,
  serving_protein_g numeric(6, 1) not null default 0,
  serving_carbs_g numeric(6, 1) not null default 0,
  serving_fat_g numeric(6, 1) not null default 0,
  serving_fiber_g numeric(6, 1) not null default 0,
  per100_kcal integer not null default 0,
  source text not null default 'anuv_indb',
  is_cooked boolean not null default true
);

-- 4. Meal logs table (dish_id references public.dishes)
create table if not exists public.meal_logs (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  eater_id uuid not null references auth.users(id) on delete cascade,
  eater_name text not null,
  dish_id text references public.dishes(id),
  dish_name_snapshot text not null,
  dish_name_hi_snapshot text not null default '',
  meal_slot text not null check (meal_slot in ('breakfast', 'lunch', 'snack', 'dinner')),
  serving_unit text not null default 'katori / bowl',
  quantity numeric(4, 1) not null default 1.0 check (quantity > 0),
  est_kcal integer not null default 0,
  est_protein_g numeric(6, 1) not null default 0,
  est_carbs_g numeric(6, 1) not null default 0,
  est_fat_g numeric(6, 1) not null default 0,
  logged_at timestamptz not null default now()
);

create index if not exists idx_meal_logs_family_logged_at
  on public.meal_logs (family_id, logged_at desc);

-- 5. Drink / hydration logs table
create table if not exists public.drink_logs (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  eater_id uuid not null references auth.users(id) on delete cascade,
  eater_name text not null,
  drink_type text not null check (drink_type in ('water', 'chai', 'milk', 'chaas', 'juice')),
  amount_ml integer not null check (amount_ml > 0 and amount_ml <= 2000),
  sugar_level text not null default 'regular' check (sugar_level in ('none', 'light', 'regular')),
  est_kcal integer not null default 0,
  logged_at timestamptz not null default now()
);

create index if not exists idx_drink_logs_family_logged_at
  on public.drink_logs (family_id, logged_at desc);

-- 6. Private rate-limit audit table for join_family_by_code (no client access)
create table if not exists public.join_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  attempted_at timestamptz not null default now(),
  succeeded boolean not null default false
);

create index if not exists idx_join_attempts_user_time
  on public.join_attempts (user_id, attempted_at desc);

-- Helper: resolve caller's family_id without recursion in RLS
create or replace function public.current_family_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select family_id from public.profiles where id = auth.uid() limit 1;
$$;

-- Helper: generate an 8-character unambiguous join code (32^8 > 1 trillion combinations)
create or replace function public.generate_join_code()
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_bytes bytea;
  v_code text;
  i integer;
begin
  loop
    v_bytes := extensions.gen_random_bytes(8);
    v_code := '';
    for i in 0..7 loop
      v_code := v_code || substr(v_alphabet, (get_byte(v_bytes, i) % 32) + 1, 1);
    end loop;
    exit when not exists (select 1 from public.families where join_code = v_code);
  end loop;
  return v_code;
end;
$$;

-- Enable Row-Level Security on EVERY table
alter table public.families enable row level security;
alter table public.profiles enable row level security;
alter table public.dishes enable row level security;
alter table public.meal_logs enable row level security;
alter table public.drink_logs enable row level security;
alter table public.join_attempts enable row level security;

-- Families RLS: read only your own family
drop policy if exists "families_select_own" on public.families;
create policy "families_select_own"
  on public.families for select
  to authenticated
  using (id = public.current_family_id());

-- Profiles RLS: read members of your own family, update display_name/lang without switching family_id
drop policy if exists "profiles_select_family" on public.profiles;
create policy "profiles_select_family"
  on public.profiles for select
  to authenticated
  using (family_id = public.current_family_id() or id = auth.uid());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (
    id = (select auth.uid())
    and family_id = (select public.current_family_id())
  );

revoke update on public.profiles from public, anon, authenticated;
grant update (display_name, preferred_lang) on public.profiles to authenticated;

-- Dishes RLS: readable by authenticated users
drop policy if exists "dishes_select_authenticated" on public.dishes;
create policy "dishes_select_authenticated"
  on public.dishes for select
  to authenticated
  using (true);

-- Meal logs RLS: family-scoped read; inserts strictly require eater_id = auth.uid()
drop policy if exists "meal_logs_select_family" on public.meal_logs;
create policy "meal_logs_select_family"
  on public.meal_logs for select
  to authenticated
  using (family_id = public.current_family_id());

drop policy if exists "meal_logs_insert_own" on public.meal_logs;
create policy "meal_logs_insert_own"
  on public.meal_logs for insert
  to authenticated
  with check (
    family_id = public.current_family_id()
    and eater_id = auth.uid()
  );

drop policy if exists "meal_logs_delete_own" on public.meal_logs;
create policy "meal_logs_delete_own"
  on public.meal_logs for delete
  to authenticated
  using (
    family_id = public.current_family_id()
    and eater_id = auth.uid()
  );

drop policy if exists "meal_logs_update_own" on public.meal_logs;
create policy "meal_logs_update_own"
  on public.meal_logs for update
  to authenticated
  using (
    family_id = (select public.current_family_id())
    and eater_id = (select auth.uid())
  )
  with check (
    family_id = (select public.current_family_id())
    and eater_id = (select auth.uid())
  );

revoke update on public.meal_logs from public, anon, authenticated;
grant update (
  dish_id,
  dish_name_snapshot,
  dish_name_hi_snapshot,
  meal_slot,
  serving_unit,
  quantity,
  est_kcal,
  est_protein_g,
  est_carbs_g,
  est_fat_g
) on public.meal_logs to authenticated;

-- Drink logs RLS: family-scoped read; inserts/updates/deletes strictly require eater_id = auth.uid()
drop policy if exists "drink_logs_select_family" on public.drink_logs;
create policy "drink_logs_select_family"
  on public.drink_logs for select
  to authenticated
  using (family_id = public.current_family_id());

drop policy if exists "drink_logs_insert_own" on public.drink_logs;
create policy "drink_logs_insert_own"
  on public.drink_logs for insert
  to authenticated
  with check (
    family_id = public.current_family_id()
    and eater_id = auth.uid()
  );

drop policy if exists "drink_logs_update_own" on public.drink_logs;
create policy "drink_logs_update_own"
  on public.drink_logs for update
  to authenticated
  using (
    family_id = public.current_family_id()
    and eater_id = auth.uid()
  )
  with check (
    family_id = public.current_family_id()
    and eater_id = auth.uid()
  );

drop policy if exists "drink_logs_delete_own" on public.drink_logs;
create policy "drink_logs_delete_own"
  on public.drink_logs for delete
  to authenticated
  using (
    family_id = (select public.current_family_id())
    and eater_id = (select auth.uid())
  );

revoke update on public.drink_logs from public, anon, authenticated;
grant update (
  drink_type,
  amount_ml,
  sugar_level,
  est_kcal
) on public.drink_logs to authenticated;

-- RPC: Create a new family with a unique 8-char join code & attach caller profile
create or replace function public.create_family_and_profile(
  p_family_name text,
  p_display_name text,
  p_role text,
  p_lang text default 'hi'
)
returns table (
  family_id uuid,
  join_code text,
  family_name text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_code text;
  v_family_id uuid;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if p_role not in ('parent', 'child') then
    raise exception 'Invalid role';
  end if;

  if length(trim(coalesce(p_family_name, ''))) < 1 or length(trim(coalesce(p_display_name, ''))) < 1 then
    raise exception 'Family name and display name are required';
  end if;

  v_code := public.generate_join_code();

  insert into public.families (join_code, name)
  values (v_code, trim(p_family_name))
  returning id into v_family_id;

  insert into public.profiles (id, family_id, display_name, role, preferred_lang)
  values (v_uid, v_family_id, trim(p_display_name), p_role, coalesce(p_lang, 'hi'))
  on conflict (id) do update
    set family_id = excluded.family_id,
        display_name = excluded.display_name,
        role = excluded.role,
        preferred_lang = excluded.preferred_lang;

  return query select v_family_id, v_code, trim(p_family_name);
end;
$$;

-- RPC: Join an existing family by 8-char join code (with per-user brute-force rate limit)
create or replace function public.join_family_by_code(
  p_join_code text,
  p_display_name text,
  p_role text,
  p_lang text default 'hi'
)
returns table (
  family_id uuid,
  join_code text,
  family_name text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_normalized text;
  v_recent_failures integer;
  v_family record;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if p_role not in ('parent', 'child') then
    raise exception 'Invalid role';
  end if;

  if length(trim(coalesce(p_display_name, ''))) < 1 then
    raise exception 'Display name is required';
  end if;

  -- Rate-limit: max 5 failed guesses per 15 minutes for this user
  select count(*)
    into v_recent_failures
    from public.join_attempts
   where user_id = v_uid
     and succeeded = false
     and attempted_at > now() - interval '15 minutes';

  if v_recent_failures >= 5 then
    raise exception 'Too many attempts. Please wait 15 minutes before trying again.';
  end if;

  v_normalized := regexp_replace(upper(trim(coalesce(p_join_code, ''))), '[^A-Z0-9]', '', 'g');

  if char_length(v_normalized) < 8 then
    insert into public.join_attempts (user_id, succeeded) values (v_uid, false);
    return;
  end if;

  select id, families.join_code, name
    into v_family
    from public.families
   where upper(families.join_code) = v_normalized
   limit 1;

  if v_family.id is null then
    insert into public.join_attempts (user_id, succeeded) values (v_uid, false);
    return;
  end if;

  insert into public.join_attempts (user_id, succeeded) values (v_uid, true);

  insert into public.profiles (id, family_id, display_name, role, preferred_lang)
  values (v_uid, v_family.id, trim(p_display_name), p_role, coalesce(p_lang, 'hi'))
  on conflict (id) do update
    set family_id = excluded.family_id,
        display_name = excluded.display_name,
        role = excluded.role,
        preferred_lang = excluded.preferred_lang;

  return query select v_family.id, v_family.join_code, v_family.name;
end;
$$;

-- Restrict RPC execution strictly to authenticated users
revoke all on function public.current_family_id() from public;
grant execute on function public.current_family_id() to authenticated;

revoke all on function public.generate_join_code() from public;

revoke all on function public.create_family_and_profile(text, text, text, text) from public;
grant execute on function public.create_family_and_profile(text, text, text, text) to authenticated;

revoke all on function public.join_family_by_code(text, text, text, text) from public;
grant execute on function public.join_family_by_code(text, text, text, text) to authenticated;

-- Enable live updates on meal_logs and drink_logs
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'meal_logs'
  ) then
    alter publication supabase_realtime add table public.meal_logs;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'drink_logs'
  ) then
    alter publication supabase_realtime add table public.drink_logs;
  end if;
end $$;
