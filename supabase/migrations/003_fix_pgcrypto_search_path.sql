-- Qualify extensions.gen_random_bytes so generate_join_code works when pgcrypto is installed in extensions schema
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

revoke all on function public.generate_join_code() from public, anon, authenticated;
