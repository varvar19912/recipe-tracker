"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { BookOpen, Clock, Plus, Search, Video } from "lucide-react";

import { ImportRecipeButton } from "@/components/recipe-actions";
import { Badge, Button, Card, EmptyState, PageHeader } from "@/components/ui";
import { listRecipes, listTags } from "@/lib/local/repo";
import {
  RECIPE_CATEGORIES,
  categoryOrder,
  recipeCategory,
  type RecipeCategory,
} from "@/lib/recipe-categories";
import { formatNumber, plural, tagTextColor } from "@/lib/utils";

type SortKey = "new" | "kcal-asc" | "kcal-desc" | "protein-desc" | "time-asc" | "title" | "category";

const SORTS: { value: SortKey; label: string }[] = [
  { value: "new", label: "Сначала новые" },
  { value: "category", label: "По категории" },
  { value: "kcal-asc", label: "Калории: по возрастанию" },
  { value: "kcal-desc", label: "Калории: по убыванию" },
  { value: "protein-desc", label: "Больше белка" },
  { value: "time-asc", label: "Быстрее готовить" },
  { value: "title", label: "По алфавиту" },
];

export default function RecipesPage() {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("new");
  const [tagId, setTagId] = useState("");
  const [category, setCategory] = useState<RecipeCategory | "">("");

  const data = useLiveQuery(async () => {
    const [recipes, tags] = await Promise.all([listRecipes(), listTags()]);
    return { recipes, tags };
  }, []);

  const needle = query.trim().toLowerCase();

  const filtered = useMemo(() => {
    if (!data) return [];
    return data.recipes
      .filter((recipe) => {
        if (tagId && !recipe.tags.some((tag) => tag.id === tagId)) return false;
        if (category && recipe.category !== category) return false;
        if (!needle) return true;
        return (
          recipe.title.toLowerCase().includes(needle) ||
          (recipe.description ?? "").toLowerCase().includes(needle) ||
          (recipe.comment ?? "").toLowerCase().includes(needle) ||
          (recipeCategory(recipe.category)?.label ?? "").toLowerCase().includes(needle) ||
          recipe.tags.some((tag) => tag.name.toLowerCase().includes(needle))
        );
      })
      .sort((a, b) => {
        const aPerServing = a.totalKcal / a.servings;
        const bPerServing = b.totalKcal / b.servings;
        switch (sort) {
          case "kcal-asc":
            return aPerServing - bPerServing;
          case "kcal-desc":
            return bPerServing - aPerServing;
          case "protein-desc":
            return b.totalProtein / b.servings - a.totalProtein / a.servings;
          case "time-asc":
            return (a.cookTimeMin ?? 9999) - (b.cookTimeMin ?? 9999);
          case "title":
            return a.title.localeCompare(b.title, "ru");
          case "category":
            return (
              categoryOrder(a.category) - categoryOrder(b.category) ||
              a.title.localeCompare(b.title, "ru")
            );
          default:
            return b.createdAt - a.createdAt;
        }
      });
  }, [data, needle, sort, tagId, category]);

  if (!data) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-40 animate-pulse rounded-lg bg-stone-200/70" />
        <div className="h-16 animate-pulse rounded-2xl bg-stone-200/50" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-44 animate-pulse rounded-2xl bg-stone-200/40" />
          ))}
        </div>
      </div>
    );
  }

  const { recipes, tags } = data;
  const activeFilters = Boolean(query || tagId || category || sort !== "new");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Рецепты"
        description={`${recipes.length} ${plural(recipes.length, "рецепт", "рецепта", "рецептов")} в вашей коллекции`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <ImportRecipeButton />
            <Link href="/recipes/new">
              <Button>
                <Plus className="h-4 w-4" />
                Новый рецепт
              </Button>
            </Link>
          </div>
        }
      />

      <Card className="p-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Поиск по названию, описанию или тегу"
              className="field pl-9"
            />
          </div>
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as SortKey)}
            className="field sm:w-56"
          >
            {SORTS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value as RecipeCategory | "")}
            className="field sm:w-40"
          >
            <option value="">Все категории</option>
            {RECIPE_CATEGORIES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          <select
            value={tagId}
            onChange={(event) => setTagId(event.target.value)}
            className="field sm:w-40"
          >
            <option value="">Все теги</option>
            {tags.map((tag) => (
              <option key={tag.id} value={tag.id}>
                {tag.name}
              </option>
            ))}
          </select>
          {activeFilters ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSort("new");
                setTagId("");
                setCategory("");
              }}
              className="inline-flex h-10 items-center justify-center rounded-xl px-3 text-sm text-stone-500 hover:bg-stone-100"
            >
              Сбросить
            </button>
          ) : null}
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-8 w-8" />}
          title={recipes.length === 0 ? "Здесь появятся ваши рецепты" : "Ничего не найдено"}
          description={
            recipes.length === 0
              ? "Добавьте первый рецепт: ингредиенты, КБЖУ посчитается автоматически, а видео можно прикрепить ссылкой."
              : "Попробуйте изменить запрос или сбросить фильтры."
          }
          action={
            recipes.length === 0 ? (
              <Link href="/recipes/new">
                <Button>
                  <Plus className="h-4 w-4" />
                  Добавить рецепт
                </Button>
              </Link>
            ) : (
              <Button
                variant="outline"
                onClick={() => {
                  setQuery("");
                  setSort("new");
                  setTagId("");
                  setCategory("");
                }}
              >
                Сбросить фильтры
              </Button>
            )
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((recipe) => {
            const perServing = {
              kcal: recipe.totalKcal / recipe.servings,
              protein: recipe.totalProtein / recipe.servings,
              fat: recipe.totalFat / recipe.servings,
              carbs: recipe.totalCarbs / recipe.servings,
            };
            const per100Kcal = recipe.totalGrams > 0 ? (recipe.totalKcal / recipe.totalGrams) * 100 : 0;
            const categoryMeta = recipeCategory(recipe.category);

            return (
              <Link
                key={recipe.id}
                href={`/recipes/view/?id=${recipe.id}`}
                className="surface group flex flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-2">
                  <h2 className="line-clamp-2 font-semibold leading-snug text-stone-900 group-hover:text-emerald-700">
                    {recipe.title}
                  </h2>
                  {recipe.videoUrl ? (
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
                      <Video className="h-3.5 w-3.5" />
                    </span>
                  ) : null}
                </div>

                {recipe.description ? (
                  <p className="mt-1.5 line-clamp-2 text-sm text-stone-500">{recipe.description}</p>
                ) : null}

                <div className="mt-4 flex items-end justify-between gap-2">
                  <div>
                    <p className="text-2xl font-semibold leading-none tabular-nums text-kcal-ink">
                      {formatNumber(perServing.kcal, 0)}
                      <span className="ml-1 text-xs font-normal text-stone-400">ккал / порция</span>
                    </p>
                    <p className="mt-1 text-xs text-stone-400">
                      {formatNumber(per100Kcal, 0)} ккал / 100 г · {formatNumber(recipe.servings, 1)}{" "}
                      {plural(recipe.servings, "порция", "порции", "порций")}
                    </p>
                  </div>
                  {recipe.cookTimeMin ? (
                    <span className="inline-flex items-center gap-1 text-xs text-stone-400">
                      <Clock className="h-3.5 w-3.5" />
                      {recipe.cookTimeMin} мин
                    </span>
                  ) : null}
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  <Badge tone="blue">Б {formatNumber(perServing.protein, 1)}</Badge>
                  <Badge tone="amber">Ж {formatNumber(perServing.fat, 1)}</Badge>
                  <Badge tone="purple">У {formatNumber(perServing.carbs, 1)}</Badge>
                </div>

                {categoryMeta || recipe.tags.length > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {categoryMeta ? (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${categoryMeta.className}`}
                      >
                        {categoryMeta.label}
                      </span>
                    ) : null}
                    {recipe.tags.map((tag) => (
                      <span
                        key={tag.id}
                        className="rounded-full px-2 py-0.5 text-[11px] font-medium"
                        style={{ backgroundColor: tag.color, color: tagTextColor(tag.color) }}
                      >
                        {tag.name}
                      </span>
                    ))}
                  </div>
                ) : null}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
