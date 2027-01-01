import { useEffect, useRef, useState } from 'react';
import {
  BookmarkCheck,
  Check,
  Droplets,
  Flame,
  Globe2,
  Heart,
  Radio,
  Search,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { useLanguage } from '../lib/useLanguage';
import { useAnimatedNumber } from '../lib/useAnimatedNumber';
import { cn } from '../lib/utils';

/**
 * Scroll-triggered YumLog-style spoken headline: words come into sharp focus
 * sequentially out of a blur as the section scrolls into view.
 */
export function SpokenReveal({
  text,
  className,
  as: Tag = 'h2',
}: {
  text: string;
  className?: string;
  as?: 'h1' | 'h2';
}) {
  const ref = useRef<HTMLHeadingElement | null>(null);
  const [heard, setHeard] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setHeard(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setHeard(true);
          obs.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const words = text.split(' ');
  return (
    <Tag
      ref={ref}
      className={cn('yum-hearing', heard && 'yum-heard', className)}
    >
      {words.map((word, i) => (
        <span
          key={`${word}-${i}`}
          style={{ '--i': i } as React.CSSProperties}
          className="yum-w mr-[0.26em]"
        >
          {word}
        </span>
      ))}
    </Tag>
  );
}

/**
 * Hero right-hand visual: interactive phone mockup that animates its dish,
 * segmented calorie ring, macro bars, and water bar in sync with the 3 bobbing chips.
 */
export function HeroPhoneShowcase() {
  const { t } = useLanguage();
  const [activeChip, setActiveChip] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setActiveChip((prev) => (prev + 1) % 3);
    }, 3200);
    return () => window.clearInterval(id);
  }, []);

  const states = [
    {
      chip: t.landingChip1,
      dish: t.ringsItems[0]?.dish ?? t.landingPhoneDish,
      kcal: 385,
      p: 42,
      f: 30,
      c: 64,
      waterMl: 500,
    },
    {
      chip: t.landingChip2,
      dish: t.ringsItems[1]?.dish ?? t.landingPhoneDish,
      kcal: 788,
      p: 68,
      f: 58,
      c: 82,
      waterMl: 750,
    },
    {
      chip: t.landingChip3,
      dish: t.ringsItems[3]?.dish ?? t.landingPhoneDish,
      kcal: 1106,
      p: 84,
      f: 72,
      c: 92,
      waterMl: 1000,
    },
  ];

  const current = states[activeChip] ?? states[0];
  const animKcal = Math.round(useAnimatedNumber(current.kcal, 600));
  const animWater = Math.round(useAnimatedNumber(current.waterMl, 600));

  return (
    <div className="relative flex flex-col items-center gap-5 sm:flex-row sm:items-end sm:justify-center">
      {/* Bobbing speech chips */}
      <div className="flex flex-col items-center gap-3 sm:items-end sm:pb-8">
        {states.map((st, idx) => (
          <button
            key={st.chip}
            type="button"
            onClick={() => setActiveChip(idx)}
            style={{ animationDelay: `${idx * -2.2}s` }}
            className={cn(
              'yum-bob inline-flex min-h-tap items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold shadow-xl transition-all duration-300',
              idx === 1 && 'sm:mr-6',
              activeChip === idx
                ? 'scale-105 bg-white text-kh-ink ring-3 ring-kh-sunny'
                : 'bg-white/92 text-kh-ink/85 hover:scale-105',
            )}
          >
            <Utensils className="h-4 w-4 shrink-0 text-kh-coral" aria-hidden="true" />
            <span>{st.chip}</span>
          </button>
        ))}
      </div>

      {/* Live animated iPhone tracker frame */}
      <div className="w-72 shrink-0 rounded-[2.7rem] border-[6px] border-kh-dark bg-kh-bg p-4 text-kh-ink shadow-2xl">
        <div className="mx-auto mb-3 h-4 w-20 rounded-full bg-kh-dark" />

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-medium text-kh-muted">
                {t.landingPhoneTop}
              </p>
              <p
                key={current.dish}
                className="yum-word-swap truncate font-display text-lg font-black text-kh-ink"
              >
                {current.dish}
              </p>
            </div>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-kh-primary-soft text-kh-primary">
              <Radio className="h-4 w-4 animate-pulse" aria-hidden="true" />
            </span>
          </div>

          {/* Animated calorie ring */}
          <div className="flex items-center justify-between rounded-2xl bg-white p-3.5 shadow-xs">
            <div>
              <p className="text-xs text-kh-muted">{t.estimateBadge}</p>
              <p className="font-display text-2xl font-black text-kh-ink">
                ~{animKcal} {t.kcalUnit}
              </p>
            </div>
            <div className="relative flex h-13 w-13 items-center justify-center">
              <svg viewBox="0 0 48 48" className="h-full w-full -rotate-90">
                <circle
                  cx="24"
                  cy="24"
                  r="19"
                  fill="none"
                  stroke="var(--kh-surface)"
                  strokeWidth="5"
                />
                <circle
                  cx="24"
                  cy="24"
                  r="19"
                  fill="none"
                  stroke="var(--kh-macro-protein)"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={`${Math.round((current.p / 100) * 38)} 120`}
                  className="transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                />
                <circle
                  cx="24"
                  cy="24"
                  r="19"
                  fill="none"
                  stroke="var(--kh-macro-fats)"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={`${Math.round((current.f / 100) * 34)} 120`}
                  strokeDashoffset="-42"
                  className="transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                />
                <circle
                  cx="24"
                  cy="24"
                  r="19"
                  fill="none"
                  stroke="var(--kh-macro-carbs)"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={`${Math.round((current.c / 100) * 38)} 120`}
                  strokeDashoffset="-80"
                  className="transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                />
              </svg>
              <Flame className="absolute h-4 w-4 text-kh-coral" aria-hidden="true" />
            </div>
          </div>

          {/* Animated mini macro bars */}
          <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-white p-2.5 shadow-xs">
            {[
              { label: t.macroProtein, pct: current.p, cls: 'bg-kh-protein' },
              { label: t.macroFats, pct: current.f, cls: 'bg-kh-fats' },
              { label: t.macroCarbs, pct: current.c, cls: 'bg-kh-carbs' },
            ].map((m) => (
              <div key={m.label} className="space-y-1">
                <span className="block truncate text-[11px] font-bold text-kh-muted">
                  {m.label}
                </span>
                <div className="h-2 overflow-hidden rounded-full bg-kh-surface">
                  <div
                    style={{ width: `${m.pct}%` }}
                    className={cn(
                      'h-full rounded-full transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]',
                      m.cls,
                    )}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Animated hydration bar */}
          <div className="relative overflow-hidden rounded-2xl bg-kh-bento-blue/45 px-3.5 py-2.5">
            <div
              style={{ width: `${Math.min(100, (current.waterMl / 1500) * 100)}%` }}
              className="absolute inset-y-0 left-0 bg-kh-bento-blue transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
            />
            <div className="relative flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-kh-ink">
                <Droplets className="h-4 w-4 text-kh-bottle-cap" aria-hidden="true" />
                {animWater} {t.drinkAmountUnit}
              </span>
              <span className="rounded-full bg-white/85 px-2.5 py-0.5 text-xs font-bold text-kh-ink">
                +250 ml
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * 4-column facts strip at the foot of the coral hero (YumLog .facts pattern).
 */
export function HeroFactsStrip() {
  const { t } = useLanguage();
  const facts = [
    { icon: Utensils, title: t.fact1Title, sub: t.fact1Sub },
    { icon: BookmarkCheck, title: t.fact2Title, sub: t.fact2Sub },
    { icon: Heart, title: t.fact3Title, sub: t.fact3Sub },
    { icon: Globe2, title: t.fact4Title, sub: t.fact4Sub },
  ];

  return (
    <div className="mx-auto mt-10 grid max-w-5xl grid-cols-2 border-t border-kh-coral-rule/20 pt-6 md:grid-cols-4">
      {facts.map((fact, idx) => {
        const Icon = fact.icon;
        return (
          <div
            key={fact.title}
            className={cn(
              'flex items-center gap-3 px-4 py-3 text-kh-coral-rule',
              idx > 0 && 'md:border-l md:border-kh-coral-rule/20',
            )}
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-kh-coral-rule/15 text-kh-coral-rule">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-display text-lg leading-tight font-black">
                {fact.title}
              </p>
              <p className="text-sm font-semibold opacity-85">{fact.sub}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Magnetic cursor-repelling meal bubble cloud (YumLog .cloud interaction).
 */
export function InteractiveMealCloud() {
  const { t } = useLanguage();
  const containerRef = useRef<HTMLUListElement | null>(null);
  const [offsets, setOffsets] = useState<Record<number, { x: number; y: number }>>({});
  const [selectedBubble, setSelectedBubble] = useState<number | null>(null);

  const tilts = [-2.5, 1.5, -1, 2.5, -2, 1.8, -1.4, 2.2, -1.8];

  const handlePointerMove = (e: React.PointerEvent<HTMLUListElement>) => {
    const ul = containerRef.current;
    if (!ul) return;
    const children = Array.from(ul.children) as HTMLElement[];
    const next: Record<number, { x: number; y: number }> = {};

    children.forEach((li, idx) => {
      const rect = li.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = cx - e.clientX;
      const dy = cy - e.clientY;
      const dist = Math.hypot(dx, dy);
      if (dist < 140 && dist > 1) {
        const force = ((140 - dist) / 140) * 20;
        next[idx] = { x: (dx / dist) * force, y: (dy / dist) * force };
      } else {
        next[idx] = { x: 0, y: 0 };
      }
    });
    setOffsets(next);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 text-center">
      <p className="text-sm font-bold uppercase tracking-wider text-kh-coral">
        {t.cloudWho}
      </p>
      <SpokenReveal
        text={t.cloudQuote}
        className="font-display text-3xl leading-tight font-black text-kh-ink sm:text-5xl"
      />
      <p className="text-base text-kh-muted">{t.cloudSub}</p>

      <ul
        ref={containerRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setOffsets({})}
        className="flex flex-wrap items-center justify-center gap-3 pt-2"
      >
        {t.cloudBubbles.map((text, idx) => {
          const offset = offsets[idx] ?? { x: 0, y: 0 };
          const active = selectedBubble === idx;
          return (
            <li
              key={text}
              style={{
                animationDelay: `${idx * -0.9}s`,
                transform: `translate(${offset.x}px, ${offset.y}px) rotate(${tilts[idx % tilts.length]}deg)`,
              }}
              className="yum-cloud-bubble"
            >
              <button
                type="button"
                onClick={() => setSelectedBubble(active ? null : idx)}
                className={cn(
                  'min-h-tap rounded-[inherit] px-4 py-2.5 text-base font-bold transition-colors',
                  active && 'bg-kh-coral text-white shadow-md',
                )}
              >
                {text}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * Custom SVG Food Plate artwork inside each carousel ring.
 */
function PlateIllustration({ id }: { id: string }) {
  if (id === 'dal') {
    return (
      <svg viewBox="0 0 80 80" className="h-16 w-16">
        <circle cx="32" cy="44" r="18" fill="#E8B878" />
        <circle cx="32" cy="44" r="15" fill="#F2CB8F" />
        <circle cx="36" cy="48" r="15" fill="#E3B16E" opacity="0.9" />
        <circle cx="52" cy="34" r="16" fill="#F59E0B" />
        <circle cx="52" cy="34" r="12" fill="#FBBF24" />
        <circle cx="50" cy="32" r="2.2" fill="#166534" />
        <circle cx="55" cy="36" r="1.8" fill="#B91C1C" />
      </svg>
    );
  }
  if (id === 'poha') {
    return (
      <svg viewBox="0 0 80 80" className="h-16 w-16">
        <circle cx="40" cy="40" r="26" fill="#FDE68A" />
        <circle cx="34" cy="35" r="3" fill="#16A34A" />
        <circle cx="46" cy="43" r="3" fill="#16A34A" />
        <circle cx="43" cy="31" r="2.5" fill="#B45309" />
        <circle cx="31" cy="46" r="2.5" fill="#B45309" />
        <circle cx="50" cy="35" r="2.2" fill="#EF4444" />
      </svg>
    );
  }
  if (id === 'idli') {
    return (
      <svg viewBox="0 0 80 80" className="h-16 w-16">
        <circle cx="31" cy="34" r="13" fill="#FFFFFF" stroke="#E5E0D5" strokeWidth="2" />
        <circle cx="49" cy="36" r="13" fill="#FFFFFF" stroke="#E5E0D5" strokeWidth="2" />
        <circle cx="39" cy="50" r="13" fill="#FFFFFF" stroke="#E5E0D5" strokeWidth="2" />
        <circle cx="54" cy="53" r="7" fill="#F97316" />
      </svg>
    );
  }
  if (id === 'khichdi') {
    return (
      <svg viewBox="0 0 80 80" className="h-16 w-16">
        <circle cx="40" cy="40" r="25" fill="#FACC15" />
        <circle cx="40" cy="40" r="18" fill="#FDE047" />
        <path d="M28 40 Q40 30 52 40" stroke="#CA8A04" strokeWidth="2.5" fill="none" />
        <circle cx="36" cy="36" r="2.5" fill="#15803D" />
        <circle cx="45" cy="44" r="2.5" fill="#15803D" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 80 80" className="h-16 w-16">
      <circle cx="40" cy="40" r="26" fill="#D97706" />
      <circle cx="40" cy="40" r="22" fill="#F59E0B" />
      <circle cx="33" cy="35" r="4" fill="#92400E" opacity="0.4" />
      <circle cx="47" cy="44" r="5" fill="#92400E" opacity="0.35" />
      <circle cx="40" cy="40" r="8" fill="#FFFBEB" />
    </svg>
  );
}

/**
 * YumLog-inspired Horizontal Spring Food-Ring Carousel:
 * Cycles smoothly across 5 Indian plates with ring fill sweep & live macro sync,
 * or jumps smoothly on tap.
 */
export function InteractivePlatesSection() {
  const { t } = useLanguage();
  const [activeIdx, setActiveIdx] = useState(0);
  const [sweepProgress, setSweepProgress] = useState(0.2);
  const [paused, setPaused] = useState(false);

  const items = t.ringsItems;
  const current = items[activeIdx] ?? items[0];

  useEffect(() => {
    setSweepProgress(0.15);
    const t1 = window.setTimeout(() => setSweepProgress(1), 80);
    return () => window.clearTimeout(t1);
  }, [activeIdx]);

  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % items.length);
    }, 3400);
    return () => window.clearInterval(id);
  }, [paused, items.length]);

  const animKcal = Math.round(useAnimatedNumber(current.kcal, 550));
  const animP = Math.round(useAnimatedNumber(current.protein, 550));
  const animC = Math.round(useAnimatedNumber(current.carbs, 550));
  const animF = Math.round(useAnimatedNumber(current.fat, 550));

  const totalMacroCal = current.protein * 4 + current.carbs * 4 + current.fat * 9;
  const r = 64;
  const circ = 2 * Math.PI * r;
  const gap = 9;
  const usable = (circ - gap * 3) * sweepProgress;
  const pLen = usable * ((current.protein * 4) / totalMacroCal);
  const cLen = usable * ((current.carbs * 4) / totalMacroCal);
  const fLen = usable * ((current.fat * 9) / totalMacroCal);

  return (
    <div className="mx-auto max-w-5xl space-y-8 text-center">
      <div className="space-y-2">
        <h2 className="font-display text-3xl leading-tight font-black text-kh-ink sm:text-5xl">
          {t.ringsHeadingPrefix}
          <span key={current.id} className="yum-word-swap text-kh-coral">
            {current.word}
          </span>
          {t.ringsHeadingSuffix}
        </h2>
        <p className="text-base text-kh-muted">{t.ringsSub}</p>
      </div>

      {/* Horizontal spring-gliding plate strip */}
      <div className="relative overflow-hidden py-4">
        <div
          style={{
            transform: `translateX(calc(50% - ${activeIdx * 176 + 88}px))`,
          }}
          className="flex items-center gap-4 transition-transform duration-700 ease-[cubic-bezier(0.34,1.35,0.64,1)]"
        >
          {items.map((item, idx) => {
            const isCenter = idx === activeIdx;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveIdx(idx);
                  setPaused(true);
                }}
                className={cn(
                  'relative flex h-40 w-40 shrink-0 flex-col items-center justify-center rounded-full transition-all duration-500',
                  isCenter
                    ? 'scale-110 bg-kh-elevated shadow-xl'
                    : 'scale-85 bg-kh-elevated/75 opacity-60 hover:opacity-90',
                )}
              >
                <svg
                  viewBox="0 0 150 150"
                  className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
                >
                  <circle
                    cx="75"
                    cy="75"
                    r={r}
                    fill="none"
                    stroke="var(--kh-surface)"
                    strokeWidth="9"
                  />
                  {isCenter && (
                    <>
                      <circle
                        cx="75"
                        cy="75"
                        r={r}
                        fill="none"
                        stroke="var(--kh-macro-protein)"
                        strokeWidth="9"
                        strokeLinecap="round"
                        strokeDasharray={`${pLen} ${circ}`}
                        strokeDashoffset={0}
                        className="transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                      />
                      <circle
                        cx="75"
                        cy="75"
                        r={r}
                        fill="none"
                        stroke="var(--kh-macro-carbs)"
                        strokeWidth="9"
                        strokeLinecap="round"
                        strokeDasharray={`${cLen} ${circ}`}
                        strokeDashoffset={-(pLen + gap)}
                        className="transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                      />
                      <circle
                        cx="75"
                        cy="75"
                        r={r}
                        fill="none"
                        stroke="var(--kh-macro-fats)"
                        strokeWidth="9"
                        strokeLinecap="round"
                        strokeDasharray={`${fLen} ${circ}`}
                        strokeDashoffset={-(pLen + gap + cLen + gap)}
                        className="transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                      />
                    </>
                  )}
                </svg>
                <PlateIllustration id={item.id} />
                <span className="mt-1 text-xs font-extrabold text-kh-ink">
                  {item.word}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live readout card synced to centered plate */}
      <div className="mx-auto max-w-md space-y-3 rounded-3xl bg-kh-elevated p-5 shadow-md">
        <div className="flex items-center justify-between gap-3">
          <div className="text-left">
            <p className="font-display text-xl font-black text-kh-ink">
              {current.dish}
            </p>
            <p className="text-sm font-medium text-kh-muted">
              {current.serving} • {t.ringsTapHint}
            </p>
          </div>
          <div className="rounded-2xl bg-kh-warm-soft px-3.5 py-2 text-right">
            <span className="font-display text-2xl font-black text-kh-ink">
              ~{animKcal}
            </span>
            <span className="ml-1 text-xs font-bold text-kh-muted">
              {t.kcalUnit}
            </span>
          </div>
        </div>

        <div className="grid w-full grid-cols-3 gap-2 rounded-2xl bg-kh-bg p-3 text-sm">
          <div>
            <p className="font-bold text-kh-protein">{t.macroProtein}</p>
            <p className="font-display text-lg font-black text-kh-ink">
              ~{animP}g
            </p>
          </div>
          <div>
            <p className="font-bold text-kh-carbs">{t.macroCarbs}</p>
            <p className="font-display text-lg font-black text-kh-ink">
              ~{animC}g
            </p>
          </div>
          <div>
            <p className="font-bold text-kh-fats">{t.macroFats}</p>
            <p className="font-display text-lg font-black text-kh-ink">
              ~{animF}g
            </p>
          </div>
        </div>
      </div>

      {/* Plate switcher pills */}
      <div className="flex flex-wrap justify-center gap-2">
        {items.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setActiveIdx(idx);
              setPaused(true);
            }}
            className={cn(
              'inline-flex min-h-tap items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition-all duration-300',
              activeIdx === idx
                ? 'scale-105 bg-kh-dark text-white shadow-md'
                : 'bg-kh-elevated text-kh-ink shadow-xs hover:bg-kh-surface',
            )}
          >
            <Sparkles
              className={cn(
                'h-4 w-4',
                activeIdx === idx ? 'text-kh-sunny' : 'text-kh-coral',
              )}
              aria-hidden="true"
            />
            <span>{item.word}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * YumLog [data-sequence] choreographed 3-step parent logging theater
 * (Sunny Yellow section).
 */
export function ParentSequenceTheater() {
  const { t } = useLanguage();
  const ref = useRef<HTMLDivElement | null>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let timer: number | undefined;
    const startLoop = () => {
      setStep(1);
      timer = window.setInterval(() => {
        setStep((prev) => (prev >= 3 ? 1 : prev + 1));
      }, 1700);
    };

    if (typeof IntersectionObserver === 'undefined') {
      startLoop();
      return () => window.clearInterval(timer);
    }

    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          if (!timer) startLoop();
        } else {
          if (timer) window.clearInterval(timer);
          timer = undefined;
          setStep(0);
        }
      },
      { threshold: 0.3 },
    );
    obs.observe(el);
    return () => {
      obs.disconnect();
      if (timer) window.clearInterval(timer);
    };
  }, []);

  return (
    <div ref={ref} className="space-y-3">
      {/* Step 1: Search bar */}
      <div
        className={cn(
          'flex items-center gap-3 rounded-2xl bg-kh-elevated px-4 py-3.5 shadow-md transition-all duration-500',
          step >= 1 ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0',
        )}
      >
        <Search className="h-5 w-5 text-kh-primary" aria-hidden="true" />
        <span className="text-base font-bold text-kh-ink">
          {t.seqParentStep1}
        </span>
      </div>

      {/* Step 2: Tap dish + portion */}
      <div
        className={cn(
          'flex items-center justify-between gap-3 rounded-2xl bg-kh-elevated px-4 py-3.5 shadow-md transition-all duration-500',
          step >= 2 ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0',
        )}
      >
        <span className="text-base font-bold text-kh-ink">
          {t.seqParentStep2}
        </span>
        <span className="rounded-full bg-kh-primary-soft px-3 py-1 text-xs font-bold text-kh-primary">
          1×
        </span>
      </div>

      {/* Step 3: Saved & child sees */}
      <div
        className={cn(
          'flex items-center gap-2.5 rounded-2xl bg-kh-dark px-5 py-4 text-white shadow-lg transition-all duration-500',
          step >= 3 ? 'scale-100 opacity-100' : 'scale-95 opacity-0',
        )}
      >
        <Check className="h-5 w-5 text-kh-sunny" aria-hidden="true" />
        <span className="text-base font-bold">{t.seqParentStep3}</span>
      </div>
    </div>
  );
}

/**
 * YumLog [data-sequence] choreographed live child feed (Nori section).
 */
export function ChildSequenceTheater() {
  const { t } = useLanguage();
  const ref = useRef<HTMLDivElement | null>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let timer: number | undefined;
    const startLoop = () => {
      setStep(1);
      timer = window.setInterval(() => {
        setStep((prev) => (prev >= 3 ? 1 : prev + 1));
      }, 1600);
    };

    if (typeof IntersectionObserver === 'undefined') {
      startLoop();
      return () => window.clearInterval(timer);
    }

    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          if (!timer) startLoop();
        } else {
          if (timer) window.clearInterval(timer);
          timer = undefined;
          setStep(0);
        }
      },
      { threshold: 0.3 },
    );
    obs.observe(el);
    return () => {
      obs.disconnect();
      if (timer) window.clearInterval(timer);
    };
  }, []);

  const feedItems = [
    { icon: Utensils, time: t.seqChildTime1, text: t.landingNoriCard1 },
    { icon: Droplets, time: t.seqChildTime2, text: t.landingNoriCard2 },
    { icon: Utensils, time: t.seqChildTime3, text: t.landingNoriCard3 },
  ];

  return (
    <div ref={ref} className="space-y-3">
      {feedItems.map((item, idx) => {
        const Icon = item.icon;
        const shown = step >= idx + 1;
        return (
          <div
            key={item.text}
            className={cn(
              'flex items-center justify-between gap-3 rounded-3xl bg-kh-nori-card px-5 py-4 shadow-md transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]',
              shown ? 'translate-y-0 opacity-100' : 'translate-y-5 opacity-0',
            )}
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-kh-sunny">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="text-base font-bold text-white">{item.text}</p>
            </div>
            <span className="shrink-0 text-xs font-semibold text-white/65">
              {item.time}
            </span>
          </div>
        );
      })}
    </div>
  );
}
