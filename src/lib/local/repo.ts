import { BASIC_PRODUCTS } from "@/lib/basic-products";
import { macrosForGrams, scaleMacros, sumMacros, type Macros } from "@/lib/macros";
import { isRecipeCategory } from "@/lib/recipe-categories";
import { normalizeTagColor, tagColor } from "@/lib/tag-colors";
import type { MealType, ProductInput, RecipeInput } from "@/lib/types";
import { getDb, newId } from "./db";
import { EXAMPLE_RECIPES } from "./examples";
import type {
  BackupFile,
  DayNote,
  DiaryEntry,
  Product,
  Profile,
  Recipe,
  RecipeShareFile,
  RecipeTag,
  WeightEntry,
  Workout,
  WorkoutType,
} from "./types";

const SEED_KEY = "seed:basic-products:v1";

const MEALS: MealType[] = ["breakfast", "lunch", "dinner", "snack"];

export type ActionResult = { ok?: boolean; id?: string; error?: string };

function now() {
  return Date.now();
}

function cleanName(value: string) {
  return value.trim().replace(/\s+/g, " ").slice(0, 140);
}

/** Базовые продукты добавляются один раз на устройстве. */
export async function ensureLocalData(): Promise<void> {
  const db = getDb();
  const seeded = await db.meta.get(SEED_KEY);
  if (seeded) return;

  await db.transaction("rw", db.products, db.meta, async () => {
    const existing = new Set(
      (await db.products.toArray()).filter((product) => product.isBasic).map((product) => product.name),
    );
    const timestamp = now();
    const rows: Product[] = BASIC_PRODUCTS.filter((product) => !existing.has(product.name)).map(
      (product) => ({
        ...product,
        id: newId(),
        brand: null,
        barcode: null,
        source: "seed",
        offId: null,
        isBasic: true,
        createdAt: timestamp,
        updatedAt: timestamp,
      }),
    );
    if (rows.length > 0) await db.products.bulkAdd(rows);
    await db.meta.put({ key: SEED_KEY, value: timestamp });
  });
}

/* ------------------------------- Профиль -------------------------------- */

export async function getProfile(): Promise<Profile | null> {
  const profile = await getDb().profile.get("me");
  return profile ?? null;
}

export async function createProfile(input: {
  name: string;
  goal: Macros;
  withExamples: boolean;
}): Promise<Profile> {
  await ensureLocalData();
  const db = getDb();
  const profile: Profile = {
    id: "me",
    name: cleanName(input.name) || "Моя кухня",
    createdAt: now(),
    goal: input.goal,
  };
  await db.profile.put(profile);
  if (input.withExamples) await seedExampleRecipes();
  return profile;
}

export async function updateProfileName(name: string): Promise<void> {
  const db = getDb();
  const profile = await db.profile.get("me");
  if (!profile) return;
  await db.profile.put({ ...profile, name: cleanName(name) || "Моя кухня" });
}

export async function updateGoal(goal: Macros): Promise<ActionResult> {
  if (!Number.isFinite(goal.kcal) || goal.kcal < 800 || goal.kcal > 10_000) {
    return { error: "Калории должны быть от 800 до 10 000" };
  }
  const db = getDb();
  const profile = await db.profile.get("me");
  if (!profile) return { error: "Профиль не найден" };
  await db.profile.put({ ...profile, goal });
  return { ok: true };
}

export async function updateGoalWeight(value: number | null): Promise<ActionResult> {
  if (value !== null && (!Number.isFinite(value) || value < 20 || value > 500)) {
    return { error: "Вес должен быть от 20 до 500 кг" };
  }
  const db = getDb();
  const profile = await db.profile.get("me");
  if (!profile) return { error: "Профиль не найден" };
  await db.profile.put({ ...profile, goalWeight: value });
  return { ok: true };
}

/* ------------------------------- Рецепты -------------------------------- */

function buildIngredient(
  input: RecipeInput["ingredients"][number],
  position: number,
): Recipe["ingredients"][number] {
  const macros = macrosForGrams(
    {
      kcal: input.kcal100,
      protein: input.protein100,
      fat: input.fat100,
      carbs: input.carbs100,
    },
    input.grams,
  );
  return {
    id: newId(),
    productId: input.productId ?? null,
    name: input.name.trim(),
    grams: input.grams,
    ...macros,
    position,
  };
}

