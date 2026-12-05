import type { RecipeCategory } from "@/lib/recipe-categories";

type ExampleIngredient = { name: string; grams: number };

export type ExampleRecipe = {
  title: string;
  description: string;
  servings: number;
  cookTimeMin: number;
  category?: RecipeCategory;
  tags: string[];
  ingredients: ExampleIngredient[];
};

/** Примеры рецептов, которые можно загрузить при первом запуске. */
export const EXAMPLE_RECIPES: ExampleRecipe[] = [
  {
    title: "Куриная грудка с гречкой и брокколи",
    description: "Простой обед с высоким содержанием белка. Готовится за полчаса.",
    servings: 1,
    cookTimeMin: 25,
    category: "neutral",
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
    category: "sweet",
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
    category: "salty",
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
    category: "neutral",
    tags: ["Ужин", "Высокий белок"],
    ingredients: [
      { name: "Лосось", grams: 150 },
      { name: "Рис отварной", grams: 180 },
      { name: "Огурец", grams: 100 },
    ],
  },
];
