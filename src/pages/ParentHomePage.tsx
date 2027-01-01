import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Droplets,
  Eye,
  Plus,
  ShieldCheck,
  Users,
  Utensils,
} from 'lucide-react';
import { useLanguage } from '../lib/useLanguage';
import { useAuthFamily } from '../lib/useAuthFamily';
import { useMealLogs } from '../lib/useMealLogs';
import { useDrinkLogs } from '../lib/useDrinkLogs';
import { computeDailyNutrients } from '../lib/nutrients';
import { AppShell } from '../components/AppShell';
import { DishSearchLogger } from '../components/DishSearchLogger';
import { DrinkTracker } from '../components/DrinkTracker';
import { MealFeed } from '../components/MealFeed';
import {
  CalorieRingCard,
  FloatingDock,
  MacroWaveformCards,
  WeekCalendarStrip,
  type TrackerTab,
} from '../components/TrackerVisuals';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';

export function ParentHomePage() {
  const { t } = useLanguage();
  const { session, linkEmailToAccount } = useAuthFamily();

  const [selectedDate, setSelectedDate] = useState<Date>(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  });
  const [activeTab, setActiveTab] = useState<TrackerTab>('today');

  const {
    meals,
    saving: mealSaving,
    error: mealError,
    logMeal,
    deleteMeal,
  } = useMealLogs(session, selectedDate);
  const {
    drinks,
    hydrationMl,
    chaiCount,
    saving: drinkSaving,
    error: drinkError,
    logDrink,
    deleteDrink,
  } = useDrinkLogs(session, selectedDate);

  const [backupEmail, setBackupEmail] = useState('');
  const [backupMessage, setBackupMessage] = useState<string | null>(null);

  if (!session) return null;

  const hour = new Date().getHours();
  const timeGreeting =
    hour < 12
      ? t.greetingGoodMorning
      : hour < 17
        ? t.greetingGoodAfternoon
        : t.greetingGoodEvening;

  const nutrients = computeDailyNutrients(meals, drinks);

  const handleLinkEmail = async (e: FormEvent) => {
    e.preventDefault();
    if (!backupEmail.includes('@')) return;
    const ok = await linkEmailToAccount(backupEmail);
    if (ok) {
      setBackupMessage(t.backupLinkSuccess);
      setBackupEmail('');
    }
  };

  const combinedError = mealError ?? drinkError;

  return (
    <AppShell>
      <div className="space-y-4 pb-28">
        {/* Dribbble 27902281 Greeting Header (hidden on Drink subpage so Drink card sits cleanly above bottom dock) */}
        {activeTab !== 'drink' && (
          <section className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-kh-muted">{timeGreeting}</p>
              <h1 className="font-display text-3xl font-black tracking-tight text-kh-ink">
                {session.displayName}
              </h1>
            </div>

            <Link
              to="/family"
              aria-label={t.openChildPreview}
              className="flex h-12 w-12 items-center justify-center rounded-full border border-kh-border/70 bg-kh-elevated text-kh-ink shadow-xs transition-transform hover:scale-105"
            >
              <Eye className="h-5 w-5" aria-hidden="true" />
            </Link>
          </section>
        )}

        {combinedError && (
          <p
            role="alert"
            className="rounded-2xl border border-kh-error/30 bg-kh-warm-soft px-4 py-3 text-base text-kh-error"
          >
            {combinedError}
          </p>
        )}

        {/* TAB 1: Main Fluid Tracker (Image 1 + Image 2 Bento) */}
        {activeTab === 'today' && (
          <div className="space-y-5">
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

            {/* Image 2 Pastel Bento Quick-Action Cards (Drink + Meals + Family) */}
            <div className="grid grid-cols-2 gap-3">
              {/* Sky Blue Drink Bento */}
              <button
                type="button"
                onClick={() => setActiveTab('drink')}
                className="animate-spring-up relative flex min-h-32 flex-col justify-between rounded-3xl bg-kh-bento-blue/75 p-4 text-left transition-transform hover:scale-[1.01] active:scale-98"
              >
                <div className="flex items-center gap-2 text-kh-ink">
                  <Droplets className="h-5 w-5 text-kh-bottle-cap" aria-hidden="true" />
                  <span className="font-display text-lg font-extrabold">
                    {t.quickBentoHydration}
                  </span>
                </div>
                <div className="flex items-end justify-between gap-2">
                  <div>
                    <p className="font-display text-xl font-black text-kh-ink">
                      {t.hydrationTodayValue(hydrationMl)}
                    </p>
                    <p className="text-xs font-medium text-kh-ink/70">
                      {chaiCount > 0 ? t.chaiCupsToday(chaiCount) : t.tapToLogDrink}
                    </p>
                  </div>
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-kh-bottle-cap/20 text-kh-ink">
                    <Plus className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>
              </button>

              {/* Lime Sage Meals Bento */}
              <button
                type="button"
                onClick={() => setActiveTab('meals')}
                className="animate-spring-up relative flex min-h-32 flex-col justify-between rounded-3xl bg-kh-bento-lime/85 p-4 text-left transition-transform hover:scale-[1.01] active:scale-98"
              >
                <div className="flex items-center gap-2 text-kh-ink">
                  <Utensils className="h-5 w-5 text-kh-primary" aria-hidden="true" />
                  <span className="font-display text-lg font-extrabold">
                    {t.quickBentoMeals}
                  </span>
                </div>
                <div className="flex items-end justify-between gap-2">
                  <div>
                    <p className="font-display text-xl font-black text-kh-ink">
                      {t.mealsLoggedCount(meals.length)}
                    </p>
                    <p className="text-xs font-medium text-kh-ink/70">
                      {t.tapToLogDish}
                    </p>
                  </div>
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-kh-primary/15 text-kh-ink">
                    <Plus className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>
              </button>
            </div>

            {/* Today's Meals & Drinks List */}
            <section className="space-y-3 pt-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-2xl font-extrabold text-kh-ink">
                  {t.todayMealsHeading}
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('meals')}
                  className="inline-flex min-h-tap items-center gap-1 rounded-full bg-kh-primary px-4 py-1.5 text-sm font-bold text-white transition-transform active:scale-95"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>{t.tapToLogDish}</span>
                </button>
              </div>

              <MealFeed
                meals={meals}
                drinks={drinks}
                currentUserId={session.userId}
                emptyMessage={t.noMealsTodayParent}
                onDeleteMeal={deleteMeal}
                onDeleteDrink={deleteDrink}
              />
            </section>
          </div>
        )}

        {/* TAB 2: 3-Tap Dish Search & Logger */}
        {activeTab === 'meals' && (
          <div className="animate-spring-up space-y-5">
            <DishSearchLogger
              saving={mealSaving}
              onSaveMeal={async (params) => {
                const ok = await logMeal(params);
                return ok;
              }}
            />

            <section className="space-y-3">
              <h2 className="font-display text-2xl font-extrabold text-kh-ink">
                {t.todayMealsHeading}
              </h2>
              <MealFeed
                meals={meals}
                currentUserId={session.userId}
                emptyMessage={t.noMealsTodayParent}
                onDeleteMeal={deleteMeal}
              />
            </section>
          </div>
        )}

        {/* TAB 3: Image-2 Animated Drink Bottle / Chai Cup Tracker */}
        {activeTab === 'drink' && (
          <div className="space-y-5">
            <DrinkTracker
              hydrationMl={hydrationMl}
              chaiCount={chaiCount}
              saving={drinkSaving}
              onSaveDrink={logDrink}
              onBack={() => setActiveTab('today')}
            />

            <section className="space-y-3">
              <h2 className="font-display text-2xl font-extrabold text-kh-ink">
                {t.todayDrinksHeading}
              </h2>
              <MealFeed
                meals={[]}
                drinks={drinks}
                currentUserId={session.userId}
                emptyMessage={t.drinkEmptyToday}
                onDeleteDrink={deleteDrink}
              />
            </section>
          </div>
        )}

        {/* TAB 4: Transparent Family View (Parents always see what their child sees) */}
        {activeTab === 'family' && (
          <div className="animate-spring-up space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-extrabold text-kh-ink">
                  {t.parentTransparencyHeading}
                </h2>
                <p className="text-base text-kh-muted">
                  {t.parentTransparencySubheading}
                </p>
              </div>
              <Link to="/family">
                <Button variant="secondary" className="rounded-full">
                  <Users className="h-4 w-4 text-kh-primary" aria-hidden="true" />
                  <span>{t.openChildPreview}</span>
                </Button>
              </Link>
            </div>

            <MealFeed
              meals={meals}
              drinks={drinks}
              currentUserId={session.userId}
              emptyMessage={t.noMealsTodayParent}
              onDeleteMeal={deleteMeal}
              onDeleteDrink={deleteDrink}
            />
          </div>
        )}

        {/* TAB 5: Join-Code Backup & Email Magic-Link Recovery */}
        {activeTab === 'access' && (
          <Card className="animate-spring-up space-y-4 rounded-3xl bg-kh-elevated p-5">
            <div className="flex items-start gap-3">
              <ShieldCheck
                className="mt-0.5 h-6 w-6 shrink-0 text-kh-primary"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <h2 className="font-display text-xl font-extrabold text-kh-ink">
                  {t.backupCardTitle}
                </h2>
                <p className="text-base text-kh-muted">
                  {session.email
                    ? t.backupEmailLinked(session.email)
                    : t.backupCardSubtitle(session.joinCode)}
                </p>
              </div>
            </div>

            {!session.email && (
              <form
                onSubmit={(e) => void handleLinkEmail(e)}
                className="flex flex-col gap-2 sm:flex-row"
              >
                <Input
                  type="email"
                  value={backupEmail}
                  onChange={(e) => setBackupEmail(e.target.value)}
                  placeholder={t.emailPlaceholder}
                  aria-label={t.emailLabel}
                  className="flex-1"
                />
                <Button type="submit" variant="primary" className="shrink-0 rounded-full">
                  {t.backupLinkButton}
                </Button>
              </form>
            )}

            {backupMessage && (
              <p
                role="status"
                className="rounded-2xl bg-kh-primary-soft px-4 py-3 text-base font-medium text-kh-primary"
              >
                {backupMessage}
              </p>
            )}
          </Card>
        )}
      </div>

      <FloatingDock activeTab={activeTab} onChangeTab={setActiveTab} />
    </AppShell>
  );
}
