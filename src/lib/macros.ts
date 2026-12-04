import { round } from "@/lib/utils";

export type Macros = {
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
};

export type MacroPer100 = Macros;

export const EMPTY_MACROS: Macros = { kcal: 0, protein: 0, fat: 0, carbs: 0 };

/** Пересчёт «на 100 г» в граммовку. */
export function macrosForGrams(per100: MacroPer100, grams: number): Macros {
  const k = grams / 100;
  return {
    kcal: per100.kcal * k,
    protein: per100.protein * k,
    fat: per100.fat * k,
    carbs: per100.carbs * k,
  };
}

/** Сумма КБЖУ по списку. */
export function sumMacros(items: Macros[]): Macros {
  return items.reduce<Macros>(
    (acc, item) => ({
      kcal: acc.kcal + item.kcal,
      protein: acc.protein + item.protein,
      fat: acc.fat + item.fat,
      carbs: acc.carbs + item.carbs,
    }),
    { ...EMPTY_MACROS },
  );
}

export function scaleMacros(macros: Macros, factor: number): Macros {
  return {
    kcal: macros.kcal * factor,
    protein: macros.protein * factor,
    fat: macros.fat * factor,
    carbs: macros.carbs * factor,
  };
}

export function subtractMacros(a: Macros, b: Macros): Macros {
  return {
    kcal: a.kcal - b.kcal,
    protein: a.protein - b.protein,
    fat: a.fat - b.fat,
    carbs: a.carbs - b.carbs,
  };
}

export function roundMacros(macros: Macros): Macros {
  return {
    kcal: round(macros.kcal, 0),
    protein: round(macros.protein, 1),
    fat: round(macros.fat, 1),
    carbs: round(macros.carbs, 1),
  };
}

export function per100(macros: Macros, totalGrams: number): Macros {
  if (totalGrams <= 0) return { ...EMPTY_MACROS };
  return scaleMacros(macros, 100 / totalGrams);
}

export function macrosFromIngredients(
  ingredients: { grams: number; kcal: number; protein: number; fat: number; carbs: number }[],
) {
  return sumMacros(ingredients);
}
