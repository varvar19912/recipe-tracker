import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

import { BASIC_PRODUCTS } from "../src/lib/basic-products";

const prisma = new PrismaClient();

type SeedIngredient = { name: string; grams: number };

type SeedRecipe = {
  title: string;
  description: string;
  servings: number;
  cookTimeMin: number;
  tags: string[];
  ingredients: SeedIngredient[];
};

const DEMO_RECIPES: SeedRecipe[] = [
  {
    title: "Куриная грудка с гречкой и брокколи",
    description: "Простой обед с высоким содержанием белка. Готовится за полчаса.",
    servings: 1,
    cookTimeMin: 25,
    tags: ["Высокий белок", "Обед"],
    ingredients: [
      { name: "Куриная грудка (варёная)", grams: 180 },
      { name: "Гречка отварная", grams: 150 },
      { name: "Брокколи", grams: 150 },
      { name: "Оливковое масло", grams: 5 },
    ],
  },
  {
    title: "Овсянка с бананом и протеином",
    description: "Быстрый завтрак, который удобно добрать белком.",
    servings: 1,
    cookTimeMin: 10,
    tags: ["Завтрак", "Быстро"],
    ingredients: [
      { name: "Овсянка на воде", grams: 200 },
      { name: "Молоко 3.2%", grams: 100 },
      { name: "Банан", grams: 100 },
      { name: "Протеин сывороточный", grams: 25 },
    ],
  },
  {
    title: "Омлет с помидорами",
    description: "Лёгкий белковый завтрак на скорую руку.",
    servings: 1,
    cookTimeMin: 12,
    tags: ["Завтрак", "Высокий белок"],
    ingredients: [
      { name: "Яйцо куриное", grams: 150 },
      { name: "Молоко 3.2%", grams: 30 },
      { name: "Помидор", grams: 100 },
      { name: "Оливковое масло", grams: 5 },
    ],
  },
  {
    title: "Лосось с рисом и огурцом",
    description: "Сытный ужин с омега-3 и сложными углеводами.",
    servings: 1,
    cookTimeMin: 30,
    tags: ["Ужин", "Высокий белок"],
    ingredients: [
      { name: "Лосось", grams: 150 },
      { name: "Рис отварной", grams: 180 },
      { name: "Огурец", grams: 100 },
    ],
  },
];

const TAG_COLORS: Record<string, string> = {
  "Высокий белок": "#059669",
  Обед: "#0284c7",
  Завтрак: "#d97706",
  Быстро: "#7c3aed",
  Ужин: "#4f46e5",
};

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function todayISO() {
  const date = new Date();
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

async function main() {
  for (const product of BASIC_PRODUCTS) {
    const existing = await prisma.product.findFirst({
      where: { name: product.name, isBasic: true },
      select: { id: true },
    });
    if (!existing) {
      await prisma.product.create({
        data: { ...product, isBasic: true, source: "seed" },
      });
    }
  }
  console.log(`Базовые продукты: ${BASIC_PRODUCTS.length}`);

  const productMap = new Map(
    (await prisma.product.findMany({ where: { isBasic: true } })).map((product) => [
      product.name,
      product,
    ]),
  );

  const demoEmail = "demo@recipe.local";
  let user = await prisma.user.findUnique({ where: { email: demoEmail } });

  if (!user) {
    user = await prisma.user.create({
      data: {
        email: demoEmail,
        name: "Демо",
        passwordHash: await bcrypt.hash("demo1234", 10),
        goal: { create: { kcal: 2200, protein: 150, fat: 70, carbs: 250 } },
      },
    });
    console.log("Создан демо-пользователь demo@recipe.local / demo1234");
  }

  const existingRecipes = await prisma.recipe.count({ where: { userId: user.id } });
  if (existingRecipes > 0) {
    console.log("Демо-рецепты уже есть, пропускаю.");
    return;
  }

  const createdRecipes = [];

  for (const seedRecipe of DEMO_RECIPES) {
    const ingredients = seedRecipe.ingredients.map((item, index) => {
      const product = productMap.get(item.name);
      const factor = item.grams / 100;
      return {
        productId: product?.id ?? null,
        name: item.name,
        grams: item.grams,
        kcal: (product?.kcal100 ?? 0) * factor,
        protein: (product?.protein100 ?? 0) * factor,
        fat: (product?.fat100 ?? 0) * factor,
        carbs: (product?.carbs100 ?? 0) * factor,
        position: index,
      };
    });

    const totals = ingredients.reduce(
      (acc, item) => ({
        kcal: acc.kcal + item.kcal,
        protein: acc.protein + item.protein,
        fat: acc.fat + item.fat,
        carbs: acc.carbs + item.carbs,
        grams: acc.grams + item.grams,
      }),
      { kcal: 0, protein: 0, fat: 0, carbs: 0, grams: 0 },
    );

    const tags = [];
    for (const name of seedRecipe.tags) {
      const tag = await prisma.tag.upsert({
        where: { userId_name: { userId: user.id, name } },
        create: { userId: user.id, name, color: TAG_COLORS[name] ?? "#059669" },
        update: {},
      });
      tags.push(tag);
    }

    const recipe = await prisma.recipe.create({
      data: {
        userId: user.id,
        title: seedRecipe.title,
        description: seedRecipe.description,
        servings: seedRecipe.servings,
        cookTimeMin: seedRecipe.cookTimeMin,
        totalGrams: totals.grams,
        totalKcal: totals.kcal,
        totalProtein: totals.protein,
        totalFat: totals.fat,
        totalCarbs: totals.carbs,
        ingredients: { create: ingredients },
        tags: { create: tags.map((tag) => ({ tagId: tag.id })) },
      },
    });
    createdRecipes.push(recipe);
  }

  console.log(`Создано демо-рецептов: ${createdRecipes.length}`);

  const today = todayISO();
  const existingEntries = await prisma.diaryEntry.count({
    where: { userId: user.id, date: today },
  });

  if (existingEntries === 0) {
    const breakfast = createdRecipes[1];
    const lunch = createdRecipes[0];

    for (const [recipe, meal] of [
      [breakfast, "breakfast"],
      [lunch, "lunch"],
    ] as const) {
      if (!recipe) continue;
      await prisma.diaryEntry.create({
        data: {
          userId: user.id,
          date: today,
          meal,
          recipeId: recipe.id,
          title: recipe.title,
          servings: 1,
          grams: recipe.totalGrams / recipe.servings,
          kcal: recipe.totalKcal / recipe.servings,
          protein: recipe.totalProtein / recipe.servings,
          fat: recipe.totalFat / recipe.servings,
          carbs: recipe.totalCarbs / recipe.servings,
        },
      });
    }
    console.log("Добавлены демо-записи в дневник на сегодня.");
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
