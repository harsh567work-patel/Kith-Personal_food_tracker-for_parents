-- Defense-in-depth column-level UPDATE locks on meal_logs and drink_logs:
-- family_id, eater_id, eater_name, id, and logged_at cannot be modified via direct UPDATE.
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

revoke update on public.drink_logs from public, anon, authenticated;
grant update (
  drink_type,
  amount_ml,
  sugar_level,
  est_kcal
) on public.drink_logs to authenticated;
