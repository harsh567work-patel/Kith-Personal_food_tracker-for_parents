export interface TranslationDict {
  appName: string;
  tagline: string;
  langToggleLabel: string;
  localPreviewBadge: string;
  localPreviewHint: string;
  liveSyncBadge: string;
  signOut: string;
  familyCodeLabel: string;
  copyCode: string;
  codeCopied: string;

  // YumLog-inspired Landing + Sign-in
  navHowItWorks: string;
  navRings: string;
  navJoin: string;
  landingHeroHeadline: string;
  landingHeroSub: string;
  landingHeroCta: string;
  landingHeroNote: string;
  landingChip1: string;
  landingChip2: string;
  landingChip3: string;
  landingPhoneTop: string;
  landingPhoneDish: string;
  landingPhoneKcal: string;
  landingPhoneWater: string;

  // 4-column hero facts bar
  fact1Title: string;
  fact1Sub: string;
  fact2Title: string;
  fact2Sub: string;
  fact3Title: string;
  fact3Sub: string;
  fact4Title: string;
  fact4Sub: string;

  // Interactive Bubble Cloud section
  cloudWho: string;
  cloudQuote: string;
  cloudSub: string;
  cloudBubbles: string[];

  // Interactive Food-Ring Carousel section
  ringsHeadingPrefix: string;
  ringsHeadingSuffix: string;
  ringsSub: string;
  ringsTapHint: string;
  ringsItems: {
    id: string;
    word: string;
    dish: string;
    kcal: number;
    protein: number;
    carbs: number;
    fat: number;
    serving: string;
  }[];

  // Sunny + Nori Story Blocks + Live Sequence Labels
  landingYellowWho: string;
  landingYellowQuote: string;
  landingYellowSub: string;
  seqParentStep1: string;
  seqParentStep2: string;
  seqParentStep3: string;
  landingBubbleParent: string;
  landingBubbleChild: string;
  landingNoriWho: string;
  landingNoriQuote: string;
  landingNoriSub: string;
  seqChildTime1: string;
  seqChildTime2: string;
  seqChildTime3: string;
  landingNoriCard1: string;
  landingNoriCard2: string;
  landingNoriCard3: string;

  landingSampleBadge: string;
  landingPlateLabel: string;
  signInHeading: string;
  signInSubheading: string;
  tabJoinFamily: string;
  tabCreateFamily: string;
  roleLabel: string;
  roleParent: string;
  roleParentHint: string;
  roleChild: string;
  roleChildHint: string;
  yourNameLabel: string;
  yourNamePlaceholder: string;
  familyNameLabel: string;
  familyNamePlaceholder: string;
  joinCodeInputLabel: string;
  joinCodePlaceholder: string;
  joinSubmit: string;
  createSubmit: string;
  joining: string;
  errorNameRequired: string;
  errorCodeRequired: string;
  errorFamilyNameRequired: string;
  recoverToggleLabel: string;
  recoverHeading: string;
  recoverHint: string;
  emailLabel: string;
  emailPlaceholder: string;
  sendSignInLink: string;
  magicLinkSent: string;
  errorEmailRequired: string;

  // Account safety / join-code backup card
  backupCardTitle: string;
  backupCardSubtitle: (code: string) => string;
  backupEmailLinked: (email: string) => string;
  backupLinkButton: string;
  backupLinkSuccess: string;

  // Dribbble 27902281 Main Tracker
  greetingGoodMorning: string;
  greetingGoodAfternoon: string;
  greetingGoodEvening: string;
  caloriesEstimateTitle: string;
  macroProtein: string;
  macroFats: string;
  macroCarbs: string;
  macroFiber: string;
  macroCalcium: string;
  macroIron: string;
  macroVitC: string;
  macroSodium: string;
  macroSugar: string;
  macroUnitGm: string;
  macroUnitMg: string;
  nutrientsSwipeHint: string;
  nutrientsPageMacros: string;
  nutrientsPageMinerals: string;
  nutrientsPageVitamins: string;
  todayMealsHeading: string;
  todayDrinksHeading: string;
  quickBentoHydration: string;
  quickBentoMeals: string;
  quickBentoFamily: string;
  hydrationTodayValue: (ml: number) => string;
  hydrationGoalNote: string;
  tapToLogDish: string;
  tapToLogDrink: string;

  // Floating Dock Tabs
  navTracker: string;
  navLogDish: string;
  navDrink: string;
  navFamily: string;
  navAccess: string;

  // Meal logging (3-tap flow)
  greetingParent: (name: string) => string;
  todayLabel: string;
  logMealHeading: string;
  searchPlaceholder: string;
  quickDishesLabel: string;
  clearSearch: string;
  noDishesFound: string;
  selectedDishHeading: string;
  changeDish: string;
  quantityLabel: string;
  mealSlotLabel: string;
  saveMealButton: string;
  savingMeal: string;
  mealSavedBanner: string;
  removeMeal: string;

  // Meal slots
  slotBreakfast: string;
  slotLunch: string;
  slotSnack: string;
  slotDinner: string;

  // Drink Tracker (Image 2 + Separate Chai/Glass Containers + Sugar Level)
  drinkTrackerTitle: string;
  drinkTrackerSub: string;
  drinkTypeWater: string;
  drinkTypeChai: string;
  drinkTypeMilk: string;
  drinkTypeChaas: string;
  drinkTypeJuice: string;
  drinkAmountUnit: string;
  drinkSugarLabel: string;
  sugarNone: string;
  sugarLight: string;
  sugarRegular: string;
  drinkEstimatePreview: (kcal: number, sugarG: number) => string;
  drinkSeparateHydrationNote: string;
  chaiCupsToday: (count: number) => string;
  drinkSaveButton: string;
  drinkSavedBanner: string;
  drinkLoggedLine: (eaterName: string, drinkLabel: string, ml: number) => string;
  drinkDailyGoalLabel: string;
  drinkDailyTargetValue: string;
  drinkEmptyToday: string;

  // Nutrition estimates
  estimateBadge: string;
  estimateFootnote: string;
  kcalUnit: string;
  proteinShort: string;
  carbsShort: string;
  fatShort: string;

  // Transparency & Child Live View
  parentTransparencyHeading: string;
  parentTransparencySubheading: string;
  openChildPreview: string;
  backToLogging: string;
  childViewHeading: (familyName: string) => string;
  childViewSubheading: string;
  liveIndicator: string;
  noMealsTodayParent: string;
  noMealsTodayChild: string;
  supportiveLine: (eaterName: string, slotLabel: string) => string;
  dailyTotalsLabel: string;
  mealsLoggedCount: (count: number) => string;
  sourceAttribution: string;
}