async function resolveTags(names: string[]): Promise<RecipeTag[]> {
  const db = getDb();
  const recipes = await db.recipes.toArray();
  const known = new Map<string, RecipeTag>();
  for (const recipe of recipes) {
    for (const tag of recipe.tags) {
      const key = tag.name.toLowerCase();
      if (!known.has(key)) known.set(key, tag);
    }
  }

  const result: RecipeTag[] = [];
  for (const rawName of names) {
    const name = rawName.trim().slice(0, 30);
    if (!name) continue;
    const key = name.toLowerCase();
    if (result.some((tag) => tag.name.toLowerCase() === key)) continue;
    result.push(known.get(key) ?? { id: newId(), name, color: tagColor(name) });
  }
  return result;
}

function buildRecipeData(input: RecipeInput, tags: RecipeTag[]) {
  const ingredients = input.ingredients.map(buildIngredient);
  const totals = sumMacros(
    ingredients.map((item) => ({
      kcal: item.kcal,
      protein: item.protein,
      fat: item.fat,
      carbs: item.carbs,
    })),
  );
  const totalGrams = ingredients.reduce((sum, item) => sum + item.grams, 0);

  return {
    title: input.title.trim(),
    description: input.description?.trim() || null,
    comment: input.comment?.trim().slice(0, 4000) || null,
    category: isRecipeCategory(input.category) ? input.category : null,
    videoUrl: input.videoUrl?.trim() || null,
    servings: input.servings,
    cookTimeMin: input.cookTimeMin ?? null,
    totalGrams,
    totalKcal: totals.kcal,
    totalProtein: totals.protein,
    totalFat: totals.fat,
    totalCarbs: totals.carbs,
    ingredients,
    tags,
  };
}

function validateRecipe(input: RecipeInput): string | null {
  if (cleanName(input.title).length < 2) return "Название должно быть не короче 2 символов";
  if (!Number.isFinite(input.servings) || input.servings < 0.5 || input.servings > 100) {
    return "Количество порций должно быть от 0,5 до 100";
  }
  if (input.ingredients.length === 0) return "Добавьте хотя бы один ингредиент";
  if (input.ingredients.some((item) => !item.name.trim())) return "У каждого ингредиента должно быть название";
  if (input.ingredients.some((item) => !Number.isFinite(item.grams) || item.grams <= 0)) {
    return "У каждого ингредиента должен быть вес больше нуля";
  }
  if (input.videoUrl && !/^https?:\/\//i.test(input.videoUrl)) {
    return "Ссылка на видео должна начинаться с http(s)://";
  }
  return null;
}

export async function saveRecipe(
  recipeId: string | null,
  input: RecipeInput,
): Promise<ActionResult> {
  const error = validateRecipe(input);
  if (error) return { error };

  const db = getDb();
  const existing = recipeId ? await db.recipes.get(recipeId) : undefined;
  if (recipeId && !existing) return { error: "Рецепт не найден" };

  const tags = await resolveTags(input.tags);
  const timestamp = now();
  const recipe: Recipe = {
    id: recipeId ?? newId(),
    ...buildRecipeData(input, tags),
    createdAt: existing?.createdAt ?? timestamp,
    updatedAt: timestamp,
  };

  await db.recipes.put(recipe);
  return { ok: true, id: recipe.id };
}

export async function deleteRecipe(recipeId: string): Promise<ActionResult> {
  const db = getDb();
  await db.transaction("rw", db.recipes, db.diary, async () => {
    await db.diary
      .filter((entry) => entry.recipeId === recipeId)
      .modify({ recipeId: null });
    await db.recipes.delete(recipeId);
  });
  return { ok: true };
}

export async function listRecipes(): Promise<Recipe[]> {
  const recipes = await getDb().recipes.toArray();
  return recipes.sort((a, b) => b.createdAt - a.createdAt);
}

export async function getRecipe(id: string): Promise<Recipe | null> {
  return (await getDb().recipes.get(id)) ?? null;
}

export async function listTags(): Promise<RecipeTag[]> {
  const recipes = await getDb().recipes.toArray();
  const tags = new Map<string, RecipeTag>();
  for (const recipe of recipes) {
    for (const tag of recipe.tags) {
      const key = tag.name.toLowerCase();
      if (!tags.has(key)) tags.set(key, tag);
    }
  }
  return [...tags.values()].sort((a, b) => a.name.localeCompare(b.name, "ru"));
}

