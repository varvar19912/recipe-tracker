"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Plus, Search } from "lucide-react";

import { addDiaryEntryAction } from "@/app/actions/diary";
import { Badge, Button, Card } from "@/components/ui";
import type { MealType } from "@/lib/types";
import { MEALS } from "@/lib/types";
import { formatNumber, num } from "@/lib/utils";

type RecipeOption = {
  id: string;
  title: string;
  kcalPerServing: number;
  proteinPerServing: number;
  fatPerServing: number;
  carbsPerServing: number;
  servingsCount: number;
};

type ProductOption = {
  id: string;
  name: string;
  brand: string | null;
  kcal100: number;
  protein100: number;
  fat100: number;
  carbs100: number;
  isBasic: boolean;
};

export function DiaryAddForm({
  date,
  defaultMeal,
  recipes,
  products,
}: {
  date: string;
  defaultMeal: MealType;
  recipes: RecipeOption[];
  products: ProductOption[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"recipe" | "product">(recipes.length > 0 ? "recipe" : "product");
  const [query, setQuery] = useState("");
  const [selectedRecipe, setSelectedRecipe] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<string | null>(null);
  const [servings, setServings] = useState(1);
  const [grams, setGrams] = useState(100);
  const [meal, setMeal] = useState<MealType>(defaultMeal);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const needle = query.trim().toLowerCase();

  const filteredRecipes = useMemo(
    () =>
      recipes.filter((recipe) => !needle || recipe.title.toLowerCase().includes(needle)).slice(0, 40),
    [recipes, needle],
  );

  const filteredProducts = useMemo(
    () =>
      products
        .filter(
          (product) =>
            !needle ||
            product.name.toLowerCase().includes(needle) ||
            (product.brand ?? "").toLowerCase().includes(needle),
        )
        .slice(0, 60),
    [products, needle],
  );

  const recipe = recipes.find((item) => item.id === selectedRecipe) ?? null;
  const product = products.find((item) => item.id === selectedProduct) ?? null;

  const preview = recipe
    ? {
        kcal: recipe.kcalPerServing * servings,
        protein: recipe.proteinPerServing * servings,
        fat: recipe.fatPerServing * servings,
        carbs: recipe.carbsPerServing * servings,
      }
    : product
      ? {
          kcal: (product.kcal100 * grams) / 100,
          protein: (product.protein100 * grams) / 100,
          fat: (product.fat100 * grams) / 100,
          carbs: (product.carbs100 * grams) / 100,
        }
      : null;

  function submit() {
    setError(null);
    setDone(false);
    if (tab === "recipe" && !selectedRecipe) {
      setError("Выберите рецепт");
      return;
    }
    if (tab === "product" && !selectedProduct) {
      setError("Выберите продукт");
      return;
    }

    startTransition(async () => {
      const result = await addDiaryEntryAction(
        tab === "recipe"
          ? { date, meal, kind: "recipe", id: selectedRecipe!, servings }
          : { date, meal, kind: "product", id: selectedProduct!, grams },
      );
      if (result.error) {
        setError(result.error);
        return;
      }
      setDone(true);
      setSelectedRecipe(null);
      setSelectedProduct(null);
      setQuery("");
      setServings(1);
      setGrams(100);
      router.refresh();
    });
  }

  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-semibold text-stone-900">Добавить запись</h2>
        <div className="flex rounded-xl border border-stone-200 bg-stone-50 p-1">
          <button
            type="button"
            onClick={() => {
              setTab("recipe");
              setQuery("");
            }}
            className={
              tab === "recipe"
                ? "rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-stone-900 shadow-sm"
                : "rounded-lg px-3 py-1.5 text-xs font-medium text-stone-500"
            }
          >
            Рецепт
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("product");
              setQuery("");
            }}
            className={
              tab === "product"
                ? "rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-stone-900 shadow-sm"
                : "rounded-lg px-3 py-1.5 text-xs font-medium text-stone-500"
            }
          >
            Продукт
          </button>
        </div>
      </div>

      <div className="relative mb-2">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={tab === "recipe" ? "Поиск по рецептам" : "Поиск по продуктам"}
          className="field pl-9"
        />
      </div>

      <div className="max-h-64 space-y-1 overflow-y-auto rounded-xl border border-stone-100 p-1">
        {tab === "recipe" ? (
          filteredRecipes.length === 0 ? (
            <p className="px-3 py-6 text-center text-xs text-stone-400">
              {recipes.length === 0 ? "Сначала добавьте рецепт" : "Ничего не найдено"}
            </p>
          ) : (
            filteredRecipes.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedRecipe(item.id)}
                className={
                  selectedRecipe === item.id
                    ? "flex w-full items-center justify-between gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-left"
                    : "flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left hover:bg-stone-50"
                }
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-stone-800">{item.title}</span>
                  <span className="block text-[11px] text-stone-400">
                    {formatNumber(item.kcalPerServing, 0)} ккал / порция
                  </span>
                </span>
                {selectedRecipe === item.id ? <Check className="h-4 w-4 text-emerald-600" /> : null}
              </button>
            ))
          )
        ) : filteredProducts.length === 0 ? (
          <p className="px-3 py-6 text-center text-xs text-stone-400">Ничего не найдено</p>
        ) : (
          filteredProducts.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedProduct(item.id)}
              className={
                selectedProduct === item.id
                  ? "flex w-full items-center justify-between gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-left"
                  : "flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left hover:bg-stone-50"
              }
            >
              <span className="min-w-0">
                <span className="flex items-center gap-1.5">
                  <span className="truncate text-sm font-medium text-stone-800">{item.name}</span>
                  {item.isBasic ? <Badge tone="green">база</Badge> : null}
                </span>
                <span className="block text-[11px] text-stone-400">
                  {item.brand ? `${item.brand} · ` : ""}
                  {formatNumber(item.kcal100, 0)} ккал / 100 г
                </span>
              </span>
              {selectedProduct === item.id ? <Check className="h-4 w-4 text-emerald-600" /> : null}
            </button>
          ))
        )}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <label className="block">
          <span className="mb-1 block text-[10px] font-medium uppercase tracking-wide text-stone-400">
            {tab === "recipe" ? "Порций" : "Граммы"}
          </span>
          <input
            type="number"
            min={tab === "recipe" ? 0.5 : 1}
            step={tab === "recipe" ? 0.5 : 5}
            value={tab === "recipe" ? servings : grams}
            onChange={(event) =>
              tab === "recipe"
                ? setServings(num(event.target.value, 1))
                : setGrams(num(event.target.value, 100))
            }
            className="field"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[10px] font-medium uppercase tracking-wide text-stone-400">
            Приём пищи
          </span>
          <select
            value={meal}
            onChange={(event) => setMeal(event.target.value as MealType)}
            className="field"
          >
            {MEALS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {preview ? (
        <p className="mt-2 text-xs text-stone-500">
          ≈ {formatNumber(preview.kcal, 0)} ккал · Б {formatNumber(preview.protein, 1)} · Ж{" "}
          {formatNumber(preview.fat, 1)} · У {formatNumber(preview.carbs, 1)}
        </p>
      ) : null}

      {error ? <p className="mt-2 text-xs text-red-600">{error}</p> : null}

      <Button type="button" className="mt-3 w-full" onClick={submit} disabled={pending}>
        {pending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : done ? (
          <Check className="h-4 w-4" />
        ) : (
          <Plus className="h-4 w-4" />
        )}
        {pending ? "Добавляем…" : done ? "Добавлено" : "Добавить"}
      </Button>
    </Card>
  );
}
