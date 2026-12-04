"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { macrosForGrams, sumMacros } from "@/lib/macros";
import type { RecipeInput } from "@/lib/types";

const ingredientSchema = z.object({
  productId: z.string().trim().min(1).optional().nullable(),
  name: z.string().trim().min(1, "Укажите название ингредиента").max(140),
  grams: z.number().positive("Вес должен быть больше нуля").max(20_000),
  kcal100: z.number().min(0).max(10_000),
  protein100: z.number().min(0).max(1_000),
  fat100: z.number().min(0).max(1_000),
  carbs100: z.number().min(0).max(1_000),
});

const recipeSchema = z.object({
  title: z.string().trim().min(2, "Название должно быть не короче 2 символов").max(140),
  description: z.string().trim().max(2000).optional(),
  videoUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .refine((value) => !value || /^https?:\/\//i.test(value), "Ссылка должна начинаться с http(s)://"),
  servings: z.number().min(0.5, "Минимум 0,5 порции").max(100),
  cookTimeMin: z.number().int().min(0).max(6000).optional().nullable(),
  tags: z.array(z.string().trim().min(1).max(30)).max(12),
  ingredients: z.array(ingredientSchema).min(1, "Добавьте хотя бы один ингредиент").max(60),
});

const TAG_COLORS = [
  "#059669",
  "#0284c7",
  "#7c3aed",
  "#db2777",
  "#d97706",
  "#dc2626",
  "#0d9488",
  "#4f46e5",
];

function tagColor(name: string) {
  let hash = 0;
  for (let index = 0; index < name.length; index += 1) {
    hash = (hash * 31 + name.charCodeAt(index)) >>> 0;
  }
  return TAG_COLORS[hash % TAG_COLORS.length];
}

export type RecipeActionResult = { id?: string; error?: string };

export async function saveRecipeAction(
  recipeId: string | null,
  input: RecipeInput,
): Promise<RecipeActionResult> {
  const user = await requireUser();
  const parsed = recipeSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Проверьте данные рецепта" };
  }

  const data = parsed.data;

  if (recipeId) {
    const existing = await prisma.recipe.findFirst({
      where: { id: recipeId, userId: user.id },
      select: { id: true },
    });
    if (!existing) return { error: "Рецепт не найден" };
  }

  const ingredients = data.ingredients.map((ingredient, index) => {
    const macros = macrosForGrams(
      {
        kcal: ingredient.kcal100,
        protein: ingredient.protein100,
        fat: ingredient.fat100,
        carbs: ingredient.carbs100,
      },
      ingredient.grams,
    );
    return {
      productId: ingredient.productId || null,
      name: ingredient.name,
      grams: ingredient.grams,
      kcal: macros.kcal,
      protein: macros.protein,
      fat: macros.fat,
      carbs: macros.carbs,
      position: index,
    };
  });

  const totals = sumMacros(ingredients.map((item) => ({
    kcal: item.kcal,
    protein: item.protein,
    fat: item.fat,
    carbs: item.carbs,
  })));
  const totalGrams = ingredients.reduce((sum, item) => sum + item.grams, 0);

  const uniqueTagNames = [...new Set(data.tags.map((tag) => tag.trim()).filter(Boolean))];

  try {
    const saved = await prisma.$transaction(async (tx) => {
      const tags = await Promise.all(
        uniqueTagNames.map((name) =>
          tx.tag.upsert({
            where: { userId_name: { userId: user.id, name } },
            create: { userId: user.id, name, color: tagColor(name) },
            update: {},
          }),
        ),
      );

      const recipeData = {
        title: data.title,
        description: data.description || null,
        videoUrl: data.videoUrl || null,
        servings: data.servings,
        cookTimeMin: data.cookTimeMin ?? null,
        totalGrams,
        totalKcal: totals.kcal,
        totalProtein: totals.protein,
        totalFat: totals.fat,
        totalCarbs: totals.carbs,
      };

      if (recipeId) {
        await tx.recipeIngredient.deleteMany({ where: { recipeId } });
        await tx.recipeTag.deleteMany({ where: { recipeId } });
        return tx.recipe.update({
          where: { id: recipeId },
          data: {
            ...recipeData,
            ingredients: { create: ingredients },
            tags: { create: tags.map((tag) => ({ tagId: tag.id })) },
          },
        });
      }

      return tx.recipe.create({
        data: {
          ...recipeData,
          userId: user.id,
          ingredients: { create: ingredients },
          tags: { create: tags.map((tag) => ({ tagId: tag.id })) },
        },
      });
    });

    revalidatePath("/recipes");
    revalidatePath("/dashboard");
    revalidatePath(`/recipes/${saved.id}`);
    return { id: saved.id };
  } catch {
    return { error: "Не удалось сохранить рецепт. Попробуйте ещё раз." };
  }
}

export async function deleteRecipeAction(recipeId: string): Promise<{ ok?: boolean; error?: string }> {
  const user = await requireUser();
  const recipe = await prisma.recipe.findFirst({
    where: { id: recipeId, userId: user.id },
    select: { id: true },
  });
  if (!recipe) return { error: "Рецепт не найден" };

  await prisma.recipe.delete({ where: { id: recipeId } });
  revalidatePath("/recipes");
  revalidatePath("/dashboard");
  return { ok: true };
}