async function seedExampleRecipes(): Promise<void> {
  const db = getDb();
  if ((await db.recipes.count()) > 0) return;

  const products = await db.products.toArray();
  const byName = new Map(products.map((product) => [product.name, product]));
  const timestamp = now();

  for (const example of EXAMPLE_RECIPES) {
    const ingredients = example.ingredients.map((item, index) => {
      const product = byName.get(item.name);
      return buildIngredient(
        {
          productId: product?.id ?? null,
          name: item.name,
          grams: item.grams,
          kcal100: product?.kcal100 ?? 0,
          protein100: product?.protein100 ?? 0,
          fat100: product?.fat100 ?? 0,
          carbs100: product?.carbs100 ?? 0,
        },
        index,
      );
    });

    const tags = await resolveTags(example.tags);
    const totals = sumMacros(ingredients);
    await db.recipes.put({
      id: newId(),
      title: example.title,
      description: example.description,
      category: example.category ?? null,
      videoUrl: null,
      servings: example.servings,
      cookTimeMin: example.cookTimeMin,
      totalGrams: ingredients.reduce((sum, item) => sum + item.grams, 0),
      totalKcal: totals.kcal,
      totalProtein: totals.protein,
      totalFat: totals.fat,
      totalCarbs: totals.carbs,
      createdAt: timestamp,
      updatedAt: timestamp,
      ingredients,
      tags,
    });
  }
}

/* ------------------------------- Продукты ------------------------------- */

export async function listProducts(): Promise<Product[]> {
  const products = await getDb().products.toArray();
  return products.sort(
    (a, b) =>
      Number(b.isBasic) - Number(a.isBasic) ||
      a.name.localeCompare(b.name, "ru"),
  );
}

export async function listMyProducts(): Promise<Product[]> {
  const products = await getDb().products.toArray();
  return products
    .filter((product) => !product.isBasic)
    .sort((a, b) => b.createdAt - a.createdAt);
}

export async function listBasicProducts(): Promise<Product[]> {
  const products = await getDb().products.toArray();
  return products
    .filter((product) => product.isBasic)
    .sort((a, b) => a.name.localeCompare(b.name, "ru"));
}

export async function createProduct(input: ProductInput): Promise<ActionResult> {
  const name = cleanName(input.name);
  if (name.length < 2) return { error: "Название слишком короткое" };
  if (!Number.isFinite(input.kcal100) || input.kcal100 < 0) {
    return { error: "Укажите калорийность" };
  }

  const timestamp = now();
  await getDb().products.put({
    id: newId(),
    name,
    brand: input.brand?.trim() || null,
    barcode: input.barcode?.trim() || null,
    kcal100: input.kcal100,
    protein100: input.protein100 || 0,
    fat100: input.fat100 || 0,
    carbs100: input.carbs100 || 0,
    source: "custom",
    offId: null,
    isBasic: false,
    createdAt: timestamp,
    updatedAt: timestamp,
  });
  return { ok: true };
}

export async function saveOffProduct(input: {
  offId: string;
  name: string;
  brand?: string;
  barcode?: string;
  kcal100: number;
  protein100: number;
  fat100: number;
  carbs100: number;
}): Promise<ActionResult> {
  const db = getDb();
  const timestamp = now();
  const existing = await db.products.where("offId").equals(input.offId).first();

  if (existing) {
    await db.products.put({
      ...existing,
      name: cleanName(input.name),
      brand: input.brand?.trim() || existing.brand,
      barcode: input.barcode || existing.barcode,
      kcal100: input.kcal100,
      protein100: input.protein100,
      fat100: input.fat100,
      carbs100: input.carbs100,
      updatedAt: timestamp,
    });
    return { ok: true, id: existing.id };
  }

  await db.products.put({
    id: newId(),
    name: cleanName(input.name),
    brand: input.brand?.trim() || null,
    barcode: input.barcode || null,
    kcal100: input.kcal100,
    protein100: input.protein100,
    fat100: input.fat100,
    carbs100: input.carbs100,
    source: "off",
    offId: input.offId,
    isBasic: false,
    createdAt: timestamp,
    updatedAt: timestamp,
  });
  return { ok: true };
}

export async function deleteProduct(productId: string): Promise<ActionResult> {
  const db = getDb();
  const product = await db.products.get(productId);
  if (!product || product.isBasic) return { error: "Можно удалять только свои продукты" };

  await db.transaction("rw", db.products, db.diary, async () => {
    await db.diary
      .filter((entry) => entry.productId === productId)
      .modify({ productId: null });
    await db.products.delete(productId);
  });
  return { ok: true };
}

