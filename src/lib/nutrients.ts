import rawDishes from '../data/dishes.json';
import type { Dish, DrinkLog, DrinkType, MealLog, SugarLevel } from './database.types';

const dishesById = new Map<string, Dish>(
  (rawDishes as Dish[]).map((d) => [d.id, d]),
);
const dishesByName = new Map<string, Dish>(
  (rawDishes as Dish[]).map((d) => [d.nameEn.toLowerCase(), d]),
);

const DRINK_BASE_PER_100ML: Record<
  DrinkType,
  {
    kcal: number;
    protein: number;
    fat: number;
    baseCarbs: number;
    baseSugar: number;
    addedSugar: number;
    calcium: number;
    vitC: number;
    sodium: number;
  }
> = {
  water: { kcal: 0, protein: 0, fat: 0, baseCarbs: 0, baseSugar: 0, addedSugar: 0, calcium: 2, vitC: 0, sodium: 2 },
  chai: { kcal: 10, protein: 0.5, fat: 0.7, baseCarbs: 0.8, baseSugar: 0.6, addedSugar: 3.2, calcium: 20, vitC: 0.3, sodium: 5 },
  milk: { kcal: 62, protein: 3.2, fat: 3.5, baseCarbs: 4.8, baseSugar: 4.8, addedSugar: 3.0, calcium: 120, vitC: 1, sodium: 45 },
  chaas: { kcal: 20, protein: 1.2, fat: 0.6, baseCarbs: 2.0, baseSugar: 1.8, addedSugar: 0, calcium: 48, vitC: 0.5, sodium: 110 },
  juice: { kcal: 40, protein: 0.4, fat: 0.1, baseCarbs: 9.0, baseSugar: 7.5, addedSugar: 3.5, calcium: 8, vitC: 28, sodium: 4 },
};

const SUGAR_MULTIPLIER: Record<SugarLevel, number> = {
  none: 0,
  light: 0.5,
  regular: 1,
};

export function estimateDrinkNutrition(
  drinkType: DrinkType,
  amountMl: number,
  sugarLevel: SugarLevel = 'regular',
): { kcal: number; sugarG: number; carbsG: number; proteinG: number; fatG: number } {
  const factor = amountMl / 100;
  const base = DRINK_BASE_PER_100ML[drinkType];
  const sugarMult = SUGAR_MULTIPLIER[sugarLevel];
  const extraSugarG = base.addedSugar * sugarMult * factor;
  const totalSugarG = (base.baseSugar * factor) + extraSugarG;
  const totalCarbsG = (base.baseCarbs * factor) + extraSugarG;
  const kcal = Math.round(base.kcal * factor + extraSugarG * 4);
  const r1 = (n: number) => Math.round(n * 10) / 10;

  return {
    kcal,
    sugarG: r1(totalSugarG),
    carbsG: r1(totalCarbsG),
    proteinG: r1(base.protein * factor),
    fatG: r1(base.fat * factor),
  };
}

export interface DailyNutrients {
  kcal: number;
  proteinG: number;
  fatsG: number;
  carbsG: number;
  fiberG: number;
  calciumMg: number;
  ironMg: number;
  vitCMg: number;
  sodiumMg: number;
  sugarG: number;
}

export function computeDailyNutrients(meals: MealLog[], drinks: DrinkLog[]): DailyNutrients {
  let kcal = 0;
  let proteinG = 0;
  let fatsG = 0;
  let carbsG = 0;
  let fiberG = 0;
  let calciumMg = 0;
  let ironMg = 0;
  let vitCMg = 0;
  let sodiumMg = 0;
  let sugarG = 0;

  for (const meal of meals) {
    kcal += meal.estKcal;
    proteinG += meal.estProteinG;
    fatsG += meal.estFatG;
    carbsG += meal.estCarbsG;

    const dish =
      (meal.dishId ? dishesById.get(meal.dishId) : undefined) ??
      dishesByName.get(meal.dishNameSnapshot.toLowerCase());

    if (dish) {
      fiberG += dish.servingFiberG * meal.quantity;
      calciumMg += dish.servingCalciumMg * meal.quantity;
      ironMg += dish.servingIronMg * meal.quantity;
      vitCMg += dish.servingVitCMg * meal.quantity;
      sodiumMg += dish.servingSodiumMg * meal.quantity;
      sugarG += dish.servingSugarG * meal.quantity;
    }
  }

  for (const drink of drinks) {
    const est = estimateDrinkNutrition(
      drink.drinkType,
      drink.amountMl,
      drink.sugarLevel ?? 'regular',
    );
    const factor = drink.amountMl / 100;
    const base = DRINK_BASE_PER_100ML[drink.drinkType];

    kcal += drink.estKcal || est.kcal;
    proteinG += est.proteinG;
    fatsG += est.fatG;
    carbsG += est.carbsG;
    sugarG += est.sugarG;
    calciumMg += base.calcium * factor;
    vitCMg += base.vitC * factor;
    sodiumMg += base.sodium * factor;
  }

  const r1 = (n: number) => Math.round(n * 10) / 10;

  return {
    kcal: Math.round(kcal),
    proteinG: r1(proteinG),
    fatsG: r1(fatsG),
    carbsG: r1(carbsG),
    fiberG: r1(fiberG),
    calciumMg: Math.round(calciumMg),
    ironMg: r1(ironMg),
    vitCMg: r1(vitCMg),
    sodiumMg: Math.round(sodiumMg),
    sugarG: r1(sugarG),
  };
}
