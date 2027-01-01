export type UserRole = 'parent' | 'child';
export type MealSlot = 'breakfast' | 'lunch' | 'snack' | 'dinner';
export type DrinkType = 'water' | 'chai' | 'milk' | 'chaas' | 'juice';
export type SugarLevel = 'none' | 'light' | 'regular';

export interface Dish {
  id: string;
  foodCode: string;
  nameEn: string;
  nameHi: string;
  groupName: string;
  servingUnit: string;
  servingKcal: number;
  servingProteinG: number;
  servingCarbsG: number;
  servingFatG: number;
  servingFiberG: number;
  servingSugarG: number;
  servingCalciumMg: number;
  servingIronMg: number;
  servingSodiumMg: number;
  servingVitCMg: number;
  per100Kcal: number;
  source: string;
  isCooked: boolean;
}

export interface MealLog {
  id: string;
  familyId: string;
  eaterId: string;
  eaterName: string;
  dishId: string | null;
  dishNameSnapshot: string;
  dishNameHiSnapshot: string;
  mealSlot: MealSlot;
  servingUnit: string;
  quantity: number;
  estKcal: number;
  estProteinG: number;
  estCarbsG: number;
  estFatG: number;
  loggedAt: string;
}

export interface DrinkLog {
  id: string;
  familyId: string;
  eaterId: string;
  eaterName: string;
  drinkType: DrinkType;
  amountMl: number;
  sugarLevel: SugarLevel;
  estKcal: number;
  loggedAt: string;
}

export interface FamilySession {
  userId: string;
  familyId: string;
  familyName: string;
  joinCode: string;
  displayName: string;
  role: UserRole;
  email: string | null;
  mode: 'supabase' | 'local';
}

export interface Database {
  public: {
    Tables: {
      families: {
        Row: {
          id: string;
          join_code: string;
          name: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          join_code: string;
          name: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          join_code?: string;
          name?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          family_id: string;
          display_name: string;
          role: UserRole;
          preferred_lang: 'en' | 'hi';
          created_at: string;
        };
        Insert: {
          id: string;
          family_id: string;
          display_name: string;
          role: UserRole;
          preferred_lang?: 'en' | 'hi';
          created_at?: string;
        };
        Update: {
          id?: string;
          family_id?: string;
          display_name?: string;
          role?: UserRole;
          preferred_lang?: 'en' | 'hi';
          created_at?: string;
        };
        Relationships: [];
      };
      dishes: {
        Row: {
          id: string;
          food_code: string;
          name_en: string;
          name_hi: string;
          group_name: string;
          serving_unit: string;
          serving_kcal: number;
          serving_protein_g: number;
          serving_carbs_g: number;
          serving_fat_g: number;
          serving_fiber_g: number;
          per100_kcal: number;
          source: string;
          is_cooked: boolean;
        };
        Insert: {
          id: string;
          food_code: string;
          name_en: string;
          name_hi?: string;
          group_name?: string;
          serving_unit?: string;
          serving_kcal?: number;
          serving_protein_g?: number;
          serving_carbs_g?: number;
          serving_fat_g?: number;
          serving_fiber_g?: number;
          per100_kcal?: number;
          source?: string;
          is_cooked?: boolean;
        };
        Update: {
          id?: string;
          food_code?: string;
          name_en?: string;
          name_hi?: string;
          group_name?: string;
          serving_unit?: string;
          serving_kcal?: number;
          serving_protein_g?: number;
          serving_carbs_g?: number;
          serving_fat_g?: number;
          serving_fiber_g?: number;
          per100_kcal?: number;
          source?: string;
          is_cooked?: boolean;
        };
        Relationships: [];
      };
      meal_logs: {
        Row: {
          id: string;
          family_id: string;
          eater_id: string;
          eater_name: string;
          dish_id: string | null;
          dish_name_snapshot: string;
          dish_name_hi_snapshot: string;
          meal_slot: MealSlot;
          serving_unit: string;
          quantity: number;
          est_kcal: number;
          est_protein_g: number;
          est_carbs_g: number;
          est_fat_g: number;
          logged_at: string;
        };
        Insert: {
          id?: string;
          family_id: string;
          eater_id: string;
          eater_name: string;
          dish_id?: string | null;
          dish_name_snapshot: string;
          dish_name_hi_snapshot?: string;
          meal_slot: MealSlot;
          serving_unit: string;
          quantity: number;
          est_kcal: number;
          est_protein_g: number;
          est_carbs_g: number;
          est_fat_g: number;
          logged_at?: string;
        };
        Update: {
          id?: string;
          family_id?: string;
          eater_id?: string;
          eater_name?: string;
          dish_id?: string | null;
          dish_name_snapshot?: string;
          dish_name_hi_snapshot?: string;
          meal_slot?: MealSlot;
          serving_unit?: string;
          quantity?: number;
          est_kcal?: number;
          est_protein_g?: number;
          est_carbs_g?: number;
          est_fat_g?: number;
          logged_at?: string;
        };
        Relationships: [];
      };
      drink_logs: {
        Row: {
          id: string;
          family_id: string;
          eater_id: string;
          eater_name: string;
          drink_type: DrinkType;
          amount_ml: number;
          sugar_level: SugarLevel;
          est_kcal: number;
          logged_at: string;
        };
        Insert: {
          id?: string;
          family_id: string;
          eater_id: string;
          eater_name: string;
          drink_type: DrinkType;
          amount_ml: number;
          sugar_level?: SugarLevel;
          est_kcal?: number;
          logged_at?: string;
        };
        Update: {
          id?: string;
          family_id?: string;
          eater_id?: string;
          eater_name?: string;
          drink_type?: DrinkType;
          amount_ml?: number;
          sugar_level?: SugarLevel;
          est_kcal?: number;
          logged_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      create_family_and_profile: {
        Args: {
          p_family_name: string;
          p_display_name: string;
          p_role: UserRole;
          p_lang?: 'en' | 'hi';
        };
        Returns: {
          family_id: string;
          join_code: string;
          family_name: string;
        }[];
      };
      join_family_by_code: {
        Args: {
          p_join_code: string;
          p_display_name: string;
          p_role: UserRole;
          p_lang?: 'en' | 'hi';
        };
        Returns: {
          family_id: string;
          join_code: string;
          family_name: string;
        }[];
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
