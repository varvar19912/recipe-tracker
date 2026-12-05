import type { RecipeCategory } from "@/lib/recipe-categories";

export type IngredientInput = {
  productId?: string | null;
  name: string;
  grams: number;
  kcal100: number;
  protein100: number;
  fat100: number;
  carbs100: number;
};

export type RecipeInput = {
  title: string;
  description?: string;
  /** Личный комментарий к рецепту. */
  comment?: string;
  category?: RecipeCategory | null;
  videoUrl?: string;
  servings: number;
  cookTimeMin?: number | null;
  tags: string[];
  ingredients: IngredientInput[];
};

export type ProductInput = {
  name: string;
  brand?: string;
  kcal100: number;
  protein100: number;
  fat100: number;
  carbs100: number;
  barcode?: string;
};

export type MealType = "breakfast" | "lunch" | "dinner" | "snack";

export const MEALS: { value: MealType; label: string; short: string }[] = [
  { value: "breakfast", label: "Завтрак", short: "Завтр." },
  { value: "lunch", label: "Обед", short: "Обед" },
  { value: "dinner", label: "Ужин", short: "Ужин" },
  { value: "snack", label: "Перекус", short: "Перекус" },
];

export function mealLabel(value: string) {
  return MEALS.find((meal) => meal.value === value)?.label ?? "Приём пищи";
}
