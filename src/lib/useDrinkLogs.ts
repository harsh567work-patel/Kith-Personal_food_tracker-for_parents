import { useCallback, useEffect, useMemo, useState } from 'react';
import type { DrinkLog, DrinkType, FamilySession, SugarLevel } from './database.types';
import { estimateDrinkNutrition } from './nutrients';
import { isSupabaseConfigured, supabase } from './supabase';

const LOCAL_DRINKS_PREFIX = 'kith_local_drinks_';
const CHANNEL_NAME = 'kith_health_drink_updates';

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

function readLocalDrinks(familyId: string): DrinkLog[] {
  try {
    const raw = localStorage.getItem(`${LOCAL_DRINKS_PREFIX}${familyId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as DrinkLog[];
    return parsed
      .map((d) => ({ ...d, sugarLevel: d.sugarLevel ?? 'regular' }))
      .sort((a, b) => new Date(b.loggedAt).getTime() - new Date(a.loggedAt).getTime());
  } catch {
    return [];
  }
}

function writeLocalDrinks(familyId: string, drinks: DrinkLog[]): void {
  localStorage.setItem(`${LOCAL_DRINKS_PREFIX}${familyId}`, JSON.stringify(drinks));
}

export function useDrinkLogs(session: FamilySession | null, selectedDate?: Date) {
  const [allDrinks, setAllDrinks] = useState<DrinkLog[]>([]);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const familyId = session?.familyId ?? null;
  const isSupabaseMode = Boolean(
    session?.mode === 'supabase' && isSupabaseConfigured && supabase,
  );

  const refresh = useCallback(async () => {
    if (!familyId) {
      setAllDrinks([]);
      return;
    }

    if (!isSupabaseMode || !supabase) {
      setAllDrinks(readLocalDrinks(familyId));
      return;
    }

    try {
      const { data, error: fetchErr } = await supabase
        .from('drink_logs')
        .select('*')
        .eq('family_id', familyId)
        .gte('logged_at', weekStartIso())
        .order('logged_at', { ascending: false });

      if (fetchErr) throw new Error(fetchErr.message);

      setAllDrinks(
        (data ?? []).map((row) => ({
          id: row.id,
          familyId: row.family_id,
          eaterId: row.eater_id,
          eaterName: row.eater_name,
          drinkType: row.drink_type,
          amountMl: row.amount_ml,
          sugarLevel: row.sugar_level ?? 'regular',
          estKcal: row.est_kcal,
          loggedAt: row.logged_at,
        })),
      );
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load drinks');
    }
  }, [familyId, isSupabaseMode]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!familyId) return;

    if (isSupabaseMode && supabase) {
      const channel = supabase
        .channel(`drink_logs:${familyId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'drink_logs',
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
        setAllDrinks(readLocalDrinks(familyId));
      }
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === `${LOCAL_DRINKS_PREFIX}${familyId}`) {
        setAllDrinks(readLocalDrinks(familyId));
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

  const drinks = useMemo(
    () => allDrinks.filter((d) => isSameDay(d.loggedAt, activeDate)),
    [allDrinks, activeDate],
  );

  // Separate pure hydration (water + chaas) from tea/milk/juice
  const hydrationMl = useMemo(
    () =>
      drinks
        .filter((d) => d.drinkType === 'water' || d.drinkType === 'chaas')
        .reduce((sum, d) => sum + d.amountMl, 0),
    [drinks],
  );

  const chaiCount = useMemo(
    () => drinks.filter((d) => d.drinkType === 'chai').length,
    [drinks],
  );

  const totalMl = useMemo(
    () => drinks.reduce((sum, d) => sum + d.amountMl, 0),
    [drinks],
  );

  const logDrink = useCallback(
    async ({
      drinkType,
      amountMl,
      sugarLevel = 'regular',
    }: {
      drinkType: DrinkType;
      amountMl: number;
      sugarLevel?: SugarLevel;
    }): Promise<boolean> => {
      if (!session) return false;
      setSaving(true);
      setError(null);

      const est = estimateDrinkNutrition(drinkType, amountMl, sugarLevel);

      try {
        if (isSupabaseMode && supabase) {
          const { error: insErr } = await supabase.from('drink_logs').insert({
            family_id: session.familyId,
            eater_id: session.userId,
            eater_name: session.displayName,
            drink_type: drinkType,
            amount_ml: amountMl,
            sugar_level: sugarLevel,
            est_kcal: est.kcal,
          });
          if (insErr) throw new Error(insErr.message);
          await refresh();
          return true;
        }

        const newDrink: DrinkLog = {
          id: crypto.randomUUID(),
          familyId: session.familyId,
          eaterId: session.userId,
          eaterName: session.displayName,
          drinkType,
          amountMl,
          sugarLevel,
          estKcal: est.kcal,
          loggedAt: new Date().toISOString(),
        };

        const updated = [newDrink, ...readLocalDrinks(session.familyId)];
        writeLocalDrinks(session.familyId, updated);
        setAllDrinks(updated);

        if (typeof BroadcastChannel !== 'undefined') {
          const bc = new BroadcastChannel(CHANNEL_NAME);
          bc.postMessage({ familyId: session.familyId });
          bc.close();
        }
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to save drink');
        return false;
      } finally {
        setSaving(false);
      }
    },
    [session, isSupabaseMode, refresh],
  );

  const deleteDrink = useCallback(
    async (drinkId: string): Promise<void> => {
      if (!session) return;
      setError(null);

      if (isSupabaseMode && supabase) {
        const { error: delErr } = await supabase
          .from('drink_logs')
          .delete()
          .eq('id', drinkId);
        if (delErr) {
          setError(delErr.message);
          return;
        }
        await refresh();
        return;
      }

      const updated = readLocalDrinks(session.familyId).filter((d) => d.id !== drinkId);
      writeLocalDrinks(session.familyId, updated);
      setAllDrinks(updated);

      if (typeof BroadcastChannel !== 'undefined') {
        const bc = new BroadcastChannel(CHANNEL_NAME);
        bc.postMessage({ familyId: session.familyId });
        bc.close();
      }
    },
    [session, isSupabaseMode, refresh],
  );

  return {
    drinks,
    hydrationMl,
    chaiCount,
    totalMl,
    saving,
    error,
    logDrink,
    deleteDrink,
    refresh,
  };
}
