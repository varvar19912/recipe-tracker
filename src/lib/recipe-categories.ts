export type RecipeCategory = "sweet" | "salty" | "sour" | "spicy" | "neutral";

/** Категории вкуса для фильтра и сортировки рецептов. */
export const RECIPE_CATEGORIES: {
  value: RecipeCategory;
  label: string;
  className: string;
}[] = [
  { value: "sweet", label: "Сладкое", className: "bg-carbs-soft text-carbs-ink" },
  { value: "salty", label: "Солёное", className: "bg-protein-soft text-protein-ink" },
  { value: "sour", label: "Кислое", className: "bg-fat-soft text-fat-ink" },
  { value: "spicy", label: "Острое", className: "bg-emerald-50 text-emerald-800" },
  { value: "neutral", label: "Нейтральное", className: "bg-stone-100 text-stone-600" },
];

export function isRecipeCategory(value: unknown): value is RecipeCategory {
  return RECIPE_CATEGORIES.some((item) => item.value === value);
}

export function recipeCategory(value: string | null | undefined) {
  return RECIPE_CATEGORIES.find((item) => item.value === value) ?? null;
}

/** Числовой порядок категорий — для сортировки списка рецептов. */
export function categoryOrder(value: string | null | undefined) {
  const index = RECIPE_CATEGORIES.findIndex((item) => item.value === value);
  return index === -1 ? RECIPE_CATEGORIES.length : index;
}
