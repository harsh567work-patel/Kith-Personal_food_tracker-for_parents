-- Harden SECURITY DEFINER grants against Supabase default privileges (anon),
-- optimize auth.uid() initplans in RLS policies, and add missing FK indexes.

-- 1. Explicitly revoke default anon/public grants on SECURITY DEFINER functions
revoke all on function public.current_family_id() from public, anon;
grant execute on function public.current_family_id() to authenticated;

revoke all on function public.generate_join_code() from public, anon, authenticated;

revoke all on function public.create_family_and_profile(text, text, text, text) from public, anon;
grant execute on function public.create_family_and_profile(text, text, text, text) to authenticated;

revoke all on function public.join_family_by_code(text, text, text, text) from public, anon;
grant execute on function public.join_family_by_code(text, text, text, text) to authenticated;

-- 2. Wrap auth.uid() in (select auth.uid()) to avoid per-row re-evaluation (auth_rls_initplan)
drop policy if exists "profiles_select_family" on public.profiles;
create policy "profiles_select_family"
  on public.profiles for select
  to authenticated
  using (family_id = (select public.current_family_id()) or id = (select auth.uid()));

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (
    id = (select auth.uid())
    and family_id = (select public.current_family_id())
  );

drop policy if exists "meal_logs_insert_own" on public.meal_logs;
create policy "meal_logs_insert_own"
  on public.meal_logs for insert
  to authenticated
  with check (
    family_id = (select public.current_family_id())
    and eater_id = (select auth.uid())
  );

drop policy if exists "meal_logs_delete_own" on public.meal_logs;
create policy "meal_logs_delete_own"
  on public.meal_logs for delete
  to authenticated
  using (
    family_id = (select public.current_family_id())
    and eater_id = (select auth.uid())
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

drop policy if exists "drink_logs_insert_own" on public.drink_logs;
create policy "drink_logs_insert_own"
  on public.drink_logs for insert
  to authenticated
  with check (
    family_id = (select public.current_family_id())
    and eater_id = (select auth.uid())
  );

drop policy if exists "drink_logs_update_own" on public.drink_logs;
create policy "drink_logs_update_own"
  on public.drink_logs for update
  to authenticated
  using (
    family_id = (select public.current_family_id())
    and eater_id = (select auth.uid())
  )
  with check (
    family_id = (select public.current_family_id())
    and eater_id = (select auth.uid())
  );

drop policy if exists "drink_logs_delete_own" on public.drink_logs;
create policy "drink_logs_delete_own"
  on public.drink_logs for delete
  to authenticated
  using (
    family_id = (select public.current_family_id())
    and eater_id = (select auth.uid())
  );

-- 3. Add covering indexes for foreign keys
create index if not exists idx_profiles_family_id on public.profiles (family_id);
create index if not exists idx_meal_logs_eater_id on public.meal_logs (eater_id);
create index if not exists idx_meal_logs_dish_id on public.meal_logs (dish_id);
create index if not exists idx_drink_logs_eater_id on public.drink_logs (eater_id);
