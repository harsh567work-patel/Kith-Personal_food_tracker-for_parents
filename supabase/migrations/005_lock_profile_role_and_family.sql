-- Lock down profiles column updates: role and family_id may only change via the
-- SECURITY DEFINER RPCs (create_family_and_profile / join_family_by_code), never direct UPDATE.
revoke update on public.profiles from public, anon, authenticated;
grant update (display_name, preferred_lang) on public.profiles to authenticated;
