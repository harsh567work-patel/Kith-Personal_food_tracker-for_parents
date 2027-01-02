# Kith Health — Deep Frontend Architecture & Component Guide

> Purpose: A complete mental model of how the Kith Health frontend works—layer by layer, component by component, and hook by hook—so you can explain every design choice, state flow, and engineering tradeoff confidently without memorizing raw syntax.

---

## 1. Big-Picture Architecture

Kith Health is a **React 19 + TypeScript + Vite + Tailwind CSS** Single-Page Application (SPA) backed by **Supabase** (Postgres, Auth, Realtime).

Its defining architectural rule (enforced across the codebase) is **strict separation between UI components and data/backend logic**:

- **UI components (`src/components/`, `src/pages/`)** never import `supabase` directly and never execute raw queries or `localStorage` calls. They only receive state and callbacks from custom hooks.
- **Data & state hooks (`src/lib/`)** encapsulate Supabase REST/RPC calls, Supabase Realtime subscriptions, Fuse.js search, nutrition math, and local fallback caching.
- **Dictionary layer (`src/i18n/`)** holds all user-facing English and Hindi strings; components never hard-code visible prose.
- **Design token layer (`src/styles/tokens.css`, `tailwind.config.ts`)** defines every color, typeface, minimum tap size (`44px`), and animation keyframe in one place.

```mermaid
flowchart TD
  Main["src/main.tsx (StrictMode + tokens.css)"] --> App["src/App.tsx"]
  App --> Lang["LanguageProvider (src/lib/useLanguage.ts)"]
  Lang --> Auth["AuthFamilyProvider (src/lib/useAuthFamily.ts)"]
  Auth --> Router["BrowserRouter + AppRoutes"]

  Router -->|"/ (unauthenticated)"| SignIn["SignInPage"]
  Router -->|"/parent"| Parent["ParentHomePage"]
  Router -->|"/family"| Child["ChildLivePage"]

  SignIn --> Showcase["LandingShowcase components"]
  Parent --> Shell["AppShell + FloatingDock"]
  Child --> Shell

  Parent --> Visuals["TrackerVisuals (WeekStrip, CalorieRing, MacroWaveformCards)"]
  Parent --> Logger["DishSearchLogger -> useDishSearch (Fuse.js + dishes.json)"]
  Parent --> Drink["DrinkTracker -> estimateDrinkNutrition"]
  Parent --> Feed["MealFeed"]

  Child --> Visuals
  Child --> Feed

  Parent --> Hooks["useMealLogs + useDrinkLogs (Realtime + 7d fetch)"]
  Child --> Hooks
  Hooks --> Supa["src/lib/supabase.ts -> Supabase Postgres & Realtime"]
```

---

## 2. App Entry, Providers & Role-Based Routing

