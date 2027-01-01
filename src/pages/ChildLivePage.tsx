import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Droplets, Radio } from 'lucide-react';
import { useLanguage } from '../lib/useLanguage';
import { useAuthFamily } from '../lib/useAuthFamily';
import { useMealLogs } from '../lib/useMealLogs';
import { useDrinkLogs } from '../lib/useDrinkLogs';
import { computeDailyNutrients } from '../lib/nutrients';
import { AppShell } from '../components/AppShell';
import { MealFeed } from '../components/MealFeed';
import {
  CalorieRingCard,
  MacroWaveformCards,
  WeekCalendarStrip,
} from '../components/TrackerVisuals';
import { Button } from '../components/ui/Button';

export function ChildLivePage() {
  const { t } = useLanguage();
  const { session } = useAuthFamily();
  const [selectedDate, setSelectedDate] = useState<Date>(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  });

  const { meals, loading, error: mealError } = useMealLogs(session, selectedDate);
  const { drinks, hydrationMl, chaiCount, error: drinkError } = useDrinkLogs(
    session,
    selectedDate,
  );

  if (!session) return null;

  const nutrients = computeDailyNutrients(meals, drinks);

  const combinedError = mealError ?? drinkError;

  return (
    <AppShell>
      <div className="space-y-5 pb-10">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 rounded-full bg-kh-primary-soft px-3 py-1 text-sm font-semibold text-kh-primary">
              <Radio className="h-4 w-4" aria-hidden="true" />
              <span>{t.liveIndicator}</span>
            </div>
            <h1 className="pt-1 font-display text-3xl font-black text-kh-ink">
              {t.childViewHeading(session.familyName)}
            </h1>
            <p className="text-base text-kh-muted">{t.childViewSubheading}</p>
          </div>

          {session.role === 'parent' && (
            <Link to="/parent">
              <Button variant="secondary" className="rounded-full">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>{t.backToLogging}</span>
              </Button>
            </Link>
          )}
        </div>

        <WeekCalendarStrip
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
        />

        <CalorieRingCard
          totalKcal={nutrients.kcal}
          proteinG={nutrients.proteinG}
          fatsG={nutrients.fatsG}
          carbsG={nutrients.carbsG}
        />

        <MacroWaveformCards nutrients={nutrients} />

        {/* Gentle Hydration Pill */}
        <div className="animate-spring-up flex items-center justify-between gap-3 rounded-3xl bg-kh-bento-blue/65 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-kh-elevated text-kh-bottle-cap">
              <Droplets className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-display text-lg font-extrabold text-kh-ink">
                {t.quickBentoHydration}
              </p>
              <p className="text-sm text-kh-ink/75">{t.hydrationGoalNote}</p>
            </div>
          </div>
          <div className="text-right">
            <span className="font-display text-xl font-black text-kh-ink">
              {t.hydrationTodayValue(hydrationMl)}
            </span>
            {chaiCount > 0 && (
              <p className="text-xs font-semibold text-kh-ink/75">
                {t.chaiCupsToday(chaiCount)}
              </p>
            )}
          </div>
        </div>

        {combinedError && (
          <p
            role="alert"
            className="rounded-2xl border border-kh-error/30 bg-kh-warm-soft px-4 py-3 text-base text-kh-error"
          >
            {combinedError}
          </p>
        )}

        {loading ? (
          <div className="rounded-3xl border border-kh-border bg-kh-elevated p-6 text-base text-kh-muted">
            {t.joining}
          </div>
        ) : (
          <MealFeed
            meals={meals}
            drinks={drinks}
            emptyMessage={t.noMealsTodayChild}
          />
        )}
      </div>
    </AppShell>
  );
}
