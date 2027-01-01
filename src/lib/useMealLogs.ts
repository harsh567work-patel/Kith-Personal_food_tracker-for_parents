import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Dish, FamilySession, MealLog, MealSlot } from './database.types';
import { isSupabaseConfigured, supabase } from './supabase';

const LOCAL_MEALS_PREFIX = 'kith_local_meals_';
const CHANNEL_NAME = 'kith_health_meal_updates';

function weekStartIso(): string {
  const d = new Date();
  d.setDate(d.getDate() - 7);
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

function isSameDay(iso: string, target: Date): boolean {
  const d = new Date(iso);
  return (
    d.getFullYear() === target.getFullYear() &&
    d.getMonth() === target.getMonth() &&
    d.getDate() === target.getDate()
  );
}

function readLocalMeals(familyId: string): MealLog[] {
  try {
    const raw = localStorage.getItem(`${LOCAL_MEALS_PREFIX}${familyId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as MealLog[];
    return parsed.sort(
      (a, b) => new Date(b.loggedAt).getTime() - new Date(a.loggedAt).getTime(),
    );
  } catch {
    return [];
  }
}

function writeLocalMeals(familyId: string, meals: MealLog[]): void {
  localStorage.setItem(`${LOCAL_MEALS_PREFIX}${familyId}`, JSON.stringify(meals));
}

export function useMealLogs(session: FamilySession | null, selectedDate?: Date) {
  const [allMeals, setAllMeals] = useState<MealLog[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const familyId = session?.familyId ?? null;
  const isSupabaseMode = Boolean(
    session?.mode === 'supabase' && isSupabaseConfigured && supabase,
  );

  const refresh = useCallback(async () => {
    if (!familyId) {
      setAllMeals([]);
      setLoading(false);
      return;
    }

    if (!isSupabaseMode || !supabase) {
      setAllMeals(readLocalMeals(familyId));
      setLoading(false);
      return;
    }

    try {
      const { data, error: fetchErr } = await supabase
        .from('meal_logs')
        .select('*')
        .eq('family_id', familyId)
        .gte('logged_at', weekStartIso())
        .order('logged_at', { ascending: false });

      if (fetchErr) throw new Error(fetchErr.message);

      setAllMeals(
        (data ?? []).map((row) => ({
          id: row.id,
          familyId: row.family_id,
          eaterId: row.eater_id,
          eaterName: row.eater_name,
          dishId: row.dish_id,
          dishNameSnapshot: row.dish_name_snapshot,
          dishNameHiSnapshot: row.dish_name_hi_snapshot,
          mealSlot: row.meal_slot,
          servingUnit: row.serving_unit,
          quantity: Number(row.quantity),
          estKcal: row.est_kcal,
          estProteinG: Number(row.est_protein_g),
          estCarbsG: Number(row.est_carbs_g),
          estFatG: Number(row.est_fat_g),
          loggedAt: row.logged_at,
        })),
      );
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load meals');
    } finally {
      setLoading(false);
    }
  }, [familyId, isSupabaseMode]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!familyId) return;

    if (isSupabaseMode && supabase) {
      const channel = supabase
        .channel(`meal_logs:${familyId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'meal_logs',
            filter: `family_id=eq.${familyId}`,
          },
          () => {
            void refresh();
          },
        )
        .subscribe();

      return () => {
        void supabase?.removeChannel(channel);
      };
    }

    const bc =
      typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(CHANNEL_NAME) : null;
    const onMessage = (event: MessageEvent<{ familyId?: string }>) => {
      if (event.data?.familyId === familyId) {
        setAllMeals(readLocalMeals(familyId));
      }
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === `${LOCAL_MEALS_PREFIX}${familyId}`) {
        setAllMeals(readLocalMeals(familyId));
      }
    };

    bc?.addEventListener('message', onMessage);
    window.addEventListener('storage', onStorage);

    return () => {
      bc?.removeEventListener('message', onMessage);
      bc?.close();
      window.removeEventListener('storage', onStorage);
    };
  }, [familyId, isSupabaseMode, refresh]);

  const activeDate = useMemo(() => selectedDate ?? new Date(), [selectedDate]);

  const meals = useMemo(
    () => allMeals.filter((m) => isSameDay(m.loggedAt, activeDate)),
    [allMeals, activeDate],
  );

  const logMeal = useCallback(
    async ({
      dish,
      quantity,
      mealSlot,
    }: {
      dish: Dish;
      quantity: number;
      mealSlot: MealSlot;
    }): Promise<boolean> => {
      if (!session) return false;
      setSaving(true);
      setError(null);

      const estKcal = Math.round(dish.servingKcal * quantity);
      const estProteinG = Math.round(dish.servingProteinG * quantity * 10) / 10;
      const estCarbsG = Math.round(dish.servingCarbsG * quantity * 10) / 10;
      const estFatG = Math.round(dish.servingFatG * quantity * 10) / 10;

      try {
        if (isSupabaseMode && supabase) {
          const { error: insErr } = await supabase.from('meal_logs').insert({
            family_id: session.familyId,
            eater_id: session.userId,
            eater_name: session.displayName,
            dish_id: dish.id,
            dish_name_snapshot: dish.nameEn,
            dish_name_hi_snapshot: dish.nameHi,
            meal_slot: mealSlot,
            serving_unit: dish.servingUnit,
            quantity,
            est_kcal: estKcal,
            est_protein_g: estProteinG,
            est_carbs_g: estCarbsG,
            est_fat_g: estFatG,
          });
          if (insErr) throw new Error(insErr.message);
          await refresh();
          return true;
        }

        const newMeal: MealLog = {
          id: crypto.randomUUID(),
          familyId: session.familyId,
          eaterId: session.userId,
          eaterName: session.displayName,
          dishId: dish.id,
          dishNameSnapshot: dish.nameEn,
          dishNameHiSnapshot: dish.nameHi,
          mealSlot,
          servingUnit: dish.servingUnit,
          quantity,
          estKcal,
          estProteinG,
          estCarbsG,
          estFatG,
          loggedAt: new Date().toISOString(),
        };

        const updated = [newMeal, ...readLocalMeals(session.familyId)];
        writeLocalMeals(session.familyId, updated);
        setAllMeals(updated);

        if (typeof BroadcastChannel !== 'undefined') {
          const bc = new BroadcastChannel(CHANNEL_NAME);
          bc.postMessage({ familyId: session.familyId });
          bc.close();
        }
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to save meal');
        return false;
      } finally {
        setSaving(false);
      }
    },
    [session, isSupabaseMode, refresh],
  );

  const deleteMeal = useCallback(
    async (mealId: string): Promise<void> => {
      if (!session) return;
      setError(null);

      if (isSupabaseMode && supabase) {
        const { error: delErr } = await supabase.from('meal_logs').delete().eq('id', mealId);
        if (delErr) {
          setError(delErr.message);
          return;
        }
        await refresh();
        return;
      }

      const updated = readLocalMeals(session.familyId).filter((m) => m.id !== mealId);
      writeLocalMeals(session.familyId, updated);
      setAllMeals(updated);

      if (typeof BroadcastChannel !== 'undefined') {
        const bc = new BroadcastChannel(CHANNEL_NAME);
        bc.postMessage({ familyId: session.familyId });
        bc.close();
      }
    },
    [session, isSupabaseMode, refresh],
  );

  return {
    meals,
    allMeals,
    loading,
    saving,
    error,
    logMeal,
    deleteMeal,
    refresh,
  };
}
