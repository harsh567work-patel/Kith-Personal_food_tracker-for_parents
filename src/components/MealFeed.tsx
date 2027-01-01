import { Clock, Coffee, Droplets, Trash2, Utensils } from 'lucide-react';
import { useLanguage } from '../lib/useLanguage';
import { estimateDrinkNutrition } from '../lib/nutrients';
import type { DrinkLog, DrinkType, MealLog, MealSlot, SugarLevel } from '../lib/database.types';
import { Card } from './ui/Card';

interface MealFeedProps {
  meals: MealLog[];
  drinks?: DrinkLog[];
  currentUserId?: string;
  emptyMessage: string;
  onDeleteMeal?: (mealId: string) => Promise<void>;
  onDeleteDrink?: (drinkId: string) => Promise<void>;
}

export function MealFeed({
  meals,
  drinks = [],
  currentUserId,
  emptyMessage,
  onDeleteMeal,
  onDeleteDrink,
}: MealFeedProps) {
  const { lang, t } = useLanguage();

  const slotLabel = (slot: MealSlot): string => {
    switch (slot) {
      case 'breakfast':
        return t.slotBreakfast;
      case 'lunch':
        return t.slotLunch;
      case 'snack':
        return t.slotSnack;
      case 'dinner':
        return t.slotDinner;
    }
  };

  const drinkLabel = (type: DrinkType): string => {
    switch (type) {
      case 'water':
        return t.drinkTypeWater;
      case 'chai':
        return t.drinkTypeChai;
      case 'milk':
        return t.drinkTypeMilk;
      case 'chaas':
        return t.drinkTypeChaas;
      case 'juice':
        return t.drinkTypeJuice;
    }
  };

  const formatTime = (iso: string) => {
    return new Date(iso).toLocaleTimeString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  if (meals.length === 0 && drinks.length === 0) {
    return (
      <Card className="rounded-3xl bg-kh-surface/60 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-kh-elevated text-kh-primary">
          <Utensils className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="mt-3 text-base text-kh-muted">{emptyMessage}</p>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {/* Meal Cards (Image 1 style with colored macro dot rows) */}
      {meals.map((meal, index) => {
        const dishTitle =
          lang === 'hi' && meal.dishNameHiSnapshot
            ? meal.dishNameHiSnapshot
            : meal.dishNameSnapshot;

        return (
          <Card
            key={meal.id}
            style={{ animationDelay: `${index * 45}ms` }}
            className="animate-spring-up space-y-3 rounded-3xl border-kh-border/70 p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-kh-warm-soft text-kh-coral">
                  <Utensils className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-kh-primary">
                    {t.supportiveLine(meal.eaterName, slotLabel(meal.mealSlot))}
                  </p>
                  <h3 className="font-display text-lg font-extrabold text-kh-ink">
                    {dishTitle}
                  </h3>
                  <p className="inline-flex items-center gap-1.5 text-sm text-kh-muted">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{formatTime(meal.loggedAt)}</span>
                    <span>
                      • {meal.quantity}× {meal.servingUnit}
                    </span>
                    <span>• ~{meal.estKcal} {t.kcalUnit}</span>
                  </p>
                </div>
              </div>

              {onDeleteMeal && currentUserId === meal.eaterId && (
                <button
                  type="button"
                  onClick={() => void onDeleteMeal(meal.id)}
                  aria-label={t.removeMeal}
                  className="inline-flex min-h-tap min-w-tap items-center justify-center rounded-full bg-kh-surface text-kh-muted transition-colors hover:text-kh-error"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Colored macro dot rows from Dribbble 27902281 */}
            <div className="space-y-1.5 border-t border-kh-border/60 pt-2.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-kh-muted">
                  <span className="h-2.5 w-2.5 rounded-full bg-kh-protein" />
                  {t.macroProtein}
                </span>
                <span className="font-bold text-kh-ink">
                  ~{meal.estProteinG} {t.macroUnitGm}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-kh-muted">
                  <span className="h-2.5 w-2.5 rounded-full bg-kh-fats" />
                  {t.macroFats}
                </span>
                <span className="font-bold text-kh-ink">
                  ~{meal.estFatG} {t.macroUnitGm}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-kh-muted">
                  <span className="h-2.5 w-2.5 rounded-full bg-kh-carbs" />
                  {t.macroCarbs}
                </span>
                <span className="font-bold text-kh-ink">
                  ~{meal.estCarbsG} {t.macroUnitGm}
                </span>
              </div>
            </div>
          </Card>
        );
      })}

      {/* Drink / Hydration Cards */}
      {drinks.map((drink) => {
        const sugarText = (level: SugarLevel) => {
          if (level === 'none') return t.sugarNone;
          if (level === 'light') return t.sugarLight;
          return t.sugarRegular;
        };
        const isTeaOrSweet =
          drink.drinkType === 'chai' ||
          drink.drinkType === 'milk' ||
          drink.drinkType === 'juice';
        const est = estimateDrinkNutrition(
          drink.drinkType,
          drink.amountMl,
          drink.sugarLevel ?? 'regular',
        );

        return (
          <Card
            key={drink.id}
            className="animate-spring-up flex items-center justify-between gap-3 rounded-3xl border-kh-border/70 p-4"
          >
            <div className="flex items-center gap-3.5">
              <div
                className={
                  drink.drinkType === 'chai'
                    ? 'flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-kh-warm-soft text-kh-warm'
                    : 'flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-kh-bento-blue/60 text-kh-bottle-cap'
                }
              >
                {drink.drinkType === 'chai' ? (
                  <Coffee className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Droplets className="h-5 w-5" aria-hidden="true" />
                )}
              </div>
              <div>
                <p className="text-base font-bold text-kh-ink">
                  {t.drinkLoggedLine(
                    drink.eaterName,
                    drinkLabel(drink.drinkType),
                    drink.amountMl,
                  )}
                </p>
                <p className="flex flex-wrap items-center gap-x-1.5 text-sm text-kh-muted">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {formatTime(drink.loggedAt)}
                  </span>
                  {isTeaOrSweet && (
                    <span>
                      • {sugarText(drink.sugarLevel ?? 'regular')} • ~{est.sugarG}g{' '}
                      {t.macroSugar.toLowerCase()}
                    </span>
                  )}
                  {drink.estKcal > 0 && (
                    <span>
                      • ~{drink.estKcal} {t.kcalUnit} ({t.estimateBadge.toLowerCase()})
                    </span>
                  )}
                </p>
              </div>
            </div>

            {onDeleteDrink && currentUserId === drink.eaterId && (
              <button
                type="button"
                onClick={() => void onDeleteDrink(drink.id)}
                aria-label={t.removeMeal}
                className="inline-flex min-h-tap min-w-tap items-center justify-center rounded-full bg-kh-surface text-kh-muted transition-colors hover:text-kh-error"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </Card>
        );
      })}

      <p className="text-sm text-kh-muted">{t.sourceAttribution}</p>
    </div>
  );
}
