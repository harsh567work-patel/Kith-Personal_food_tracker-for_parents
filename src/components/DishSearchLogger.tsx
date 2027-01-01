import { useState } from 'react';
import { Check, Search, Utensils, X } from 'lucide-react';
import { useLanguage } from '../lib/useLanguage';
import { useDishSearch } from '../lib/useDishSearch';
import type { Dish, MealSlot } from '../lib/database.types';
import { getDefaultMealSlot, cn } from '../lib/utils';
import { Button } from './ui/Button';
import { Card } from './ui/Card';
import { Input } from './ui/Input';

interface DishSearchLoggerProps {
  saving: boolean;
  onSaveMeal: (params: {
    dish: Dish;
    quantity: number;
    mealSlot: MealSlot;
  }) => Promise<boolean>;
}

const PORTION_OPTIONS = [0.5, 1, 1.5, 2];

export function DishSearchLogger({ saving, onSaveMeal }: DishSearchLoggerProps) {
  const { lang, t } = useLanguage();
  const { query, setQuery, results, quickDishes } = useDishSearch();
  const [selectedDish, setSelectedDish] = useState<Dish | null>(null);
  const [quantity, setQuantity] = useState<number>(1);
  const [mealSlot, setMealSlot] = useState<MealSlot>(() => getDefaultMealSlot());
  const [savedNotice, setSavedNotice] = useState<boolean>(false);

  const dishPrimaryName = (dish: Dish) =>
    lang === 'hi' && dish.nameHi ? dish.nameHi : dish.nameEn;

  const dishSecondaryName = (dish: Dish) => {
    if (lang === 'hi' && dish.nameHi && dish.nameHi !== dish.nameEn) {
      return dish.nameEn;
    }
    if (lang === 'en' && dish.nameHi && dish.nameHi !== dish.nameEn) {
      return dish.nameHi;
    }
    return '';
  };

  // Tap 2: Selecting a dish prepares it inline (no pop-up modal)
  const handleSelectDish = (dish: Dish) => {
    setSelectedDish(dish);
    setQuantity(1);
    setMealSlot(getDefaultMealSlot());
    setSavedNotice(false);
  };

  // Tap 3: Save meal
  const handleSave = async () => {
    if (!selectedDish || saving) return;
    const ok = await onSaveMeal({ dish: selectedDish, quantity, mealSlot });
    if (ok) {
      setSelectedDish(null);
      setQuery('');
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 3200);
    }
  };

  const slotOptions: { key: MealSlot; label: string }[] = [
    { key: 'breakfast', label: t.slotBreakfast },
    { key: 'lunch', label: t.slotLunch },
    { key: 'snack', label: t.slotSnack },
    { key: 'dinner', label: t.slotDinner },
  ];

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-serif text-2xl font-bold text-kh-ink">
          {t.logMealHeading}
        </h2>
        <span className="rounded-full bg-kh-surface px-3 py-1 text-sm font-medium text-kh-muted">
          {t.estimateBadge}
        </span>
      </div>

      {savedNotice && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-kh-primary/30 bg-kh-primary-soft px-4 py-3 text-base font-medium text-kh-primary"
        >
          <Check className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{t.mealSavedBanner}</span>
        </div>
      )}

      {/* Selected dish confirmation panel (Tap 3 = Save) */}
      {selectedDish ? (
        <div className="space-y-4 rounded-xl border-2 border-kh-primary bg-kh-surface/60 p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-kh-primary">
                {t.selectedDishHeading}
              </p>
              <h3 className="mt-1 font-serif text-xl font-bold text-kh-ink">
                {dishPrimaryName(selectedDish)}
              </h3>
              {dishSecondaryName(selectedDish) && (
                <p className="text-base text-kh-muted">
                  {dishSecondaryName(selectedDish)}
                </p>
              )}
              <p className="mt-1 text-base text-kh-muted">
                {t.estimateBadge}:{' '}
                <span className="font-semibold text-kh-ink">
                  ~{Math.round(selectedDish.servingKcal * quantity)} {t.kcalUnit}
                </span>{' '}
                •{' '}
                {Math.round(selectedDish.servingProteinG * quantity * 10) / 10}g{' '}
                {t.proteinShort} •{' '}
                {Math.round(selectedDish.servingCarbsG * quantity * 10) / 10}g{' '}
                {t.carbsShort}
              </p>
            </div>
            <Button
              variant="ghost"
              onClick={() => setSelectedDish(null)}
              className="shrink-0 px-3"
            >
              {t.changeDish}
            </Button>
          </div>

          {/* Optional quick portion adjustment */}
          <div className="space-y-2">
            <p className="text-base font-medium text-kh-ink">
              {t.quantityLabel} ({selectedDish.servingUnit})
            </p>
            <div className="grid grid-cols-4 gap-2">
              {PORTION_OPTIONS.map((qty) => (
                <button
                  key={qty}
                  type="button"
                  onClick={() => setQuantity(qty)}
                  className={cn(
                    'min-h-tap rounded-xl border px-3 py-2 text-base font-semibold transition-colors',
                    quantity === qty
                      ? 'border-kh-primary bg-kh-primary text-kh-primary-ink'
                      : 'border-kh-border bg-kh-elevated text-kh-ink hover:bg-kh-surface',
                  )}
                >
                  {qty}×
                </button>
              ))}
            </div>
          </div>

          {/* Optional meal slot adjustment */}
          <div className="space-y-2">
            <p className="text-base font-medium text-kh-ink">{t.mealSlotLabel}</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {slotOptions.map((slot) => (
                <button
                  key={slot.key}
                  type="button"
                  onClick={() => setMealSlot(slot.key)}
                  className={cn(
                    'min-h-tap rounded-xl border px-3 py-2 text-base font-medium capitalize transition-colors',
                    mealSlot === slot.key
                      ? 'border-kh-primary bg-kh-primary-soft text-kh-primary font-semibold'
                      : 'border-kh-border bg-kh-elevated text-kh-muted hover:text-kh-ink',
                  )}
                >
                  {slot.label}
                </button>
              ))}
            </div>
          </div>

          <Button
            onClick={() => void handleSave()}
            disabled={saving}
            className="w-full py-3.5 text-lg"
          >
            <Check className="h-5 w-5" aria-hidden="true" />
            <span>{saving ? t.savingMeal : t.saveMealButton}</span>
          </Button>
        </div>
      ) : (
        <>
          {/* Tap 1: Search input */}
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-kh-primary"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchPlaceholder}
              className="pl-12 pr-12"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={t.clearSearch}
                className="absolute top-1/2 right-2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-kh-muted hover:bg-kh-surface"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>

          {/* Search results OR quick common dishes */}
          {query.trim().length > 0 ? (
            results.length === 0 ? (
              <p className="rounded-xl bg-kh-surface px-4 py-4 text-base text-kh-muted">
                {t.noDishesFound}
              </p>
            ) : (
              <ul className="divide-y divide-kh-border rounded-xl border border-kh-border bg-kh-elevated">
                {results.map((dish) => (
                  <li key={dish.id}>
                    <button
                      type="button"
                      onClick={() => handleSelectDish(dish)}
                      className="flex min-h-tap w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-kh-surface"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-base font-semibold text-kh-ink">
                          {dishPrimaryName(dish)}
                        </p>
                        <p className="text-sm text-kh-muted">
                          1 {dish.servingUnit} • ~{dish.servingKcal} {t.kcalUnit}{' '}
                          ({t.estimateBadge.toLowerCase()})
                        </p>
                      </div>
                      <span className="shrink-0 rounded-lg bg-kh-primary-soft px-3 py-1.5 text-sm font-semibold text-kh-primary">
                        +
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )
          ) : (
            <div className="space-y-2.5">
              <p className="text-base font-medium text-kh-muted">
                {t.quickDishesLabel}
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {quickDishes.map((dish) => (
                  <button
                    key={dish.id}
                    type="button"
                    onClick={() => handleSelectDish(dish)}
                    className="flex min-h-tap items-center gap-3 rounded-xl border border-kh-border bg-kh-surface/70 px-4 py-3 text-left transition-colors hover:border-kh-primary hover:bg-kh-primary-soft/50"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-kh-elevated text-kh-primary">
                      <Utensils className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-base font-semibold text-kh-ink">
                        {dishPrimaryName(dish)}
                      </p>
                      <p className="text-sm text-kh-muted">
                        1 {dish.servingUnit} • ~{dish.servingKcal} {t.kcalUnit}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      <p className="text-sm text-kh-muted">{t.estimateFootnote}</p>
    </Card>
  );
}
