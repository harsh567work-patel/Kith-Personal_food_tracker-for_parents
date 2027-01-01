import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Coffee,
  Droplets,
  GlassWater,
  Minus,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import { useLanguage } from '../lib/useLanguage';
import { useAnimatedNumber } from '../lib/useAnimatedNumber';
import { estimateDrinkNutrition } from '../lib/nutrients';
import type { DrinkType, SugarLevel } from '../lib/database.types';
import { cn } from '../lib/utils';

interface DrinkTrackerProps {
  hydrationMl: number;
  chaiCount: number;
  saving: boolean;
  onSaveDrink: (params: {
    drinkType: DrinkType;
    amountMl: number;
    sugarLevel: SugarLevel;
  }) => Promise<boolean>;
  onBack?: () => void;
}

const BOTTLE_RULER_MARKS = [2000, 1500, 1000, 500, 250];
const BOTTLE_PRESETS = [100, 200, 250, 500];
const CUP_RULER_MARKS = [250, 200, 150, 100];
const CUP_PRESETS = [100, 150, 200, 250];
const GLASS_RULER_MARKS = [350, 250, 200, 150];
const GLASS_PRESETS = [150, 200, 250, 350];
const DAILY_TARGET_ML = 2000;

export function DrinkTracker({
  hydrationMl,
  chaiCount,
  saving,
  onSaveDrink,
  onBack,
}: DrinkTrackerProps) {
  const { t } = useLanguage();
  const [drinkType, setDrinkType] = useState<DrinkType>('water');
  const [amountMl, setAmountMl] = useState<number>(250);
  const [sugarLevel, setSugarLevel] = useState<SugarLevel>('regular');
  const [savedNotice, setSavedNotice] = useState(false);

  const isBottle = drinkType === 'water' || drinkType === 'chaas';
  const isChai = drinkType === 'chai';
  const hasSugarChoice = drinkType === 'chai' || drinkType === 'milk' || drinkType === 'juice';

  const rulerMarks = isBottle
    ? BOTTLE_RULER_MARKS
    : isChai
      ? CUP_RULER_MARKS
      : GLASS_RULER_MARKS;
  const presets = isBottle
    ? BOTTLE_PRESETS
    : isChai
      ? CUP_PRESETS
      : GLASS_PRESETS;

  const animatedHydration = Math.round(useAnimatedNumber(hydrationMl));

  // Container fill calculation
  const bottlePreviewTotal = Math.min(DAILY_TARGET_ML, hydrationMl + amountMl);
  const fillPercent = isBottle
    ? Math.max(8, Math.min(92, (bottlePreviewTotal / DAILY_TARGET_ML) * 100))
    : isChai
      ? Math.max(18, Math.min(86, (amountMl / 250) * 86))
      : Math.max(18, Math.min(88, (amountMl / 350) * 88));

  const drinkOptions: { key: DrinkType; label: string; icon: typeof Droplets }[] = [
    { key: 'water', label: t.drinkTypeWater, icon: Droplets },
    { key: 'chai', label: t.drinkTypeChai, icon: Coffee },
    { key: 'milk', label: t.drinkTypeMilk, icon: GlassWater },
    { key: 'chaas', label: t.drinkTypeChaas, icon: Sparkles },
    { key: 'juice', label: t.drinkTypeJuice, icon: GlassWater },
  ];

  const sugarOptions: { key: SugarLevel; label: string }[] = [
    { key: 'none', label: t.sugarNone },
    { key: 'light', label: t.sugarLight },
    { key: 'regular', label: t.sugarRegular },
  ];

  const activeDrinkLabel =
    drinkOptions.find((d) => d.key === drinkType)?.label ?? t.drinkTypeWater;

  const est = estimateDrinkNutrition(
    drinkType,
    amountMl,
    hasSugarChoice ? sugarLevel : 'none',
  );

  const handleSelectType = (next: DrinkType) => {
    setDrinkType(next);
    if (next === 'chai') {
      setAmountMl(150);
    } else if (next === 'milk' || next === 'juice') {
      setAmountMl(200);
    } else {
      setAmountMl(250);
    }
  };

  const handleConfirm = async () => {
    if (saving || amountMl <= 0) return;
    const ok = await onSaveDrink({
      drinkType,
      amountMl,
      sugarLevel: hasSugarChoice ? sugarLevel : 'none',
    });
    if (ok) {
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2600);
    }
  };

  const liquidColor =
    drinkType === 'chai'
      ? '#C67D3B'
      : drinkType === 'milk'
        ? '#EDE3D5'
        : drinkType === 'juice'
          ? '#FB923C'
          : drinkType === 'chaas'
            ? '#F3EED9'
            : 'var(--kh-bottle-liquid)';

  return (
    <div className="animate-spring-up space-y-4 rounded-3xl border border-kh-border/70 bg-kh-elevated p-4 shadow-xs sm:p-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label={t.backToLogging}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-kh-surface text-kh-ink transition-transform active:scale-95"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
          )}
          <div>
            <h2 className="font-display text-2xl font-extrabold text-kh-ink">
              {t.drinkTrackerTitle}
            </h2>
            <p className="text-sm text-kh-muted">{t.drinkTrackerSub}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {chaiCount > 0 && (
            <span className="rounded-full bg-kh-warm-soft px-3 py-1.5 text-sm font-bold text-kh-ink">
              {t.chaiCupsToday(chaiCount)}
            </span>
          )}
          <span className="rounded-full bg-kh-bento-blue/50 px-3.5 py-1.5 text-sm font-bold text-kh-ink">
            {t.hydrationTodayValue(animatedHydration)}
          </span>
        </div>
      </div>

      {savedNotice && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl bg-kh-primary-soft px-4 py-3 text-base font-medium text-kh-primary"
        >
          <Check className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{t.drinkSavedBanner}</span>
        </div>
      )}

      {/* Main Stage: Adaptive Container (Bottle vs Chai Cup vs Glass) + Right Amber Card */}
      <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
        <div className="flex items-center justify-center gap-4 sm:col-span-6">
          {/* Ruler marks */}
          <div className="flex h-56 flex-col justify-between py-3">
            {rulerMarks.map((mark) => {
              const reached = isBottle
                ? bottlePreviewTotal >= mark
                : amountMl >= mark;
              return (
                <button
                  key={mark}
                  type="button"
                  onClick={() => setAmountMl(Math.min(1000, mark))}
                  className={cn(
                    'min-h-8 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold transition-all duration-300',
                    reached
                      ? 'scale-105 bg-kh-bento-amber text-kh-ink shadow-xs'
                      : 'bg-kh-warm-soft text-kh-muted hover:bg-kh-bento-amber/60',
                  )}
                >
                  {mark} {t.drinkAmountUnit}
                </button>
              );
            })}
          </div>

          {/* 1. WATER / CHAAS BOTTLE */}
          {isBottle && (
            <div className="animate-spring-up relative h-64 w-36 shrink-0 select-none">
              <div className="mx-auto h-6 w-12 rounded-t-xl bg-kh-bottle-cap shadow-xs" />
              <div className="mx-auto h-1.5 w-14 rounded-full bg-kh-bottle-cap/80" />
              <div className="relative mx-auto -mt-0.5 h-56 w-32 overflow-hidden rounded-t-[2.2rem] rounded-b-[1.6rem] border-2 border-kh-bottle-liquid bg-kh-bento-blue/25 shadow-inner">
                <div
                  style={{ height: `${fillPercent}%` }}
                  className="absolute inset-x-0 bottom-0 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                >
                  <div className="relative h-5 w-full overflow-hidden">
                    <svg
                      viewBox="0 0 240 20"
                      preserveAspectRatio="none"
                      className="animate-wave-fast absolute top-0 left-0 h-5 w-[200%]"
                    >
                      <path
                        d="M0 10 Q 30 0, 60 10 T 120 10 T 180 10 T 240 10 L 240 20 L 0 20 Z"
                        fill={liquidColor}
                      />
                    </svg>
                    <svg
                      viewBox="0 0 240 20"
                      preserveAspectRatio="none"
                      className="animate-wave-slow absolute top-0 left-0 h-5 w-[200%] opacity-60"
                    >
                      <path
                        d="M0 12 Q 30 20, 60 12 T 120 12 T 180 12 T 240 12 L 240 20 L 0 20 Z"
                        fill={liquidColor}
                      />
                    </svg>
                  </div>
                  <div
                    style={{ backgroundColor: liquidColor }}
                    className="h-full w-full"
                  />
                </div>
                <div className="pointer-events-none absolute inset-0 flex flex-col justify-between py-5 px-6">
                  {BOTTLE_RULER_MARKS.map((m) => (
                    <div
                      key={m}
                      className="w-full border-t border-dashed border-kh-ink/20"
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 2. CHAI CERAMIC CUP / KULHAD WITH RISING STEAM */}
          {isChai && (
            <div className="animate-spring-up relative flex h-64 w-44 shrink-0 flex-col items-center justify-center select-none">
              <div className="mb-1.5 flex items-end gap-4" aria-hidden="true">
                <span className="animate-steam h-7 w-1.5 rounded-full bg-kh-muted/35" />
                <span
                  style={{ animationDelay: '0.8s' }}
                  className="animate-steam h-9 w-1.5 rounded-full bg-kh-muted/45"
                />
                <span
                  style={{ animationDelay: '1.5s' }}
                  className="animate-steam h-6 w-1.5 rounded-full bg-kh-muted/35"
                />
              </div>

              <div className="relative flex items-center">
                <div className="relative h-36 w-34 overflow-hidden rounded-t-2xl rounded-b-[2.4rem] border-4 border-kh-ink/15 bg-kh-warm-soft/70 shadow-md">
                  <div
                    style={{ height: `${fillPercent}%` }}
                    className="absolute inset-x-0 bottom-0 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  >
                    <div className="relative h-4 w-full overflow-hidden">
                      <svg
                        viewBox="0 0 240 20"
                        preserveAspectRatio="none"
                        className="animate-wave-fast absolute top-0 left-0 h-4 w-[200%]"
                      >
                        <path
                          d="M0 10 Q 30 2, 60 10 T 120 10 T 180 10 T 240 10 L 240 20 L 0 20 Z"
                          fill={liquidColor}
                        />
                      </svg>
                    </div>
                    <div
                      style={{ backgroundColor: liquidColor }}
                      className="h-full w-full"
                    />
                  </div>
                </div>
                <div className="-ml-1 h-16 w-7 rounded-r-full border-4 border-l-0 border-kh-ink/15 bg-transparent" />
              </div>

              <div className="mt-1 h-3 w-38 rounded-full bg-kh-surface shadow-sm" />
              <p className="mt-2.5 text-center text-xs font-semibold text-kh-muted">
                {t.drinkSeparateHydrationNote}
              </p>
            </div>
          )}

          {/* 3. MILK / JUICE GLASS */}
          {!isBottle && !isChai && (
            <div className="animate-spring-up relative flex h-64 w-44 shrink-0 flex-col items-center justify-center select-none">
              <div className="relative h-48 w-28 overflow-hidden rounded-t-xl rounded-b-3xl border-4 border-kh-ink/15 bg-kh-surface/40 shadow-inner">
                <div
                  style={{ height: `${fillPercent}%` }}
                  className="absolute inset-x-0 bottom-0 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                >
                  <div className="relative h-4 w-full overflow-hidden">
                    <svg
                      viewBox="0 0 240 20"
                      preserveAspectRatio="none"
                      className="animate-wave-fast absolute top-0 left-0 h-4 w-[200%]"
                    >
                      <path
                        d="M0 10 Q 30 2, 60 10 T 120 10 T 180 10 T 240 10 L 240 20 L 0 20 Z"
                        fill={liquidColor}
                      />
                    </svg>
                  </div>
                  <div
                    style={{ backgroundColor: liquidColor }}
                    className="h-full w-full"
                  />
                </div>
              </div>
              <p className="mt-2.5 text-center text-xs font-semibold text-kh-muted">
                {t.drinkSeparateHydrationNote}
              </p>
            </div>
          )}
        </div>

        {/* Right Floating Amber Drink Card */}
        <div className="space-y-2.5 rounded-3xl bg-kh-bento-amber/85 p-3.5 shadow-sm sm:col-span-6">
          <div className="flex flex-wrap gap-1.5">
            {drinkOptions.map((item) => {
              const Icon = item.icon;
              const selected = drinkType === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleSelectType(item.key)}
                  className={cn(
                    'inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold transition-all',
                    selected
                      ? 'bg-kh-dark text-white shadow-xs'
                      : 'bg-kh-elevated/85 text-kh-ink hover:bg-kh-elevated',
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl bg-kh-elevated px-3 py-2.5 text-center shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                aria-label="-50 ml"
                onClick={() => setAmountMl((prev) => Math.max(50, prev - 50))}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-kh-surface text-kh-ink transition-transform active:scale-90"
              >
                <Minus className="h-5 w-5" />
              </button>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-kh-muted">
                  {activeDrinkLabel}
                </p>
                <p className="font-display text-2xl leading-tight font-extrabold text-kh-ink">
                  {amountMl}{' '}
                  <span className="text-sm font-semibold text-kh-muted">
                    {t.drinkAmountUnit}
                  </span>
                </p>
              </div>
              <button
                type="button"
                aria-label="+50 ml"
                onClick={() => setAmountMl((prev) => Math.min(1000, prev + 50))}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-kh-surface text-kh-ink transition-transform active:scale-90"
              >
                <Plus className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Preset pills */}
          <div className="grid grid-cols-4 gap-1.5">
            {presets.map((ml) => (
              <button
                key={ml}
                type="button"
                onClick={() => setAmountMl(ml)}
                className={cn(
                  'min-h-9 rounded-xl text-sm font-bold transition-all',
                  amountMl === ml
                    ? 'bg-kh-coral text-white shadow-xs'
                    : 'bg-kh-elevated/80 text-kh-ink hover:bg-kh-elevated',
                )}
              >
                {ml}
              </button>
            ))}
          </div>

          {/* Sugar Level Toggle for Chai / Milk / Juice */}
          {hasSugarChoice && (
            <div className="space-y-1.5 rounded-2xl bg-kh-elevated/75 p-2.5">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <p className="text-xs font-bold text-kh-ink">{t.drinkSugarLabel}</p>
                <p className="text-[11px] font-semibold text-kh-muted">
                  {t.drinkEstimatePreview(est.kcal, est.sugarG)}
                </p>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {sugarOptions.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setSugarLevel(opt.key)}
                    className={cn(
                      'min-h-9 whitespace-nowrap rounded-xl px-2 py-1 text-xs font-bold transition-all',
                      sugarLevel === opt.key
                        ? 'bg-kh-dark text-white shadow-xs'
                        : 'bg-kh-elevated text-kh-muted hover:text-kh-ink',
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Confirm / Reset */}
          <div className="flex items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={() => handleSelectType(drinkType)}
              aria-label={t.clearSearch}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-kh-elevated/85 text-kh-ink transition-transform active:scale-90"
            >
              <X className="h-5 w-5" />
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleConfirm()}
              className="flex min-h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-kh-dark px-5 py-2.5 text-base font-bold text-white shadow-md transition-transform hover:scale-[1.02] active:scale-95 disabled:opacity-60"
            >
              <Check className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{saving ? t.savingMeal : t.drinkSaveButton}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Water Hydration Progress Pill (counts water + chaas only) */}
      <div className="flex items-center justify-between gap-4 rounded-2xl bg-kh-surface/75 px-4 py-3.5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-kh-bento-blue/70 text-kh-bottle-cap">
            <Droplets className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-base font-bold text-kh-ink">
              {t.drinkDailyGoalLabel}
            </p>
            <p className="text-sm text-kh-muted">{t.drinkDailyTargetValue}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-kh-ink">
            {Math.min(100, Math.round((hydrationMl / DAILY_TARGET_ML) * 100))}%
          </span>
          <svg viewBox="0 0 36 36" className="h-10 w-10 -rotate-90">
            <circle
              cx="18"
              cy="18"
              r="14"
              fill="none"
              stroke="var(--kh-border)"
              strokeWidth="4"
            />
            <circle
              cx="18"
              cy="18"
              r="14"
              fill="none"
              stroke="var(--kh-bottle-cap)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={`${Math.min(1, hydrationMl / DAILY_TARGET_ML) * 88} 88`}
              className="transition-all duration-700"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