export async function searchLocalProducts(query: string): Promise<Product[]> {
  const needle = query.trim().toLowerCase();
  const products = await listProducts();
  if (!needle) return products.slice(0, 30);
  return products
    .filter(
      (product) =>
        product.name.toLowerCase().includes(needle) ||
        (product.brand ?? "").toLowerCase().includes(needle),
    )
    .slice(0, 30);
}

/* -------------------------------- Дневник ------------------------------- */

export type AddDiaryInput = {
  date: string;
  meal: MealType;
  kind: "recipe" | "product";
  id: string;
  servings?: number;
  grams?: number;
};

export async function addDiaryEntry(input: AddDiaryInput): Promise<ActionResult> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) return { error: "Некорректная дата" };
  if (!MEALS.includes(input.meal)) return { error: "Некорректный приём пищи" };

  const db = getDb();

  if (input.kind === "recipe") {
    const recipe = await db.recipes.get(input.id);
    if (!recipe) return { error: "Рецепт не найден" };

    const servings = input.servings && input.servings > 0 ? input.servings : 1;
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

    const entry: DiaryEntry = {
      id: newId(),
      date: input.date,
      meal: input.meal,
      recipeId: recipe.id,
      productId: null,
      title: recipe.title,
      servings,
      grams: recipe.totalGrams > 0 ? (recipe.totalGrams / recipe.servings) * servings : null,
      ...macros,
      createdAt: now(),
    };
    await db.diary.put(entry);
    return { ok: true };
  }

  const product = await db.products.get(input.id);
  if (!product) return { error: "Продукт не найден" };

  const grams = input.grams && input.grams > 0 ? input.grams : 100;
  const macros = macrosForGrams(
    {
      kcal: product.kcal100,
      protein: product.protein100,
      fat: product.fat100,
      carbs: product.carbs100,
    },
    grams,
  );

  const entry: DiaryEntry = {
    id: newId(),
    date: input.date,
    meal: input.meal,
    recipeId: null,
    productId: product.id,
    title: product.brand ? `${product.name} (${product.brand})` : product.name,
    servings: 1,
    grams,
    ...macros,
    createdAt: now(),
  };
  await db.diary.put(entry);
  return { ok: true };
}

export async function addSuggestionToDiary(
  date: string,
  meal: MealType,
  items: { kind: "recipe" | "product"; id: string; grams?: number; servings?: number }[],
): Promise<ActionResult> {
  if (items.length === 0) return { error: "Нечего добавлять" };
  for (const item of items) {
    const result = await addDiaryEntry({
      date,
      meal,
      kind: item.kind,
      id: item.id,
      grams: item.grams,
      servings: item.servings,
    });
    if (result.error) return result;
  }
  return { ok: true };
}

export async function deleteDiaryEntry(entryId: string): Promise<ActionResult> {
  await getDb().diary.delete(entryId);
  return { ok: true };
}

export async function listDiary(date: string): Promise<DiaryEntry[]> {
  const entries = await getDb().diary.where("date").equals(date).toArray();
  return entries.sort((a, b) => a.createdAt - b.createdAt);
}

/** Записи за диапазон дат — для недельной полосы в дневнике. */
export async function listDiaryRange(start: string, end: string): Promise<DiaryEntry[]> {
  if (!isISODate(start) || !isISODate(end)) return [];
  return getDb().diary.where("date").between(start, end, true, true).toArray();
}

/* -------------------------------- Заметки -------------------------------- */

function isISODate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export async function getDayNote(date: string): Promise<DayNote | null> {
  if (!isISODate(date)) return null;
  return (await getDb().notes.get(date)) ?? null;
}

async function saveNote(
  date: string,
  change: (note: DayNote) => void,
): Promise<ActionResult> {
  if (!isISODate(date)) return { error: "Некорректная дата" };
  const db = getDb();
  const existing = await db.notes.get(date);
  const note: DayNote = existing ?? { date, day: "", meals: {}, updatedAt: now() };
  change(note);

  if (!note.day.trim() && Object.values(note.meals).every((value) => !value?.trim())) {
    if (existing) await db.notes.delete(date);
    return { ok: true };
  }

  note.day = note.day.trim().slice(0, 2000);
  for (const meal of MEALS) {
    const value = note.meals[meal]?.trim().slice(0, 2000);
    if (value) note.meals[meal] = value;
    else delete note.meals[meal];
  }
  note.updatedAt = now();
  await db.notes.put(note);
  return { ok: true };
}

