import { clamp } from "@/lib/utils";
import type { Macros } from "@/lib/macros";

export type Remaining = Macros;

export type RecipeCandidate = {
  id: string;
  title: string;
  perServing: Macros;
  servingGrams: number;
  videoUrl?: string | null;
  description?: string | null;
  tags?: string[];
};

export type ProductCandidate = {
  id: string;
  name: string;
  brand?: string | null;
  per100: Macros;
  isBasic: boolean;
};

export type SuggestionItem = {
  kind: "recipe" | "product";
  id: string;
  title: string;
  grams?: number;
  servings?: number;
  macros: Macros;
};

export type Suggestion = {
  key: string;
  kind: "recipe" | "product" | "combo";
  title: string;
  items: SuggestionItem[];
  macros: Macros;
  remainingAfter: Macros;
  score: number;
  videoUrl?: string | null;
};

const WEIGHTS: Record<keyof Macros, number> = {
  kcal: 1,
  protein: 1.8,
  fat: 0.8,
  carbs: 0.8,
};

const FLOORS: Record<keyof Macros, number> = {
  kcal: 150,
  protein: 10,
  fat: 5,
  carbs: 15,
};

function scale(macros: Macros, factor: number): Macros {
  return {
    kcal: macros.kcal * factor,
    protein: macros.protein * factor,
    fat: macros.fat * factor,
    carbs: macros.carbs * factor,
  };
}

function add(a: Macros, b: Macros): Macros {
  return {
    kcal: a.kcal + b.kcal,
    protein: a.protein + b.protein,
    fat: a.fat + b.fat,
    carbs: a.carbs + b.carbs,
  };
}

function subtract(a: Macros, b: Macros): Macros {
  return {
    kcal: a.kcal - b.kcal,
    protein: a.protein - b.protein,
    fat: a.fat - b.fat,
    carbs: a.carbs - b.carbs,
  };
}

/**
 * Масштаб порции по методу наименьших квадратов с весами по нутриентам.
 * Для продукта масштаб = граммы / 100, для рецепта — число порций.
 */
function fitScale(per: Macros, remaining: Macros, min: number, max: number) {
  let numerator = 0;
  let denominator = 0;

  (Object.keys(WEIGHTS) as (keyof Macros)[]).forEach((key) => {
    const weight = WEIGHTS[key];
    const perValue = per[key];
    numerator += weight * perValue * remaining[key];
    denominator += weight * perValue * perValue;
  });

  if (denominator <= 0) return min;
  return clamp(numerator / denominator, min, max);
}

function distance(candidate: Macros, remaining: Macros) {
  let total = 0;
  (Object.keys(WEIGHTS) as (keyof Macros)[]).forEach((key) => {
    const reference = Math.max(remaining[key], FLOORS[key], 0.001);
    total += (WEIGHTS[key] * Math.abs(remaining[key] - candidate[key])) / reference;
  });
  return total;
}

function roundGrams(grams: number) {
  return Math.max(5, Math.round(grams / 5) * 5);
}

function roundServings(servings: number) {
  return Math.round(servings * 2) / 2;
}

function makeProductItem(product: ProductCandidate, grams: number): SuggestionItem {
  return {
    kind: "product",
    id: product.id,
    title: product.name,
    grams,
    macros: scale(product.per100, grams / 100),
  };
}

function makeRecipeItem(recipe: RecipeCandidate, servings: number): SuggestionItem {
  return {
    kind: "recipe",
    id: recipe.id,
    title: recipe.title,
    servings,
    grams: Math.round(recipe.servingGrams * servings),
    macros: scale(recipe.perServing, servings),
  };
}

export function buildSuggestions(
  remaining: Remaining,
  recipes: RecipeCandidate[],
  products: ProductCandidate[],
  limit = 6,
): Suggestion[] {
  if (remaining.kcal <= 20 && remaining.protein <= 5) return [];

  const result: Suggestion[] = [];
  const seen = new Set<string>();

  // 1. Отдельные рецепты: подбираем число порций.
  for (const recipe of recipes) {
    if (recipe.perServing.kcal <= 0) continue;
    const servings = roundServings(fitScale(recipe.perServing, remaining, 0.5, 2.5));
    const item = makeRecipeItem(recipe, servings);
    result.push({
      key: `recipe:${recipe.id}:${servings}`,
      kind: "recipe",
      title: recipe.title,
      items: [item],
      macros: item.macros,
      remainingAfter: subtract(remaining, item.macros),
      score: distance(item.macros, remaining),
      videoUrl: recipe.videoUrl,
    });
  }

  // 2. Отдельные продукты: подбираем граммовку.
  for (const product of products) {
    if (product.per100.kcal <= 0) continue;
    const idealGrams = fitScale(product.per100, remaining, 0.1, 5) * 100;
    const grams = roundGrams(clamp(idealGrams, 10, 500));
    const item = makeProductItem(product, grams);
    result.push({
      key: `product:${product.id}:${grams}`,
      kind: "product",
      title: product.name,
      items: [item],
      macros: item.macros,
      remainingAfter: subtract(remaining, item.macros),
      score: distance(item.macros, remaining),
    });
  }

  // 3. Комбинации «рецепт + продукт» — точнее добивают остаток.
  const topRecipes = [...result]
    .filter((item) => item.kind === "recipe")
    .sort((a, b) => a.score - b.score)
    .slice(0, 8);
  const topProducts = [...result]
    .filter((item) => item.kind === "product")
    .sort((a, b) => a.score - b.score)
    .slice(0, 8);

  for (const recipeSuggestion of topRecipes) {
    const recipeItem = recipeSuggestion.items[0];
    const recipe = recipes.find((item) => item.id === recipeItem.id);
    if (!recipe) continue;

    const afterRecipe = subtract(remaining, recipeItem.macros);
    if (afterRecipe.kcal < 50) continue;

    for (const productSuggestion of topProducts) {
      const product = products.find((item) => item.id === productSuggestion.items[0]?.id);
      if (!product) continue;

      const idealGrams = fitScale(product.per100, afterRecipe, 0.05, 3) * 100;
      const grams = roundGrams(clamp(idealGrams, 10, 350));
      const productItem = makeProductItem(product, grams);
      const macros = add(recipeItem.macros, productItem.macros);

      result.push({
        key: `combo:${recipe.id}:${recipeItem.servings}:${product.id}:${grams}`,
        kind: "combo",
        title: `${recipe.title} + ${product.name.toLowerCase()}`,
        items: [recipeItem, productItem],
        macros,
        remainingAfter: subtract(remaining, macros),
        score: distance(macros, remaining),
        videoUrl: recipe.videoUrl,
      });
    }
  }

  return result
    .sort((a, b) => a.score - b.score)
    .filter((suggestion) => {
      if (seen.has(suggestion.key)) return false;
      seen.add(suggestion.key);
      return true;
    })
    .slice(0, limit);
}