### [`src/main.tsx`](../src/main.tsx) & [`src/App.tsx`](../src/App.tsx)
1. **Bootstrapping**: `main.tsx` loads [`src/styles/tokens.css`](../src/styles/tokens.css) globally and mounts `<App />` inside `React.StrictMode`.
2. **Two Global Context Providers**:
   - `LanguageProvider` (outer) makes `{ lang, t, toggleLang, setLang }` available everywhere—even on loading screens and auth errors.
   - `AuthFamilyProvider` (inner) hydrates the active user session on mount (`loading: true` initially so protected routes don't flash before auth resolves).
3. **Role-Aware `AppRoutes`**:
   - If `loading` is `true`, renders a centered minimal loading screen using `t.appName`.
   - Computes `defaultRoute`: if `session.role === 'child'` → `/family`; if `session` exists (`'parent'`) → `/parent`; otherwise `/`.
   - Protected routes (`/parent` and `/family`) redirect to `/` if `session` is `null`.
   - Note that a `parent` *can* visit `/family` directly ("Parents can always see what their child can see"), whereas `/parent` is intended as the parent logging view and `child` defaults straight to `/family`.

---

## 3. Design Tokens, Accessibility & Motion System

### [`src/styles/tokens.css`](../src/styles/tokens.css) & [`tailwind.config.ts`](../tailwind.config.ts)
Tailwind v4 is loaded via `@import "tailwindcss"; @config "../../tailwind.config.ts";` inside `tokens.css`. Every CSS custom property (`--kh-*`) is mapped into Tailwind utilities under `colors.kh.*`, `fontFamily.*`, `minHeight.tap`, and `minWidth.tap`:

- **Accessibility defaults for parents**:
  - `--kh-min-body-size: 1rem` (`16px` base font on `body`).
  - `--kh-min-tap-target: 2.75rem` (`44px` via `min-h-tap` and `min-w-tap` on buttons and interactive rows).
  - `@media (prefers-reduced-motion: reduce)` disables all custom keyframe animations and transitions for motion-sensitive users.
- **Typography**:
  - Serif headings (`--kh-font-serif`: `'Lora', Georgia, serif`) for traditional warmth (`DishSearchLogger`, `AppShell`).
  - Rounded display font (`--kh-font-display`: `'SF Pro Rounded', 'Nunito', ui-rounded`) for modern tracker numbers and landing headings.
  - Sans body (`--kh-font-sans`: `'Plus Jakarta Sans', 'Noto Sans Devanagari'`) so both Latin and Hindi Devanagari scripts render cleanly.
- **Custom CSS Keyframes (`tokens.css`)**:
  - `.yum-hearing` / `.yum-heard`: Staggered word reveal from `opacity: 0; filter: blur(0.16em); transform: translateY(0.16em)` using `calc(var(--i, 0) * 70ms)` delay.
  - `yumBob`, `yumDrift`, `yumWordSwap`: Gentle floating hero chips, drifting meal cloud bubbles, and crisp word swaps.
  - `springSlideUp` (`.animate-spring-up`): Cubic-bezier spring card entry.
  - `waveSlide` (`.animate-wave-fast` / `.animate-wave-slow`): Seamless `translateX(0) -> translateX(-50%)` loop across a `w-[200%]` SVG wave inside drink containers.
  - `steamRise` (`.animate-steam`) & `barBreath` (`.animate-bar-breath`): Rising chai steam wisps and pulsing macro equalizer bars.

---

## 4. Custom Hooks & Data Layer (`src/lib/`)

Instead of Redux or Zustand, state is split into focused hooks so each concern stays independent and testable.

### 4.1 Supabase Client ([`src/lib/supabase.ts`](../src/lib/supabase.ts))
- Reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (public publishable/anon key only—never a `service_role` key).
- Exports `isSupabaseConfigured` (boolean check ensuring the URL isn't empty or the `.env.example` placeholder).
- Creates the typed `SupabaseClient<Database>` with `persistSession: true` and `autoRefreshToken: true` so parents stay signed in across browser restarts.

### 4.2 Auth & Family Session ([`src/lib/useAuthFamily.ts`](../src/lib/useAuthFamily.ts))
Manages the `FamilySession` (`userId`, `familyId`, `familyName`, `joinCode`, `displayName`, `role`, `email`, `mode: 'supabase' | 'local'`).

- **Dual-Mode Design**: If `.env.local` is missing (`!isSupabaseConfigured`), it transparently falls back to `mode: 'local'` using `localStorage` (`kith_session`, `kith_local_families`) and browser `crypto.getRandomValues` 8-char codes. When `.env.local` is configured, it runs in `'supabase'` mode.
- **Zero-Friction Anonymous Sign-In (`ensureSupabaseUser`)**: Checks `supabase.auth.getUser()`. If no session exists, calls `supabase.auth.signInAnonymously()` automatically—parents never have to invent or type a password to start.
- **Family RPCs**:
  - `createFamily`: Calls `supabase.rpc('create_family_and_profile', ...)` which generates a cryptographically random 8-character code (`ABCDEFGHJKLMNPQRSTUVWXYZ23456789`, omitting ambiguous `0/O/1/I`), creates the family, and upserts the caller's profile.
  - `joinFamily`: Strips non-alphanumerics, uppercases the code, and calls `supabase.rpc('join_family_by_code', ...)`, which enforces the server-side rate limit (5 bad attempts / 15 min) and attaches the user's profile.
- **Session Hydration (`hydrateFromSupabase`)**: Runs on mount and on `supabase.auth.onAuthStateChange`—fetches the user's `profiles` row and `families` row via RLS so returning after a reload or clicking a magic link restores the full session.
- **Account Backup & Recovery**:
  - `linkEmailToAccount(email)` calls `supabase.auth.updateUser({ email })` to attach a recovery email to an existing anonymous parent account without losing their `userId` or family history.
  - `sendMagicLink(email)` calls `supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: window.location.origin } })` so a parent on a new phone can restore their account via email link.

### 4.3 Dish Search ([`src/lib/useDishSearch.ts`](../src/lib/useDishSearch.ts))
- Loads all **1,014 Anuvaad INDB cooked dishes** bundled statically in [`src/data/dishes.json`](../src/data/dishes.json) (instant offline-capable filtering with zero network latency per keystroke).
- Memoizes a `Fuse.js` index once (`useMemo` with empty deps `[]`) weighted across:
  - `nameEn` (`0.7`)
  - `nameHi` (`0.3`)
  - `servingUnit` (`0.1`)
  - `threshold: 0.35`, `ignoreLocation: true`, `minMatchCharLength: 2`, capped at top `12` results.
- Precomputes `quickDishes` from 8 common Indian household staples (`QUICK_PICK_CODES`: Roti, Garam Chai, Idli, Khichdi, Poha, Curd Rice, Daliya, Paneer Parantha) so parents can often log in **2 taps** without even typing.

### 4.4 Meal & Drink State + Realtime Sync ([`src/lib/useMealLogs.ts`](../src/lib/useMealLogs.ts), [`src/lib/useDrinkLogs.ts`](../src/lib/useDrinkLogs.ts))
Both hooks share the exact same resilient architecture:
- **Fetch Window (`weekStartIso`)**: Queries Supabase (`meal_logs` / `drink_logs`) where `family_id = familyId` and `logged_at >= 7 days ago at 00:00`, ordered newest-first.
- **Date Filtering (`meals`, `drinks`)**: Filters `allMeals` / `allDrinks` in memory using `useMemo` + `isSameDay(loggedAt, selectedDate)`—so tapping a different day in the 7-day strip updates rings, macros, and feeds **instantly with zero extra database roundtrips**.
- **Live Cross-Device Sync**:
  - In `supabase` mode: subscribes to `supabase.channel(...)` listening for `postgres_changes` (`event: '*'`) on `public.meal_logs` / `public.drink_logs` with `filter: family_id=eq.${familyId}` and calls `refresh()` on any `INSERT`, `UPDATE`, or `DELETE`.
  - In `local` mode: listens on `BroadcastChannel` + `window.addEventListener('storage', ...)` so two tabs in the same browser still stay synced during offline previews.
- **Derived Hydration Counters (`useDrinkLogs`)**:
  - `hydrationMl` **strictly sums only `'water'` and `'chaas'`** (separating true hydration from caffeinated/sweetened drinks like `'chai'`).
  - `chaiCount` counts how many `'chai'` entries were logged on `selectedDate`.
- **Mutations**:
  - `logMeal` computes scaled estimates (`servingKcal * quantity`, macro rounding to 1 decimal place) and inserts into `meal_logs` with `dish_id` referencing `public.dishes(id)`, plus name snapshots (`dish_name_snapshot`, `dish_name_hi_snapshot`) so feeds remain readable and immutable even if dish names change later.
  - `logDrink` calls `estimateDrinkNutrition(drinkType, amountMl, sugarLevel)` and inserts into `drink_logs`.
  - `deleteMeal` / `deleteDrink` delete by `id` (enforced server-side by RLS `eater_id = auth.uid()`).

### 4.5 Nutrition Estimation Engine ([`src/lib/nutrients.ts`](../src/lib/nutrients.ts))
- **`estimateDrinkNutrition(drinkType, amountMl, sugarLevel)`**:
  - Stores per-100ml baselines (`DRINK_BASE_PER_100ML`) for `water`, `chai`, `milk`, `chaas`, and `juice`, separating **natural/base carbs & sugars** from **`addedSugar`** (`chai`: `3.2g/100ml`, `milk`: `3.0g`, `juice`: `3.5g`).
  - Applies `SUGAR_MULTIPLIER` (`none: 0`, `light: 0.5`, `regular: 1`) to `addedSugar`, adding `extraSugarG * 4` kcal to the drink's calorie estimate.
- **`computeDailyNutrients(meals, drinks)`**:
  - Aggregates 10 daily metrics: `kcal`, `proteinG`, `fatsG`, `carbsG`, `fiberG`, `calciumMg`, `ironMg`, `vitCMg`, `sodiumMg`, `sugarG`.
  - Pulls headline macros directly from each saved `MealLog` snapshot (`estKcal`, `estProteinG`, `estFatG`, `estCarbsG`), and looks up the full dish record in `dishes.json` (by `dishId`, falling back to `dishNameSnapshot`) to enrich fiber, calcium, iron, vitamin C, sodium, and sugar scaled by `meal.quantity`.
  - Adds drink macros, sugar, calcium, vitamin C, and sodium from `drinks`.

### 4.6 Smooth Number Interpolation ([`src/lib/useAnimatedNumber.ts`](../src/lib/useAnimatedNumber.ts))
- Animates any numeric change (calories, water ml, nutrient cards) over `550ms` using `requestAnimationFrame` with an ease-out cubic curve (`1 - (1 - elapsed)^3`), cancelling pending frames on unmount/re-trigger so rapid taps stay smooth without jitter.

### 4.7 Bilingual Dictionary ([`src/lib/useLanguage.ts`](../src/lib/useLanguage.ts) & `src/i18n/`)
-Persists `'en' | 'hi'` in `localStorage` (`kith_lang`) and swaps `translations[lang]` synchronously in React state—switching the entire UI between English and Hindi with **zero page reload** and typed `TranslationDict` guarantees (`src/i18n/types.ts`).

---

## 5. Pages Breakdown (`src/pages/`)

### 5.1 [`src/pages/SignInPage.tsx`](../src/pages/SignInPage.tsx)
Combines the editorial **YumLog-inspired animated showcase** with the **family auth gate**:
- **Color-adapting sticky header**: A `scroll` listener checks `getBoundingClientRect().top` of each section (`coral` hero → `light` cloud/rings → `sunny` parent section → `nori` child section → `light` auth card) and smoothly transitions the frosted header palette.
- **Auth & Join Card (`#auth`)**:
  - Toggles between `mode: 'join'` (join with 8-character code) and `mode: 'create'` (start a new family).
  - Role selector (`parent` vs `child`).
  - Client-side pre-validation (`displayName` required, `joinCode` stripped to alphanumeric and checked for `>= 8` chars, `familyName` required) before invoking `createFamily` or `joinFamily`.
  - Collapsible **"Recover with email"** drawer calling `sendMagicLink(recoverEmail)`.

### 5.2 [`src/pages/ParentHomePage.tsx`](../src/pages/ParentHomePage.tsx)
The parent's main workspace wrapped in `AppShell` and anchored by `FloatingDock`:
- **Shared Top State**: Holds `selectedDate` (defaulting to local midnight today) and `activeTab` (`'today' | 'meals' | 'drink' | 'family' | 'access'`), passing `selectedDate` into `useMealLogs` and `useDrinkLogs`.
- **Tab 1 (`today`)**: Greeting header + link to `/family` preview → `WeekCalendarStrip` → `CalorieRingCard` → `MacroWaveformCards` → 2 pastel bento quick-action tiles (Sky Blue Drink tile + Lime Meals tile) → `MealFeed`.
- **Tab 2 (`meals`)**: `DishSearchLogger` + today's `MealFeed`.
- **Tab 3 (`drink`)**: `DrinkTracker` (hides the top greeting header on this sub-view so the bottle/cup card sits cleanly above the dock) + today's drink-only `MealFeed`.
- **Tab 4 (`family`)**: Parent transparency view showing **the exact same feed the child sees** + a direct button to open `/family`.
- **Tab 5 (`access`)**: Backup & Recovery card reminding the parent of their `joinCode` and providing the inline form to link an email (`linkEmailToAccount`).

### 5.3 [`src/pages/ChildLivePage.tsx`](../src/pages/ChildLivePage.tsx)
The child's remote supportive view at `/family`:
- Displays a `"Listening live"` badge with `Radio` icon, supportive heading (`"Sharma Family — Today's Table"`), and if viewed by a `'parent'`, a `"Back to logging"` button to `/parent`.
- Renders the exact same `WeekCalendarStrip`, `CalorieRingCard`, `MacroWaveformCards`, a gentle blue hydration pill (`hydrationTodayValue` + `chaiCupsToday`), and `MealFeed` **without `onDeleteMeal` / `onDeleteDrink`** so the child view is strictly read-only and non-intrusive.

---

## 6. Component Deep Dive (`src/components/`)

### 6.1 [`src/components/AppShell.tsx`](../src/components/AppShell.tsx)
Shared chrome for `/parent` and `/family`:
- **Always-visible Family Code Pill**: Renders `session.joinCode` in the top header with one-tap `navigator.clipboard.writeText` copy feedback (`Copy` → `Check` for `1.8s`), so a parent never has to hunt for their code.
- **Language Toggle & Leave (`signOut`)**: Works anywhere while signed in.
- **Local Preview Banner**: Appears **only** when `session.mode === 'local'` (i.e., if Supabase env vars aren't set), preventing silent confusion between localStorage and live sync.

### 6.2 [`src/components/TrackerVisuals.tsx`](../src/components/TrackerVisuals.tsx)
Houses the four Dribbble-inspired tracker primitives:
1. **`WeekCalendarStrip`**: Builds 7 `Date` objects spanning `today - 5 days` through `tomorrow`, localized with `toLocaleDateString('hi-IN' | 'en-US')`, with an animated dark pill on the active date.
2. **`CalorieRingCard`**: Renders an animated number (`useAnimatedNumber(totalKcal)`) alongside an 88×88 SVG ring split into 3 rounded-cap arcs (Protein red, Fats amber, Carbs blue). Arc lengths are computed dynamically from caloric contribution (`proteinG * 4`, `fatsG * 9`, `carbsG * 4`, defaulting to balanced `34% / 28% / 38%` when `0`) using `strokeDasharray` and cumulative negative `strokeDashoffset` gaps.
3. **`MacroWaveformCards`**: A **9-nutrient swipeable carousel** grouped into 3 pages of 3 cards (`Macros`: Protein, Fats, Carbs; `Minerals`: Fiber, Calcium, Iron; `Vitamins & More`: Vitamin C, Sodium, Sugar). Uses native CSS `snap-x snap-mandatory overflow-x-auto` for smooth mobile touch swiping, synchronized via `onScroll` with category pill buttons, `< / >` arrows, and pagination dots. Each `NutrientMiniCard` animates its numeric value and renders one of 3 bespoke visuals (`bars`, `spark` SVG area curve, or `sine` dual-wave SVG).
4. **`FloatingDock`**: Fixed bottom glassmorphic pill navigation (`fixed inset-x-0 bottom-4`), expanding the active tab's text label on small screens (`active ? 'inline' : 'hidden sm:inline'`) to stay compact on narrow phones.

### 6.3 [`src/components/DishSearchLogger.tsx`](../src/components/DishSearchLogger.tsx)
Implements the **maximum 3-tap meal logging rule**:
- **Tap 1**: Focus search bar (or scan the 8 `quickDishes` right underneath).
- **Tap 2**: Tap any dish row or quick dish card → replaces the search list **inline** (zero modal pop-ups) with the selected dish confirmation card, pre-filled with `quantity = 1` and `mealSlot = getDefaultMealSlot()` (automatically guessing breakfast `< 11:00`, lunch `< 16:00`, snack `< 19:00`, dinner `>= 19:00`).
- **Tap 3**: Tap Save (`handleSave`) → persists via `onSaveMeal`, clears `selectedDish` and `query`, and shows a `3.2s` green confirmation banner (`role="status"`).
- Optional single-tap adjustments for quantity (`0.5×`, `1×`, `1.5×`, `2×`) and meal slot sit cleanly inside the confirmation card without adding mandatory taps.
- Bilingual display helper (`dishPrimaryName` / `dishSecondaryName`) prioritizes Hindi when `lang === 'hi'` and shows the alternate language as muted secondary text.

### 6.4 [`src/components/DrinkTracker.tsx`](../src/components/DrinkTracker.tsx)
Separates daily water intake from chai/sweet drinks with adaptive visual containers:
- **Adaptive Container**:
  - `water` / `chaas` → Tall graduated water **Bottle** (`250 ml – 2000 ml` marks) whose fill preview rises proportionally toward the `2,000 ml` daily target (`Math.min(DAILY_TARGET_ML, hydrationMl + amountMl)`).
  - `chai` → Ceramic **Chai Cup** (`100 ml – 250 ml` marks) with animated rising steam wisps (`animate-steam`) and warm amber-brown liquid (`#C67D3B`).
  - `milk` / `juice` → **Glass** (`150 ml – 350 ml` marks) tinted cream or citrus orange.
- **Interactive Controls**: Clickable ruler marks on the left, `−50 ml / +50 ml` stepper, container-specific preset pills (`[100, 200, 250, 500]` vs `[100, 150, 200, 250]` vs `[150, 200, 250, 350]`), and—only for `chai`, `milk`, and `juice`—a `SugarLevel` selector (`No sugar`, `Light`, `Regular`) displaying real-time `estimateDrinkNutrition` kcal and grams of sugar before saving.
- **Hydration Progress Pill**: Bottom circular ring tracks **Water + Chaas only** toward `2,000 ml`, while a separate header badge counts `Chai` cups (`t.chaiCupsToday`) so drinking chai never inflates the parent's water goal.

### 6.5 [`src/components/MealFeed.tsx`](../src/components/MealFeed.tsx)
Unified, calm timeline for both `/parent` and `/family`:
- Maps `meals` into cards showing supportive wording (`t.supportiveLine(meal.eaterName, slotLabel)` e.g. `"Maa had lunch"`), dish title (Hindi or English snapshot), time + portion + `~kcal`, and 3 colored macro rows (`Protein`, `Fats`, `Carbs`).
- Maps `drinks` into hydration cards (distinct `Coffee` warm badge for `chai` vs `Droplets` blue badge for others), including sugar level + `~sugarG` + `~kcal` when applicable.
- **Owner-only Delete**: Delete buttons render *only* when both `onDeleteMeal`/`onDeleteDrink` is passed **and** `currentUserId === item.eaterId`, matching the database RLS rule.

### 6.6 [`src/components/LandingShowcase.tsx`](../src/components/LandingShowcase.tsx)
Interactive YumLog-inspired landing page visuals (no external animation library needed):
- `SpokenReveal`: Uses `IntersectionObserver` (`threshold: 0.2`) to trigger `.yum-heard` once on scroll-in, revealing each word with staggered CSS `--i` delays.
- `HeroPhoneShowcase`: Cycles every `3.2s` (or immediately when clicking one of 3 bobbing chips), driving `useAnimatedNumber` on calories/water and CSS width/dash transitions on the SVG calorie ring and macro bars.
- `InteractiveMealCloud`: Tracks `onPointerMove` relative to each pill's center (`getBoundingClientRect` + `Math.hypot`), repelling nearby bubbles within `140px` radius up to `20px` smoothly via GPU `transform`.
- `InteractivePlatesSection`: Translates a horizontal plate strip (`translateX(calc(50% - (activeIdx * 176 + 88)px))`) with a spring curve (`cubic-bezier(0.34, 1.35, 0.64, 1)`), sweeping SVG macro arcs on the centered plate and syncing animated macro numbers below.
- `ParentSequenceTheater` & `ChildSequenceTheater`: `IntersectionObserver`-gated intervals (`1.7s` / `1.6s`) that reset cleanly when scrolled out of view so the 3-step demo always replays on arrival.

### 6.7 UI Primitives ([`Button.tsx`](../src/components/ui/Button.tsx), [`Card.tsx`](../src/components/ui/Card.tsx), [`Input.tsx`](../src/components/ui/Input.tsx))
Minimal Tailwind wrappers (`clsx` + `tailwind-merge` via `cn`) enforcing `min-h-tap` (`44px`), `16px+` text (`text-base`), high-contrast focus outlines (`focus-visible:outline-2`), and consistent borders/radii (`rounded-xl` / `rounded-2xl`).

---

## 7. Interview Cheat Sheet: Technical Challenges & Answers

1. **"Why did you bundle `dishes.json` in the frontend if you also seeded `public.dishes` in Postgres?"**
   - *Answer*: Parents shouldn't wait on a network roundtrip per keystroke while typing Hindi/English dish names on mobile data. Bundling `1,014` Anuvaad INDB dishes locally lets `Fuse.js` return weighted bilingual fuzzy matches in `<5ms` offline or on weak Wi-Fi, while seeding the exact same IDs in `public.dishes` enforces relational foreign-key integrity (`meal_logs.dish_id -> dishes.id`) when saving to Supabase.

2. **"How did you handle state management and real-time sync without Redux?"**
   - *Answer*: Since all domain state maps cleanly to two authenticated contexts (`LanguageProvider`, `AuthFamilyProvider`) and family-scoped server collections (`useMealLogs`, `useDrinkLogs`), custom React hooks avoid Redux boilerplate. Realtime updates work by subscribing a Postgres Changes channel filtered by `family_id=eq.${familyId}`, which triggers a lightweight refresh whenever the parent inserts or deletes a meal/drink—so the child's phone updates automatically without polling or refreshing.

3. **"How do you prevent client-side nutrition or UI bugs when a parent logs or edits offline/across timezones?"**
   - *Answer*: We fetch a 7-day rolling window (`weekStartIso`) from Supabase once and filter by local calendar day (`isSameDay`) in `useMemo`, making date switching instant. We snapshot the dish name and estimated macros on `meal_logs` at save time so historical logs never shift retroactively, and look up extra micronutrients (calcium, iron, vitamin C, fiber) cleanly from `dishes.json` in `computeDailyNutrients`.

4. **"Why separate Chai and Water in `DrinkTracker`?"**
   - *Answer*: Treating chai as "hydration" misleads parents into hitting a 2,000 ml water target via sweetened tea. `DrinkTracker` swaps container shape, presets, and ruler scale by drink type (`Bottle` for Water/Chaas vs `Chai Cup` vs `Glass`), exposes a `No sugar / Light / Regular` modifier (`estimateDrinkNutrition` scales added sugar vs intrinsic milk/juice sugars), and computes `hydrationMl` strictly from `water + chaas` while displaying `chaiCount` separately.

5. **"How did you keep animations fluid without bloating the bundle with Framer Motion or Lottie?"**
   - *Answer*: Every animation uses native browser primitives: CSS `@keyframes` + GPU `transform`/`filter` transitions in `tokens.css`, `IntersectionObserver` for scroll-triggered reveals, native CSS scroll-snap (`snap-x snap-mandatory`) for the 9-nutrient carousel, SVG `stroke-dasharray` math for rings, and a 32-line `requestAnimationFrame` hook (`useAnimatedNumber`) for numeric counters—all respecting `prefers-reduced-motion`.
