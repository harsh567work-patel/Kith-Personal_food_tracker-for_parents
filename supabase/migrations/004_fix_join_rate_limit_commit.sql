-- Return empty set on invalid join code so the failed attempt insert into public.join_attempts commits
-- instead of rolling back on exception. Lockout after 5 failures still raises the rate-limit exception.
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

revoke all on function public.join_family_by_code(text, text, text, text) from public, anon;
grant execute on function public.join_family_by_code(text, text, text, text) to authenticated;
