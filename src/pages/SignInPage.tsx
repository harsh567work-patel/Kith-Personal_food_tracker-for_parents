import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowDown,
  Globe,
  HeartHandshake,
  KeyRound,
  Mail,
  Radio,
  Users,
} from 'lucide-react';
import { useLanguage } from '../lib/useLanguage';
import { useAuthFamily } from '../lib/useAuthFamily';
import type { UserRole } from '../lib/database.types';
import { cn } from '../lib/utils';
import {
  ChildSequenceTheater,
  HeroFactsStrip,
  HeroPhoneShowcase,
  InteractiveMealCloud,
  InteractivePlatesSection,
  ParentSequenceTheater,
  SpokenReveal,
} from '../components/LandingShowcase';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';

type NavTone = 'coral' | 'light' | 'sunny' | 'nori';

export function SignInPage() {
  const { lang, t, toggleLang } = useLanguage();
  const { createFamily, joinFamily, sendMagicLink, loading, error, clearError } =
    useAuthFamily();

  const [mode, setMode] = useState<'join' | 'create'>('join');
  const [role, setRole] = useState<UserRole>('parent');
  const [displayName, setDisplayName] = useState('');
  const [familyName, setFamilyName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const [showRecover, setShowRecover] = useState(false);
  const [recoverEmail, setRecoverEmail] = useState('');
  const [magicLinkSent, setMagicLinkSent] = useState(false);

  const [navTone, setNavTone] = useState<NavTone>('coral');
  const cloudRef = useRef<HTMLElement | null>(null);
  const ringsRef = useRef<HTMLElement | null>(null);
  const sunnyRef = useRef<HTMLElement | null>(null);
  const noriRef = useRef<HTMLElement | null>(null);
  const authRef = useRef<HTMLElement | null>(null);

  // YumLog-style sticky top bar color adaptation based on active section underneath
  useEffect(() => {
    const onScroll = () => {
      const y = 68;
      const sections: [HTMLElement | null, NavTone][] = [
        [authRef.current, 'light'],
        [noriRef.current, 'nori'],
        [sunnyRef.current, 'sunny'],
        [ringsRef.current, 'light'],
        [cloudRef.current, 'light'],
      ];
      for (const [el, tone] of sections) {
        if (el && el.getBoundingClientRect().top <= y) {
          setNavTone(tone);
          return;
        }
      }
      setNavTone('coral');
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollTo = (el: HTMLElement | null) => {
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    clearError();
    setValidationError(null);

    if (!displayName.trim()) {
      setValidationError(t.errorNameRequired);
      return;
    }

    if (mode === 'join') {
      const cleanedCode = joinCode.trim().replace(/[^a-zA-Z0-9]/g, '');
      if (cleanedCode.length < 8) {
        setValidationError(t.errorCodeRequired);
        return;
      }
      await joinFamily({ joinCode: cleanedCode, displayName, role, lang });
      return;
    }

    if (!familyName.trim()) {
      setValidationError(t.errorFamilyNameRequired);
      return;
    }
    await createFamily({ familyName, displayName, role, lang });
  };

  const handleRecover = async (e: FormEvent) => {
    e.preventDefault();
    clearError();
    setValidationError(null);
    setMagicLinkSent(false);

    if (!recoverEmail.includes('@')) {
      setValidationError(t.errorEmailRequired);
      return;
    }
    const ok = await sendMagicLink(recoverEmail);
    if (ok) {
      setMagicLinkSent(true);
    }
  };

  const activeError = validationError ?? error;

  return (
    <div className="min-h-screen bg-kh-bg text-kh-ink">
      {/* Sticky color-adapting frosted top bar */}
      <header
        className={cn(
          'sticky top-0 z-40 transition-colors duration-300 backdrop-blur-lg',
          navTone === 'coral' && 'bg-kh-coral/92 text-white',
          navTone === 'sunny' && 'bg-kh-sunny/92 text-kh-ink',
          navTone === 'nori' && 'bg-kh-nori/92 text-white',
          navTone === 'light' &&
            'border-b border-kh-border bg-kh-bg/92 text-kh-ink',
        )}
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-5 py-3">
          <span
            className={cn(
              'font-display text-2xl font-black tracking-tight transition-colors',
              navTone === 'light' ? 'text-kh-coral' : 'text-current',
            )}
          >
            {t.appName}
          </span>

          <nav className="hidden items-center gap-6 text-sm font-bold md:flex">
            <button
              type="button"
              onClick={() => scrollTo(cloudRef.current)}
              className="opacity-85 transition-opacity hover:opacity-100"
            >
              {t.navHowItWorks}
            </button>
            <button
              type="button"
              onClick={() => scrollTo(ringsRef.current)}
              className="opacity-85 transition-opacity hover:opacity-100"
            >
              {t.navRings}
            </button>
            <button
              type="button"
              onClick={() => scrollTo(authRef.current)}
              className="opacity-85 transition-opacity hover:opacity-100"
            >
              {t.navJoin}
            </button>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLang}
              className={cn(
                'inline-flex min-h-tap items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold transition-colors',
                navTone === 'coral' || navTone === 'nori'
                  ? 'bg-white/18 text-white hover:bg-white/28'
                  : 'bg-kh-elevated text-kh-ink shadow-xs hover:bg-kh-surface',
              )}
            >
              <Globe className="h-4 w-4" aria-hidden="true" />
              <span>{t.langToggleLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => scrollTo(authRef.current)}
              className={cn(
                'inline-flex min-h-tap items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold transition-transform active:scale-95',
                navTone === 'nori'
                  ? 'bg-white text-kh-ink'
                  : 'bg-kh-dark text-white',
              )}
            >
              <span>{t.landingHeroCta}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Section 1: Vibrant Coral Hero with Phone Mockup + Bobbing Speech Chips + 4 Facts */}
      <section className="yum-hero-surface px-5 pt-10 pb-8 text-white">
        <div className="mx-auto grid max-w-5xl grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            <SpokenReveal
              as="h1"
              text={t.landingHeroHeadline}
              className="font-display text-4xl leading-[0.95] font-black tracking-tight text-white sm:text-6xl"
            />
            <p className="max-w-lg text-lg leading-relaxed text-white/92 sm:text-xl">
              {t.landingHeroSub}
            </p>
            <div className="space-y-3 pt-1">
              <button
                type="button"
                onClick={() => scrollTo(authRef.current)}
                className="inline-flex min-h-14 items-center gap-2.5 rounded-full bg-kh-dark px-8 py-4 text-lg font-bold text-white shadow-xl transition-transform hover:scale-[1.02] active:scale-95"
              >
                <span>{t.landingHeroCta}</span>
                <ArrowDown className="h-5 w-5" aria-hidden="true" />
              </button>
              <p className="text-sm font-semibold text-white/85">
                {t.landingHeroNote}
              </p>
            </div>
          </div>

          <div className="lg:col-span-6">
            <HeroPhoneShowcase />
          </div>
        </div>

        <HeroFactsStrip />
      </section>

      {/* Section 2: Interactive Cursor-Repelling Meal Bubble Cloud */}
      <section ref={cloudRef} className="bg-kh-elevated px-5 py-20">
        <InteractiveMealCloud />
      </section>

      {/* Section 3: Interactive Food Rings Carousel */}
      <section id="rings" ref={ringsRef} className="bg-kh-bg px-5 py-20">
        <InteractivePlatesSection />
      </section>

      {/* Section 4: Sunny Yellow Parent Comfort Block */}
      <section ref={sunnyRef} className="bg-kh-sunny px-5 py-20 text-kh-ink">
        <div className="mx-auto grid max-w-5xl grid-cols-1 items-center gap-10 md:grid-cols-12">
          <div className="space-y-4 md:col-span-6">
            <p className="text-sm font-bold uppercase tracking-wider text-kh-ink/75">
              {t.landingYellowWho}
            </p>
            <SpokenReveal
              text={t.landingYellowQuote}
              className="font-display text-3xl leading-[1.02] font-black sm:text-5xl"
            />
            <p className="text-lg text-kh-ink/85">{t.landingYellowSub}</p>
          </div>

          <div className="md:col-span-6">
            <ParentSequenceTheater />
          </div>
        </div>
      </section>

      {/* Section 5: Deep Nori Child Live-Reassurance Block */}
      <section ref={noriRef} className="bg-kh-nori px-5 py-20 text-white">
        <div className="mx-auto grid max-w-5xl grid-cols-1 items-center gap-10 md:grid-cols-12">
          <div className="space-y-4 md:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-kh-nori-card px-3.5 py-1.5 text-sm font-bold text-kh-sunny">
              <Radio className="h-4 w-4" aria-hidden="true" />
              <span>{t.landingNoriWho}</span>
            </div>
            <SpokenReveal
              text={t.landingNoriQuote}
              className="font-display text-3xl leading-[1.02] font-black text-white sm:text-5xl"
            />
            <p className="text-lg text-white/80">{t.landingNoriSub}</p>
          </div>

          <div className="md:col-span-6">
            <ChildSequenceTheater />
          </div>
        </div>
      </section>

      {/* Section 6: Clean Auth & Join-Code Gate */}
      <section id="auth" ref={authRef} className="bg-kh-bg px-4 py-16">
        <div className="mx-auto max-w-xl space-y-6">
          <div className="space-y-2 text-center">
            <h2 className="font-display text-3xl font-black text-kh-ink sm:text-4xl">
              {t.signInHeading}
            </h2>
            <p className="text-base text-kh-muted">{t.signInSubheading}</p>
          </div>

          <Card className="space-y-5 rounded-3xl border-kh-border/80 p-6 shadow-md">
            <div className="grid grid-cols-2 gap-2 rounded-2xl bg-kh-surface p-1.5">
              <button
                type="button"
                onClick={() => {
                  setMode('join');
                  setValidationError(null);
                }}
                className={cn(
                  'inline-flex min-h-tap items-center justify-center gap-2 rounded-xl px-3 py-2 text-base font-bold transition-all',
                  mode === 'join'
                    ? 'bg-kh-elevated text-kh-ink shadow-xs'
                    : 'text-kh-muted hover:text-kh-ink',
                )}
              >
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                <span>{t.tabJoinFamily}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('create');
                  setValidationError(null);
                }}
                className={cn(
                  'inline-flex min-h-tap items-center justify-center gap-2 rounded-xl px-3 py-2 text-base font-bold transition-all',
                  mode === 'create'
                    ? 'bg-kh-elevated text-kh-ink shadow-xs'
                    : 'text-kh-muted hover:text-kh-ink',
                )}
              >
                <Users className="h-4 w-4" aria-hidden="true" />
                <span>{t.tabCreateFamily}</span>
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
              <div className="space-y-2">
                <p className="text-base font-semibold text-kh-ink">{t.roleLabel}</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setRole('parent')}
                    className={cn(
                      'flex min-h-tap flex-col items-start rounded-2xl border-2 px-4 py-3 text-left transition-all',
                      role === 'parent'
                        ? 'border-kh-primary bg-kh-primary-soft/60'
                        : 'border-kh-border bg-kh-elevated hover:bg-kh-surface',
                    )}
                  >
                    <span className="text-base font-bold text-kh-ink">
                      {t.roleParent}
                    </span>
                    <span className="text-sm text-kh-muted">
                      {t.roleParentHint}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRole('child')}
                    className={cn(
                      'flex min-h-tap flex-col items-start rounded-2xl border-2 px-4 py-3 text-left transition-all',
                      role === 'child'
                        ? 'border-kh-primary bg-kh-primary-soft/60'
                        : 'border-kh-border bg-kh-elevated hover:bg-kh-surface',
                    )}
                  >
                    <span className="text-base font-bold text-kh-ink">
                      {t.roleChild}
                    </span>
                    <span className="text-sm text-kh-muted">
                      {t.roleChildHint}
                    </span>
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="display-name"
                  className="block text-base font-semibold text-kh-ink"
                >
                  {t.yourNameLabel}
                </label>
                <Input
                  id="display-name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={t.yourNamePlaceholder}
                  autoComplete="name"
                />
              </div>

              {mode === 'join' ? (
                <div className="space-y-1.5">
                  <label
                    htmlFor="join-code"
                    className="block text-base font-semibold text-kh-ink"
                  >
                    {t.joinCodeInputLabel}
                  </label>
                  <Input
                    id="join-code"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder={t.joinCodePlaceholder}
                    maxLength={12}
                    className="tracking-widest uppercase"
                  />
                </div>
              ) : (
                <div className="space-y-1.5">
                  <label
                    htmlFor="family-name"
                    className="block text-base font-semibold text-kh-ink"
                  >
                    {t.familyNameLabel}
                  </label>
                  <Input
                    id="family-name"
                    value={familyName}
                    onChange={(e) => setFamilyName(e.target.value)}
                    placeholder={t.familyNamePlaceholder}
                  />
                </div>
              )}

              {activeError && (
                <p
                  role="alert"
                  className="rounded-2xl border border-kh-error/30 bg-kh-warm-soft px-4 py-3 text-base font-medium text-kh-error"
                >
                  {activeError}
                </p>
              )}

              <Button
                type="submit"
                disabled={loading}
                className="w-full rounded-full py-3.5 text-lg"
              >
                <HeartHandshake className="h-5 w-5" aria-hidden="true" />
                <span>
                  {loading
                    ? t.joining
                    : mode === 'join'
                      ? t.joinSubmit
                      : t.createSubmit}
                </span>
              </Button>
            </form>

            {/* Inline account recovery via Email Magic Link */}
            <div className="border-t border-kh-border pt-4">
              <button
                type="button"
                onClick={() => {
                  setShowRecover((prev) => !prev);
                  setValidationError(null);
                }}
                className="inline-flex min-h-tap items-center gap-2 text-base font-medium text-kh-primary underline-offset-4 hover:underline"
              >
                <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t.recoverToggleLabel}</span>
              </button>

              {showRecover && (
                <form
                  onSubmit={(e) => void handleRecover(e)}
                  className="mt-3 space-y-3 rounded-2xl bg-kh-surface p-4"
                >
                  <p className="font-display text-lg font-bold text-kh-ink">
                    {t.recoverHeading}
                  </p>
                  <p className="text-sm text-kh-muted">{t.recoverHint}</p>
                  <div className="space-y-1.5">
                    <label
                      htmlFor="recover-email"
                      className="block text-base font-semibold text-kh-ink"
                    >
                      {t.emailLabel}
                    </label>
                    <Input
                      id="recover-email"
                      type="email"
                      value={recoverEmail}
                      onChange={(e) => setRecoverEmail(e.target.value)}
                      placeholder={t.emailPlaceholder}
                      autoComplete="email"
                    />
                  </div>
                  {magicLinkSent && (
                    <p
                      role="status"
                      className="rounded-2xl bg-kh-primary-soft px-4 py-3 text-base font-medium text-kh-primary"
                    >
                      {t.magicLinkSent}
                    </p>
                  )}
                  <Button type="submit" variant="secondary" className="w-full rounded-full">
                    <Mail className="h-4 w-4 text-kh-primary" aria-hidden="true" />
                    <span>{t.sendSignInLink}</span>
                  </Button>
                </form>
              )}
            </div>
          </Card>
        </div>
      </section>
    </div>
  );
}
