"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { macrosForGrams, scaleMacros } from "@/lib/macros";
import type { MealType } from "@/lib/types";

const mealSchema = z.enum(["breakfast", "lunch", "dinner", "snack"]);
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Некорректная дата");

const addEntrySchema = z.object({
  date: dateSchema,
  meal: mealSchema,
  kind: z.enum(["recipe", "product"]),
  id: z.string().min(1),
  servings: z.number().positive().max(50).optional(),
  grams: z.number().positive().max(20_000).optional(),
});

export type AddEntryInput = z.infer<typeof addEntrySchema>;
export type DiaryActionResult = { ok?: boolean; error?: string };

async function createEntry(userId: string, input: AddEntryInput) {
  if (input.kind === "recipe") {
    const recipe = await prisma.recipe.findFirst({
      where: { id: input.id, userId },
    });
    if (!recipe) return false;

    const servings = input.servings ?? 1;
    const perServing = scaleMacros(
      {
        kcal: recipe.totalKcal,
        protein: recipe.totalProtein,
        fat: recipe.totalFat,
        carbs: recipe.totalCarbs,
      },
      1 / recipe.servings,
    );
    const macros = scaleMacros(perServing, servings);

    await prisma.diaryEntry.create({
      data: {
        userId,
        date: input.date,
        meal: input.meal,
        recipeId: recipe.id,
        title: recipe.title,
        servings,
        grams: recipe.totalGrams > 0 ? (recipe.totalGrams / recipe.servings) * servings : null,
        kcal: macros.kcal,
        protein: macros.protein,
        fat: macros.fat,
        carbs: macros.carbs,
      },
    });
    return true;
  }

  const product = await prisma.product.findFirst({
    where: {
      id: input.id,
      OR: [{ isBasic: true }, { createdById: userId }, { source: "off" }],
    },
  });
  if (!product) return false;

  const grams = input.grams ?? 100;
  const macros = macrosForGrams(
    {
      kcal: product.kcal100,
      protein: product.protein100,
      fat: product.fat100,
      carbs: product.carbs100,
    },
    grams,
  );

  await prisma.diaryEntry.create({
    data: {
      userId,
      date: input.date,
      meal: input.meal,
      productId: product.id,
      title: product.brand ? `${product.name} (${product.brand})` : product.name,
      grams,
      kcal: macros.kcal,
      protein: macros.protein,
      fat: macros.fat,
      carbs: macros.carbs,
    },
  });
  return true;
}

function revalidateDiary() {
  revalidatePath("/dashboard");
  revalidatePath("/diary");
}

export async function addDiaryEntryAction(input: AddEntryInput): Promise<DiaryActionResult> {
  const user = await requireUser();
  const parsed = addEntrySchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Проверьте данные" };
  }

  const created = await createEntry(user.id, parsed.data);
  if (!created) return { error: "Не удалось найти рецепт или продукт" };

  revalidateDiary();
  return { ok: true };
}

export async function addSuggestionAction(
  date: string,
  meal: MealType,
  items: { kind: "recipe" | "product"; id: string; grams?: number; servings?: number }[],
): Promise<DiaryActionResult> {
  const user = await requireUser();
  if (!dateSchema.safeParse(date).success || !mealSchema.safeParse(meal).success) {
    return { error: "Некорректные данные" };
  }
  if (items.length === 0) return { error: "Нечего добавлять" };

  for (const item of items) {
    await createEntry(user.id, { ...item, date, meal });
  }

  revalidateDiary();
  return { ok: true };
}

export async function deleteDiaryEntryAction(entryId: string): Promise<DiaryActionResult> {
  const user = await requireUser();
  await prisma.diaryEntry.deleteMany({ where: { id: entryId, userId: user.id } });
  revalidateDiary();
  return { ok: true };
}

const goalSchema = z.object({
  kcal: z.number().min(800, "Минимум 800 ккал").max(10_000),
  protein: z.number().min(0).max(600),
  fat: z.number().min(0).max(400),
  carbs: z.number().min(0).max(1000),
});

export type GoalState = { ok?: boolean; error?: string };

export async function updateGoalAction(
  _prev: GoalState,
  formData: FormData,
): Promise<GoalState> {
  const user = await requireUser();
  const parsed = goalSchema.safeParse({
    kcal: Number(formData.get("kcal")),
    protein: Number(formData.get("protein")),
    fat: Number(formData.get("fat")),
    carbs: Number(formData.get("carbs")),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Проверьте значения" };
  }

  await prisma.goal.upsert({
    where: { userId: user.id },
    create: { userId: user.id, ...parsed.data },
    update: parsed.data,
  });

  revalidatePath("/settings");
  revalidatePath("/dashboard");
  revalidatePath("/diary");
  return { ok: true };
}