export async function saveDayNote(date: string, text: string): Promise<ActionResult> {
  return saveNote(date, (note) => {
    note.day = text;
  });
}

export async function saveMealNote(
  date: string,
  meal: MealType,
  text: string,
): Promise<ActionResult> {
  if (!MEALS.includes(meal)) return { error: "Некорректный приём пищи" };
  return saveNote(date, (note) => {
    note.meals[meal] = text;
  });
}

/* --------------------------------- Вес ----------------------------------- */

export type WeightInput = {
  id?: string;
  date: string;
  kg: number;
  note?: string;
};

export async function listWeights(): Promise<WeightEntry[]> {
  const entries = await getDb().weights.toArray();
  return entries.sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt);
}

export async function saveWeight(input: WeightInput): Promise<ActionResult> {
  if (!isISODate(input.date)) return { error: "Некорректная дата" };
  if (!Number.isFinite(input.kg) || input.kg < 20 || input.kg > 500) {
    return { error: "Вес должен быть от 20 до 500 кг" };
  }

  const db = getDb();
  const timestamp = now();
  const existing = input.id
    ? await db.weights.get(input.id)
    : await db.weights.where("date").equals(input.date).first();

  const entry: WeightEntry = {
    id: existing?.id ?? input.id ?? newId(),
    date: input.date,
    kg: Math.round(input.kg * 10) / 10,
    note: input.note?.trim() || null,
    createdAt: existing?.createdAt ?? timestamp,
    updatedAt: timestamp,
  };
  await db.weights.put(entry);
  return { ok: true, id: entry.id };
}

export async function deleteWeight(id: string): Promise<ActionResult> {
  await getDb().weights.delete(id);
  return { ok: true };
}

/* ------------------------------ Тренировки ------------------------------- */

export type WorkoutInput = {
  id?: string;
  date: string;
  type: WorkoutType;
  name?: string;
  durationMin: number;
  kcal: number;
  note?: string;
};

const WORKOUT_TYPES: WorkoutType[] = ["strength", "cardio", "mobility", "walk", "other"];

export async function listWorkouts(): Promise<Workout[]> {
  const entries = await getDb().workouts.toArray();
  return entries.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
}

export async function saveWorkout(input: WorkoutInput): Promise<ActionResult> {
  if (!isISODate(input.date)) return { error: "Некорректная дата" };
  if (!WORKOUT_TYPES.includes(input.type)) return { error: "Некорректный тип тренировки" };
  if (!Number.isFinite(input.durationMin) || input.durationMin <= 0) {
    return { error: "Укажите длительность тренировки" };
  }

  const db = getDb();
  const timestamp = now();
  const existing = input.id ? await db.workouts.get(input.id) : undefined;
  const entry: Workout = {
    id: existing?.id ?? input.id ?? newId(),
    date: input.date,
    type: input.type,
    name: input.name?.trim().slice(0, 120) || "",
    durationMin: Math.round(input.durationMin),
    kcal: Math.max(0, Math.round(Number.isFinite(input.kcal) ? input.kcal : 0)),
    note: input.note?.trim() || null,
    createdAt: existing?.createdAt ?? timestamp,
    updatedAt: timestamp,
  };
  await db.workouts.put(entry);
  return { ok: true, id: entry.id };
}

export async function deleteWorkout(id: string): Promise<ActionResult> {
  await getDb().workouts.delete(id);
  return { ok: true };
}

/* ------------------------------ Бэкап/обмен ------------------------------ */

export async function exportAll(): Promise<BackupFile> {
  const db = getDb();
  const [profile, products, recipes, diary, notes, weights, workouts] = await Promise.all([
    db.profile.get("me"),
    db.products.toArray(),
    db.recipes.toArray(),
    db.diary.toArray(),
    db.notes.toArray(),
    db.weights.toArray(),
    db.workouts.toArray(),
  ]);

  return {
    app: "kitchen-local",
    version: 2,
    exportedAt: new Date().toISOString(),
    profile: profile ?? null,
    products: products.filter((product) => !product.isBasic),
    recipes,
    diary,
    notes,
    weights,
    workouts,
  };
}

