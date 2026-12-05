import type { Macros } from "@/lib/macros";
import type { RecipeCategory } from "@/lib/recipe-categories";
import type { MealType } from "@/lib/types";

/** Профиль устройства: одно приложение = один человек. */
export type Profile = {
  id: "me";
  name: string;
  createdAt: number;
  goal: Macros;
  goalWeight?: number | null;
};

export type ProductSource = "custom" | "off" | "seed";

export type Product = {
  id: string;
  name: string;
  brand: string | null;
  barcode: string | null;
  kcal100: number;
  protein100: number;
  fat100: number;
  carbs100: number;
  source: ProductSource;
  offId: string | null;
  isBasic: boolean;
  createdAt: number;
  updatedAt: number;
};

export type RecipeIngredient = {
  id: string;
  productId: string | null;
  name: string;
  grams: number;
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
  position: number;
};

export type RecipeTag = {
  id: string;
  name: string;
  color: string;
};

export type Recipe = {
  id: string;
  title: string;
  description: string | null;
  /** Личный комментарий, виден при открытии рецепта. */
  comment?: string | null;
  category?: RecipeCategory | null;
  videoUrl: string | null;
  servings: number;
  cookTimeMin: number | null;
  totalGrams: number;
  totalKcal: number;
  totalProtein: number;
  totalFat: number;
  totalCarbs: number;
  createdAt: number;
  updatedAt: number;
  ingredients: RecipeIngredient[];
  tags: RecipeTag[];
};

export type DiaryEntry = {
  id: string;
  date: string;
  meal: MealType;
  recipeId: string | null;
  productId: string | null;
  title: string;
  servings: number;
  grams: number | null;
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
  createdAt: number;
};

export type DayNote = {
  date: string;
  day: string;
  meals: Partial<Record<MealType, string>>;
  updatedAt: number;
};

export type WeightEntry = {
  id: string;
  date: string;
  kg: number;
  note: string | null;
  createdAt: number;
  updatedAt: number;
};

export type WorkoutType = "strength" | "cardio" | "mobility" | "walk" | "other";

export type Workout = {
  id: string;
  date: string;
  type: WorkoutType;
  name: string;
  durationMin: number;
  kcal: number;
  note: string | null;
  createdAt: number;
  updatedAt: number;
};

export type MetaRow = {
  key: string;
  value: unknown;
};

export type BackupFile = {
  app: "kitchen-local";
  version: 1 | 2;
  exportedAt: string;
  profile: Profile | null;
  products: Product[];
  recipes: Recipe[];
  diary: DiaryEntry[];
  notes?: DayNote[];
  weights?: WeightEntry[];
  workouts?: Workout[];
};

export type RecipeShareFile = {
  app: "kitchen-local";
  kind: "recipe";
  version: 1;
  exportedAt: string;
  recipe: Recipe;
};

export function isMacros(value: unknown): value is Macros {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return ["kcal", "protein", "fat", "carbs"].every((key) => typeof item[key] === "number");
}
