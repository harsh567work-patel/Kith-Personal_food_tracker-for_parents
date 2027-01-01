import { useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Droplets,
  Flame,
  Home,
  ShieldCheck,
  Users,
  Utensils,
} from 'lucide-react';
import { useLanguage } from '../lib/useLanguage';
import { useAnimatedNumber } from '../lib/useAnimatedNumber';
import type { DailyNutrients } from '../lib/nutrients';
import { cn } from '../lib/utils';

interface WeekCalendarStripProps {
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
}

export function WeekCalendarStrip({
  selectedDate,
  onSelectDate,
}: WeekCalendarStripProps) {
  const { lang } = useLanguage();

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (5 - i));
    d.setHours(0, 0, 0, 0);
    return d;
  });

  const isSameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  return (
    <div className="grid grid-cols-7 gap-1.5 py-1">
      {days.map((day) => {
        const active = isSameDay(day, selectedDate);
        const weekday = day
          .toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-US', {
            weekday: 'short',
          })
          .toUpperCase();
        const dateNum = day.getDate();

        return (
          <button
            key={day.toISOString()}
            type="button"
            onClick={() => onSelectDate(day)}
            className="flex min-h-tap flex-col items-center justify-center gap-1.5 rounded-2xl py-1.5 transition-transform duration-200 active:scale-95"
          >
            <span
              className={cn(
                'text-xs font-semibold tracking-wide',
                active ? 'text-kh-ink' : 'text-kh-muted',
              )}
            >
              {weekday}
            </span>
            <span
              className={cn(
                'flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
                active
                  ? 'scale-105 bg-kh-dark text-white shadow-md'
                  : 'bg-kh-elevated text-kh-ink shadow-2xs hover:bg-kh-surface',
              )}
            >
              {dateNum}
            </span>
          </button>
        );
      })}
    </div>
  );
}

interface CalorieRingCardProps {
  totalKcal: number;
  proteinG: number;
  fatsG: number;
  carbsG: number;
}

