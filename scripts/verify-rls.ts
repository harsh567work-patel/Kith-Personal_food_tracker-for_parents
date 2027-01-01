/**
 * Verifies Phase 1 Supabase Row-Level Security, 8-char join codes,
 * brute-force rate limiting, 1,014 seeded dishes FK, drink_logs RLS,
 * edits/deletes, and two-client live Realtime delivery.
 *
 * Requires VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local (or env).
 * Run: npm run verify:rls
 */
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '../src/lib/database.types';

function loadEnvLocal(): void {
  const envPath = path.resolve('.env.local');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf-8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

function assert(condition: unknown, message: string): void {
  if (!condition) {
    throw new Error(`ASSERTION FAILED: ${message}`);
  }
}

async function main(): Promise<void> {
  loadEnvLocal();
  const url = process.env.VITE_SUPABASE_URL ?? '';
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY ?? '';

  if (!url || !anonKey || url.includes('your-project-id')) {
    console.error(
      'Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in .env.local. Cannot run live Supabase RLS verification.',
    );
    process.exit(1);
  }

  const clientA = createClient<Database>(url, anonKey, { auth: { persistSession: false } });
  const clientA2 = createClient<Database>(url, anonKey, { auth: { persistSession: false } });
  const clientB = createClient<Database>(url, anonKey, { auth: { persistSession: false } });

  console.log('1. Signing in anonymous test users...');
  const aAuth = await clientA.auth.signInAnonymously();
  const a2Auth = await clientA2.auth.signInAnonymously();
  const bAuth = await clientB.auth.signInAnonymously();
  assert(
    aAuth.data.user && a2Auth.data.user && bAuth.data.user,
    `Anonymous auth failed: ${aAuth.error?.message ?? a2Auth.error?.message ?? bAuth.error?.message}`,
  );

  console.log('2. Creating Family A and Family B...');
  const famA = await clientA.rpc('create_family_and_profile', {
    p_family_name: 'RLS Test Family A',
    p_display_name: 'Mom A',
    p_role: 'parent',
    p_lang: 'hi',
  });
  assert(famA.data && famA.data.length === 1, `Family A creation failed: ${famA.error?.message}`);
  const codeA = famA.data[0].join_code;
  const familyIdA = famA.data[0].family_id;
  assert(codeA.length >= 8, `Expected join code >= 8 chars, got ${codeA}`);
  console.log(`   Family A join code: ${codeA}`);

  const famB = await clientB.rpc('create_family_and_profile', {
    p_family_name: 'RLS Test Family B',
    p_display_name: 'Parent B',
    p_role: 'parent',
    p_lang: 'en',
  });
  assert(famB.data && famB.data.length === 1, `Family B creation failed: ${famB.error?.message}`);
  const familyIdB = famB.data[0].family_id;

  console.log('3. Checking seeded dishes table count (1,014 rows) & sample ID...');
  const dishCountRes = await clientA
    .from('dishes')
    .select('id', { count: 'exact', head: true });
  assert(
    dishCountRes.count === 1014,
    `Expected 1014 rows in public.dishes, got ${dishCountRes.count}. Run supabase/seed.sql first.`,
  );
  const dishCheck = await clientA.from('dishes').select('id').eq('id', 'ASC096').maybeSingle();
  assert(dishCheck.data?.id === 'ASC096', 'Missing ASC096 in public.dishes.');

  console.log('4. Joining Family A as Child A2 and subscribing to Realtime...');
  const joinRes = await clientA2.rpc('join_family_by_code', {
    p_join_code: codeA,
    p_display_name: 'Child A',
    p_role: 'child',
    p_lang: 'en',
  });
  assert(joinRes.data && joinRes.data.length === 1, `Child join failed: ${joinRes.error?.message}`);

  let realtimeReceived = false;
  let subscribedStatus = 'INIT';
  const channel = clientA2
    .channel(`verify:${familyIdA}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'meal_logs',
        filter: `family_id=eq.${familyIdA}`,
      },
      () => {
        realtimeReceived = true;
      },
    );

  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Realtime subscribe timed out (last status: ${subscribedStatus})`));
    }, 8000);
    channel.subscribe((status, err) => {
      subscribedStatus = status;
      if (status === 'SUBSCRIBED') {
        clearTimeout(timer);
        resolve();
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        clearTimeout(timer);
        reject(new Error(`Realtime subscribe failed: ${status} ${err?.message ?? ''}`));
      }
    });
  });

  console.log('5. Logging meal & drink as Mom A (with real dish_id FK)...');
  const logRes = await clientA
    .from('meal_logs')
    .insert({
      family_id: familyIdA,
      eater_id: aAuth.data.user.id,
      eater_name: 'Mom A',
      dish_id: 'ASC096',
      dish_name_snapshot: 'Chapati/Roti',
      dish_name_hi_snapshot: 'रोटी / चपाती',
      meal_slot: 'lunch',
      serving_unit: 'roti / chapati',
      quantity: 2,
      est_kcal: 146,
      est_protein_g: 4.2,
      est_carbs_g: 25.6,
      est_fat_g: 2.6,
    })
    .select('id')
    .single();
  assert(!logRes.error && logRes.data, `Mom A meal insert failed: ${logRes.error?.message}`);

  const drinkRes = await clientA
    .from('drink_logs')
    .insert({
      family_id: familyIdA,
      eater_id: aAuth.data.user.id,
      eater_name: 'Mom A',
      drink_type: 'water',
      amount_ml: 250,
      sugar_level: 'none',
      est_kcal: 0,
    })
    .select('id')
    .single();
  assert(!drinkRes.error && drinkRes.data, `Mom A drink insert failed: ${drinkRes.error?.message}`);

  const rtDeadline = Date.now() + 6000;
  while (!realtimeReceived && Date.now() < rtDeadline) {
    await new Promise((r) => setTimeout(r, 150));
  }
  await clientA2.removeChannel(channel);
  assert(realtimeReceived, 'Child A2 did not receive live Realtime INSERT within 6s!');

  console.log('6. Verifying Child A2 can read Family A meal & drink, and CANNOT delete Mom A rows...');
  const childMeals = await clientA2.from('meal_logs').select('*').eq('family_id', familyIdA);
  assert((childMeals.data?.length ?? 0) === 1, 'Child A2 did not see Mom A meal!');
  const childDrinks = await clientA2.from('drink_logs').select('*').eq('family_id', familyIdA);
  assert((childDrinks.data?.length ?? 0) === 1, 'Child A2 did not see Mom A water log!');

  await clientA2.from('meal_logs').delete().eq('id', logRes.data.id);
  const stillThere = await clientA.from('meal_logs').select('id').eq('id', logRes.data.id);
  assert((stillThere.data?.length ?? 0) === 1, 'RLS LEAK: Child deleted Mom A meal!');

  console.log('7. Verifying Family B CANNOT read or write Family A meals or drinks...');
  const crossMealRead = await clientB.from('meal_logs').select('*').eq('family_id', familyIdA);
  assert((crossMealRead.data?.length ?? 0) === 0, 'RLS LEAK: Family B read Family A meal_logs!');

  const crossDrinkRead = await clientB.from('drink_logs').select('*').eq('family_id', familyIdA);
  assert((crossDrinkRead.data?.length ?? 0) === 0, 'RLS LEAK: Family B read Family A drink_logs!');

  const crossInsert = await clientB.from('meal_logs').insert({
    family_id: familyIdA,
    eater_id: bAuth.data.user.id,
    eater_name: 'Intruder',
    dish_id: 'ASC096',
    dish_name_snapshot: 'Chapati/Roti',
    dish_name_hi_snapshot: '',
    meal_slot: 'lunch',
    serving_unit: 'roti',
    quantity: 1,
    est_kcal: 73,
    est_protein_g: 2.1,
    est_carbs_g: 12.8,
    est_fat_g: 1.3,
  });
  assert(Boolean(crossInsert.error), 'RLS LEAK: Family B inserted into Family A meal_logs!');

  console.log('7b. Verifying profiles cannot switch family_id or escalate role directly...');
  const moveFamilyRes = await clientB
    .from('profiles')
    .update({ family_id: familyIdA })
    .eq('id', bAuth.data.user.id);
  assert(Boolean(moveFamilyRes.error), 'RLS LEAK: Client B moved self into Family A!');

  const verifyStillNoMeals = await clientB.from('meal_logs').select('*').eq('family_id', familyIdA);
  assert((verifyStillNoMeals.data?.length ?? 0) === 0, 'RLS LEAK: Client B read Family A meals after update!');

  const escalateRoleRes = await clientA2
    .from('profiles')
    .update({ role: 'parent' })
    .eq('id', a2Auth.data.user.id);
  assert(Boolean(escalateRoleRes.error), 'SECURITY LEAK: Child escalated own role to parent!');

  const safeNameUpdate = await clientA2
    .from('profiles')
    .update({ display_name: 'Child A Updated' })
    .eq('id', a2Auth.data.user.id);
  assert(!safeNameUpdate.error, `Safe display_name update failed: ${safeNameUpdate.error?.message}`);

  console.log('7c. Verifying join_attempts & anon helper RPC permissions are locked...');
  const joinAttemptsRead = await clientA.from('join_attempts').select('*');
  assert(
    Boolean(joinAttemptsRead.error) || (joinAttemptsRead.data?.length ?? 0) === 0,
    'SECURITY LEAK: Client read join_attempts!',
  );

  const anonClient = createClient<Database>(url, anonKey, { auth: { persistSession: false } });
  const anonCreateRpc = await anonClient.rpc('create_family_and_profile', {
    p_family_name: 'Anon Fam',
    p_display_name: 'Anon',
    p_role: 'parent',
    p_lang: 'en',
  });
  assert(Boolean(anonCreateRpc.error), 'SECURITY LEAK: Unauthenticated anon executed create_family_and_profile!');

  const anonJoinRpc = await anonClient.rpc('join_family_by_code', {
    p_join_code: codeA,
    p_display_name: 'Anon',
    p_role: 'child',
    p_lang: 'en',
  });
  assert(Boolean(anonJoinRpc.error), 'SECURITY LEAK: Unauthenticated anon executed join_family_by_code!');

  console.log('8. Verifying Mom A can edit & delete her own meal/drink...');
  const editRes = await clientA
    .from('meal_logs')
    .update({ quantity: 3, est_kcal: 219 })
    .eq('id', logRes.data.id);
  assert(!editRes.error, `Mom A edit failed: ${editRes.error?.message}`);

  const editDrinkRes = await clientA
    .from('drink_logs')
    .update({ amount_ml: 300, sugar_level: 'light', est_kcal: 0 })
    .eq('id', drinkRes.data.id);
  assert(!editDrinkRes.error, `Mom A drink edit failed: ${editDrinkRes.error?.message}`);

  console.log('8b. Verifying meal_logs & drink_logs cannot switch family_id or eater_id on UPDATE...');
  const mealSwitchFamily = await clientA
    .from('meal_logs')
    .update({ family_id: familyIdB })
    .eq('id', logRes.data.id);
  assert(Boolean(mealSwitchFamily.error), 'SECURITY LEAK: Mom A moved meal_logs row to Family B!');

  const mealSwitchEater = await clientA
    .from('meal_logs')
    .update({ eater_id: bAuth.data.user.id })
    .eq('id', logRes.data.id);
  assert(Boolean(mealSwitchEater.error), 'SECURITY LEAK: Mom A reassigned meal_logs eater_id!');

  const drinkSwitchFamily = await clientA
    .from('drink_logs')
    .update({ family_id: familyIdB })
    .eq('id', drinkRes.data.id);
  assert(Boolean(drinkSwitchFamily.error), 'SECURITY LEAK: Mom A moved drink_logs row to Family B!');

  const drinkSwitchEater = await clientA
    .from('drink_logs')
    .update({ eater_id: bAuth.data.user.id })
    .eq('id', drinkRes.data.id);
  assert(Boolean(drinkSwitchEater.error), 'SECURITY LEAK: Mom A reassigned drink_logs eater_id!');

  const verifyFamilyBEmpty = await clientB.from('meal_logs').select('*').eq('family_id', familyIdB);
  assert((verifyFamilyBEmpty.data?.length ?? 0) === 0, 'SECURITY LEAK: Foreign meal row pushed into Family B!');

  const delMeal = await clientA.from('meal_logs').delete().eq('id', logRes.data.id);
  const delDrink = await clientA.from('drink_logs').delete().eq('id', drinkRes.data.id);
  assert(!delMeal.error && !delDrink.error, 'Mom A delete failed');

  console.log('9. Verifying brute-force rate limit (5 failed guesses -> locked)...');
  for (let i = 0; i < 5; i += 1) {
    await clientB.rpc('join_family_by_code', {
      p_join_code: `BADCODE${i}`,
      p_display_name: 'Guesser',
      p_role: 'child',
      p_lang: 'en',
    });
  }
  const lockedRes = await clientB.rpc('join_family_by_code', {
    p_join_code: codeA,
    p_display_name: 'Guesser',
    p_role: 'child',
    p_lang: 'en',
  });
  assert(
    lockedRes.error?.message.includes('Too many attempts'),
    `Expected rate limit error, got: ${lockedRes.error?.message}`,
  );

  console.log('ALL RLS, 1014-DISH FK, DRINK, EDIT/DELETE, REALTIME & RATE-LIMIT CHECKS PASSED!');
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