export async function importAll(raw: unknown): Promise<ActionResult> {
  const data = raw as Partial<BackupFile> | null;
  if (!data || data.app !== "kitchen-local") {
    return { error: "Это не файл резервной копии «Кухни»" };
  }
  if (!Array.isArray(data.recipes) || !Array.isArray(data.products) || !Array.isArray(data.diary)) {
    return { error: "Файл повреждён: нет нужных разделов" };
  }

  const products = data.products as Product[];
  const recipes = (data.recipes as Recipe[]).map((recipe) => ({
    ...recipe,
    tags: (recipe.tags ?? []).map((tag) => ({ ...tag, color: normalizeTagColor(tag.color) })),
  }));
  const diary = data.diary as DiaryEntry[];
  const notes = Array.isArray(data.notes) ? (data.notes as DayNote[]) : [];
  const weights = Array.isArray(data.weights) ? (data.weights as WeightEntry[]) : [];
  const workouts = Array.isArray(data.workouts) ? (data.workouts as Workout[]) : [];
  const db = getDb();
  await db.transaction(
    "rw",
    [db.profile, db.products, db.recipes, db.diary, db.notes, db.weights, db.workouts],
    async () => {
      await db.profile.clear();
      await db.recipes.clear();
      await db.diary.clear();
      await db.notes.clear();
      await db.weights.clear();
      await db.workouts.clear();
      await db.products.filter((product) => !product.isBasic).delete();

      if (data.profile) await db.profile.put(data.profile);
      if (products.length > 0) await db.products.bulkPut(products);
      if (recipes.length > 0) await db.recipes.bulkPut(recipes);
      if (diary.length > 0) await db.diary.bulkPut(diary);
      if (notes.length > 0) await db.notes.bulkPut(notes);
      if (weights.length > 0) await db.weights.bulkPut(weights);
      if (workouts.length > 0) await db.workouts.bulkPut(workouts);
    },
  );

  await ensureLocalData();
  return { ok: true };
}

export function buildRecipeShareFile(recipe: Recipe): RecipeShareFile {
  return {
    app: "kitchen-local",
    kind: "recipe",
    version: 1,
    exportedAt: new Date().toISOString(),
    recipe,
  };
}

export async function importRecipe(raw: unknown): Promise<ActionResult> {
  const data = raw as Partial<RecipeShareFile> | null;
  if (!data || data.app !== "kitchen-local" || data.kind !== "recipe" || !data.recipe) {
    return { error: "Это не файл рецепта «Кухни»" };
  }

  const source = data.recipe;
  if (!source.title || !Array.isArray(source.ingredients) || !Array.isArray(source.tags)) {
    return { error: "Файл рецепта повреждён" };
  }

  const db = getDb();
  const existing = await db.recipes.toArray();
  const duplicate = existing.some(
    (recipe) => recipe.title.toLowerCase() === source.title.toLowerCase(),
  );
  const timestamp = now();

  const recipe: Recipe = {
    ...source,
    id: newId(),
    title: duplicate ? `${source.title} (копия)` : source.title,
    createdAt: timestamp,
    updatedAt: timestamp,
    ingredients: source.ingredients.map((ingredient, index) => ({
      ...ingredient,
      id: newId(),
      position: index,
    })),
  };

  await db.recipes.put(recipe);
  return { ok: true, id: recipe.id };
}

export async function clearAllData(): Promise<void> {
  const db = getDb();
  await db.delete();
  if (typeof window !== "undefined") {
    const base = process.env.NEXT_PUBLIC_BASE_PATH?.replace(/\/$/, "") || "";
    window.location.assign(`${base}/`);
  }
}

/* --------------------------- Хранилище устройства ------------------------ */

export async function requestPersistentStorage(): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.storage?.persist) return false;
  try {
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

export async function getStorageInfo(): Promise<{
  supported: boolean;
  persisted: boolean;
  usage: number;
  quota: number;
}> {
  if (typeof navigator === "undefined" || !navigator.storage) {
    return { supported: false, persisted: false, usage: 0, quota: 0 };
  }
  try {
    const [persisted, estimate] = await Promise.all([
      navigator.storage.persisted?.() ?? Promise.resolve(false),
      navigator.storage.estimate?.() ?? Promise.resolve({ usage: 0, quota: 0 }),
    ]);
    return {
      supported: true,
      persisted,
      usage: estimate.usage ?? 0,
      quota: estimate.quota ?? 0,
    };
  } catch {
    return { supported: true, persisted: false, usage: 0, quota: 0 };
  }
}