export function CalorieRingCard({
  totalKcal,
  proteinG,
  fatsG,
  carbsG,
}: CalorieRingCardProps) {
  const { t } = useLanguage();
  const animatedKcal = Math.round(useAnimatedNumber(totalKcal));

  const macroCal = proteinG * 4 + fatsG * 9 + carbsG * 4;
  const pShare = macroCal > 0 ? (proteinG * 4) / macroCal : 0.34;
  const fShare = macroCal > 0 ? (fatsG * 9) / macroCal : 0.28;
  const cShare = macroCal > 0 ? (carbsG * 4) / macroCal : 0.38;

  const r = 34;
  const circ = 2 * Math.PI * r;
  const gap = 7;
  const usable = circ - gap * 3;
  const pLen = Math.max(8, usable * pShare);
  const fLen = Math.max(8, usable * fShare);
  const cLen = Math.max(8, usable * cShare);

  const pOffset = 0;
  const fOffset = -(pLen + gap);
  const cOffset = -(pLen + gap + fLen + gap);

  return (
    <div className="animate-spring-up flex items-center justify-between gap-4 rounded-3xl border border-kh-border/70 bg-kh-elevated p-5 shadow-xs">
      <div className="space-y-1">
        <p className="text-sm font-medium text-kh-muted">
          {t.caloriesEstimateTitle}
        </p>
        <div className="flex items-baseline gap-1.5">
          <span className="font-display text-4xl font-extrabold tracking-tight text-kh-ink">
            {animatedKcal}
          </span>
          <span className="text-base font-medium text-kh-muted">{t.kcalUnit}</span>
        </div>
        <p className="text-xs font-medium text-kh-muted">{t.estimateBadge}</p>
      </div>

      <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
        <svg viewBox="0 0 88 88" className="h-full w-full -rotate-90">
          <circle
            cx="44"
            cy="44"
            r={r}
            fill="none"
            stroke="var(--kh-surface)"
            strokeWidth="8"
          />
          <circle
            cx="44"
            cy="44"
            r={r}
            fill="none"
            stroke="var(--kh-macro-protein)"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={`${pLen} ${circ}`}
            strokeDashoffset={pOffset}
            className="transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
          />
          <circle
            cx="44"
            cy="44"
            r={r}
            fill="none"
            stroke="var(--kh-macro-fats)"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={`${fLen} ${circ}`}
            strokeDashoffset={fOffset}
            className="transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
          />
          <circle
            cx="44"
            cy="44"
            r={r}
            fill="none"
            stroke="var(--kh-macro-carbs)"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={`${cLen} ${circ}`}
            strokeDashoffset={cOffset}
            className="transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
          />
        </svg>
        <div className="absolute flex h-11 w-11 items-center justify-center rounded-full bg-kh-warm-soft text-kh-coral">
          <Flame className="h-6 w-6 fill-current" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}

type VisualStyle = 'bars' | 'spark' | 'sine';

interface NutrientCardItem {
  key: string;
  label: string;
  value: number;
  unit: string;
  decimals?: number;
  cssVar: string;
  visual: VisualStyle;
}

function NutrientMiniCard({ item }: { item: NutrientCardItem }) {
  const animated = useAnimatedNumber(item.value);
  const formatted =
    item.decimals && item.decimals > 0
      ? (Math.round(animated * 10) / 10).toFixed(1)
      : Math.round(animated).toString();

  const barHeights = [14, 22, 16, 26, 36, 24, 18, 28, 15];
  const gradId = `fill-${item.key}`;

  return (
    <div className="flex flex-col justify-between rounded-3xl border border-kh-border/70 bg-kh-elevated p-3.5 shadow-xs transition-transform duration-200 hover:-translate-y-0.5">
      <div className="flex items-center gap-1.5 text-sm font-medium text-kh-muted">
        <span
          style={{ backgroundColor: `var(${item.cssVar})` }}
          className="h-2.5 w-2.5 shrink-0 rounded-full"
        />
        <span className="truncate">{item.label}</span>
      </div>

      <div className="my-2 flex items-baseline gap-1">
        <span
          style={{ color: `var(${item.cssVar})` }}
          className="font-display text-2xl font-extrabold"
        >
          {formatted}
        </span>
        <span className="text-xs font-semibold text-kh-muted">{item.unit}</span>
      </div>

      {item.visual === 'bars' && (
        <div className="flex h-9 items-end justify-between gap-1 px-0.5">
          {barHeights.map((h, idx) => (
            <span
              key={idx}
              style={{
                height: `${h}px`,
                animationDelay: `${idx * 160}ms`,
                backgroundColor: `var(${item.cssVar})`,
                opacity: idx === 4 ? 1 : 0.28,
              }}
              className="animate-bar-breath w-1 rounded-full"
            />
          ))}
        </div>
      )}

      {item.visual === 'spark' && (
        <svg viewBox="0 0 100 36" className="h-9 w-full overflow-visible">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={`var(${item.cssVar})`} stopOpacity="0.28" />
              <stop offset="100%" stopColor={`var(${item.cssVar})`} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M 2 28 L 16 18 L 28 29 L 42 8 L 56 26 L 70 15 L 84 22 L 98 11 L 98 36 L 2 36 Z"
            fill={`url(#${gradId})`}
          />
          <path
            d="M 2 28 L 16 18 L 28 29 L 42 8 L 56 26 L 70 15 L 84 22 L 98 11"
            fill="none"
            stroke={`var(${item.cssVar})`}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}

      {item.visual === 'sine' && (
        <svg viewBox="0 0 100 36" className="h-9 w-full overflow-visible">
          <path
            d="M 2 20 Q 25 4, 50 20 T 98 20"
            fill="none"
            stroke={`var(${item.cssVar})`}
            strokeOpacity="0.32"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M 2 22 Q 25 35, 50 18 T 98 16"
            fill="none"
            stroke={`var(${item.cssVar})`}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      )}
    </div>
  );
}

interface MacroWaveformCardsProps {
  nutrients: DailyNutrients;
}

export function MacroWaveformCards({ nutrients }: MacroWaveformCardsProps) {
  const { t } = useLanguage();
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [page, setPage] = useState(0);

  const pages: { title: string; cards: NutrientCardItem[] }[] = [
    {
      title: t.nutrientsPageMacros,
      cards: [
        {
          key: 'protein',
          label: t.macroProtein,
          value: nutrients.proteinG,
          unit: t.macroUnitGm,
          cssVar: '--kh-macro-protein',
          visual: 'bars',
        },
        {
          key: 'fats',
          label: t.macroFats,
          value: nutrients.fatsG,
          unit: t.macroUnitGm,
          cssVar: '--kh-macro-fats',
          visual: 'spark',
        },
        {
          key: 'carbs',
          label: t.macroCarbs,
          value: nutrients.carbsG,
          unit: t.macroUnitGm,
          cssVar: '--kh-macro-carbs',
          visual: 'sine',
        },
      ],
    },
    {
      title: t.nutrientsPageMinerals,
      cards: [
        {
          key: 'fiber',
          label: t.macroFiber,
          value: nutrients.fiberG,
          unit: t.macroUnitGm,
          decimals: 1,
          cssVar: '--kh-macro-fiber',
          visual: 'bars',
        },
        {
          key: 'calcium',
          label: t.macroCalcium,
          value: nutrients.calciumMg,
          unit: t.macroUnitMg,
          cssVar: '--kh-macro-calcium',
          visual: 'spark',
        },
        {
          key: 'iron',
          label: t.macroIron,
          value: nutrients.ironMg,
          unit: t.macroUnitMg,
          decimals: 1,
          cssVar: '--kh-macro-iron',
          visual: 'bars',
        },
      ],
    },
    {
      title: t.nutrientsPageVitamins,
      cards: [
        {
          key: 'vitc',
          label: t.macroVitC,
          value: nutrients.vitCMg,
          unit: t.macroUnitMg,
          decimals: 1,
          cssVar: '--kh-macro-vitc',
          visual: 'sine',
        },
        {
          key: 'sodium',
          label: t.macroSodium,
          value: nutrients.sodiumMg,
          unit: t.macroUnitMg,
          cssVar: '--kh-macro-sodium',
          visual: 'spark',
        },
        {
          key: 'sugar',
          label: t.macroSugar,
          value: nutrients.sugarG,
          unit: t.macroUnitGm,
          decimals: 1,
          cssVar: '--kh-macro-sugar',
          visual: 'bars',
        },
      ],
    },
  ];

  const goToPage = (idx: number) => {
    const clamped = Math.max(0, Math.min(pages.length - 1, idx));
    setPage(clamped);
    const el = scrollRef.current;
    if (el) {
      el.scrollTo({ left: clamped * el.clientWidth, behavior: 'smooth' });
    }
  };

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el || el.clientWidth === 0) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    if (idx !== page && idx >= 0 && idx < pages.length) {
      setPage(idx);
    }
  };

  return (
    <div className="space-y-2.5">
      {/* Category header + subtle swipe/arrow controls */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-1.5">
          {pages.map((p, idx) => (
            <button
              key={p.title}
              type="button"
              onClick={() => goToPage(idx)}
              className={cn(
                'rounded-full px-3 py-1 text-xs font-bold transition-all',
                page === idx
                  ? 'bg-kh-dark text-white'
                  : 'bg-kh-surface text-kh-muted hover:text-kh-ink',
              )}
            >
              {p.title}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Previous nutrients"
            disabled={page === 0}
            onClick={() => goToPage(page - 1)}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-kh-elevated text-kh-ink shadow-2xs disabled:opacity-35"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Next nutrients"
            disabled={page === pages.length - 1}
            onClick={() => goToPage(page + 1)}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-kh-elevated text-kh-ink shadow-2xs disabled:opacity-35"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Horizontal snap-swipe carousel */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto scroll-smooth"
      >
        {pages.map((group) => (
          <div
            key={group.title}
            className="grid w-full shrink-0 snap-center grid-cols-3 gap-2.5"
          >
            {group.cards.map((card) => (
              <NutrientMiniCard key={card.key} item={card} />
            ))}
          </div>
        ))}
      </div>

      {/* Interactive pagination dots + swipe hint */}
      <div className="flex flex-col items-center gap-1 pt-0.5">
        <div className="flex items-center justify-center gap-2">
          {pages.map((p, idx) => (
            <button
              key={p.title}
              type="button"
              aria-label={p.title}
              onClick={() => goToPage(idx)}
              className={cn(
                'h-2 rounded-full transition-all duration-300',
                page === idx ? 'w-5 bg-kh-ink' : 'w-2 bg-kh-border hover:bg-kh-muted',
              )}
            />
          ))}
        </div>
        <p className="text-xs font-medium text-kh-muted">
          {t.nutrientsSwipeHint}
        </p>
      </div>
    </div>
  );
}

export type TrackerTab = 'today' | 'meals' | 'drink' | 'family' | 'access';

interface FloatingDockProps {
  activeTab: TrackerTab;
  onChangeTab: (tab: TrackerTab) => void;
}

export function FloatingDock({ activeTab, onChangeTab }: FloatingDockProps) {
  const { t } = useLanguage();

  const items: { id: TrackerTab; label: string; icon: typeof Home }[] = [
    { id: 'today', label: t.navTracker, icon: Home },
    { id: 'meals', label: t.navLogDish, icon: Utensils },
    { id: 'drink', label: t.navDrink, icon: Droplets },
    { id: 'family', label: t.navFamily, icon: Users },
    { id: 'access', label: t.navAccess, icon: ShieldCheck },
  ];

  return (
    <nav
      aria-label={t.appName}
      className="fixed inset-x-0 bottom-4 z-30 mx-auto flex w-fit max-w-[94vw] items-center gap-1.5 rounded-full border border-kh-border/80 bg-kh-elevated/95 p-2 shadow-lg backdrop-blur-md"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChangeTab(item.id)}
            aria-label={item.label}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex min-h-tap min-w-tap items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
              active
                ? 'scale-[1.03] bg-kh-dark text-white shadow-sm'
                : 'text-kh-muted hover:bg-kh-surface hover:text-kh-ink',
            )}
          >
            <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className={cn(active ? 'inline' : 'hidden sm:inline')}>
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
