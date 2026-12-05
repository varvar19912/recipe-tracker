"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeft, Clock, Film, MessageSquare, Pencil, Scale, Utensils } from "lucide-react";

import { MacroBar } from "@/components/macro";
import { DeleteRecipeButton, RecipeAddToDiary, RecipeShareButton } from "@/components/recipe-actions";
import { Badge, Button, Card, CardContent } from "@/components/ui";
import { toISODate } from "@/lib/date";
import { getRecipe } from "@/lib/local/repo";
import { per100 } from "@/lib/macros";
import { recipeCategory } from "@/lib/recipe-categories";
import type { MealType } from "@/lib/types";
import { formatNumber, plural, tagTextColor } from "@/lib/utils";
import { parseVideoUrl } from "@/lib/video";

function defaultMeal(): MealType {
  const hour = new Date().getHours();
  if (hour < 11) return "breakfast";
  if (hour < 16) return "lunch";
  if (hour < 20) return "dinner";
  return "snack";
}

function RecipeView() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id") ?? "";
  const recipe = useLiveQuery(() => (id ? getRecipe(id) : Promise.resolve(null)), [id]);

  if (recipe === undefined) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-64 animate-pulse rounded-lg bg-stone-200/70" />
        <div className="h-56 animate-pulse rounded-2xl bg-stone-200/50" />
      </div>
    );
  }

  if (recipe === null) {
    return (
      <div className="surface mx-auto max-w-md p-8 text-center">
        <p className="font-medium text-stone-800">Рецепт не найден</p>
        <p className="mt-1 text-sm text-stone-500">Возможно, он был удалён.</p>
        <Link href="/recipes" className="mt-4 inline-block">
          <Button>
            <ArrowLeft className="h-4 w-4" />
            К рецептам
          </Button>
        </Link>
      </div>
    );
  }

  const totals = {
    kcal: recipe.totalKcal,
    protein: recipe.totalProtein,
    fat: recipe.totalFat,
    carbs: recipe.totalCarbs,
  };
  const perServing = {
    kcal: recipe.totalKcal / recipe.servings,
    protein: recipe.totalProtein / recipe.servings,
    fat: recipe.totalFat / recipe.servings,
    carbs: recipe.totalCarbs / recipe.servings,
  };
  const per100g = per100(totals, recipe.totalGrams);
  const servingGrams = recipe.totalGrams / recipe.servings;
  const video = parseVideoUrl(recipe.videoUrl);
  const category = recipeCategory(recipe.category);

  return (
    <div className="space-y-5">
      <Link
        href="/recipes"
        className="inline-flex items-center gap-1.5 text-sm text-stone-500 transition hover:text-stone-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Все рецепты
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-stone-900 sm:text-3xl">
            {recipe.title}
          </h1>
          {recipe.description ? (
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-stone-500">{recipe.description}</p>
          ) : null}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {category ? (
              <span
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${category.className}`}
              >
                {category.label}
              </span>
            ) : null}
            {recipe.tags.map((tag) => (
              <span
                key={tag.id}
                className="rounded-full px-2.5 py-1 text-[11px] font-medium"
                style={{ backgroundColor: tag.color, color: tagTextColor(tag.color) }}
              >
                {tag.name}
              </span>
            ))}
            {recipe.cookTimeMin ? (
              <Badge tone="neutral">
                <Clock className="h-3 w-3" />
                {recipe.cookTimeMin} мин
              </Badge>
            ) : null}
            <Badge tone="neutral">
              <Scale className="h-3 w-3" />
              {formatNumber(recipe.totalGrams, 0)} г
            </Badge>
            <Badge tone="neutral">
              <Utensils className="h-3 w-3" />
              {formatNumber(recipe.servings, 1)} {plural(recipe.servings, "порция", "порции", "порций")}
            </Badge>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <RecipeShareButton recipe={recipe} />
          <Link href={`/recipes/edit/?id=${recipe.id}`}>
            <Button variant="outline">
              <Pencil className="h-4 w-4" />
              Редактировать
            </Button>
          </Link>
        </div>
      </div>

      {recipe.comment ? (
        <Card className="p-5">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <MessageSquare className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2 className="font-semibold text-stone-900">Мой комментарий</h2>
              <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-stone-600">
                {recipe.comment}
              </p>
            </div>
          </div>
        </Card>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-5">
          {video ? (
            <Card className="overflow-hidden">
              {video.type === "iframe" ? (
                <div className="aspect-video w-full bg-stone-900">
                  <iframe
                    src={video.src}
                    title={recipe.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    className="h-full w-full"
                  />
                </div>
              ) : (
                <a
                  href={video.href}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-3 p-4 text-sm text-emerald-700 hover:bg-emerald-50"
                >
                  <Film className="h-5 w-5" />
                  Открыть видео ({video.provider})
                </a>
              )}
            </Card>
          ) : null}

          <Card>
            <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4">
              <h2 className="font-semibold text-stone-900">Ингредиенты</h2>
              <span className="text-xs text-stone-400">{formatNumber(recipe.totalGrams, 0)} г всего</span>
            </div>
            <div className="divide-y divide-stone-100">
              {recipe.ingredients.map((ingredient) => (
                <div key={ingredient.id} className="flex items-start justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-stone-800">{ingredient.name}</p>
                    <p className="mt-0.5 text-[11px] text-stone-400">
                      Б {formatNumber(ingredient.protein, 1)} · Ж {formatNumber(ingredient.fat, 1)} · У{" "}
                      {formatNumber(ingredient.carbs, 1)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-medium tabular-nums text-stone-700">
                      {formatNumber(ingredient.grams, 0)} г
                    </p>
                    <p className="text-[11px] tabular-nums text-kcal-ink/80">
                      {formatNumber(ingredient.kcal, 0)} ккал
                    </p>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between border-t border-stone-100 bg-stone-50/60 px-5 py-3 text-sm">
              <span className="font-medium text-stone-700">Итого</span>
              <span className="font-semibold tabular-nums text-kcal-ink">
                {formatNumber(totals.kcal, 0)} ккал
              </span>
            </div>
          </Card>
        </div>

        <div className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <Card>
            <CardContent>
              <p className="text-xs uppercase tracking-wide text-stone-400">На порцию</p>
              <p className="mt-1 text-4xl font-semibold tabular-nums text-kcal-ink">
                {formatNumber(perServing.kcal, 0)}
                <span className="ml-1.5 text-sm font-normal text-stone-400">ккал</span>
              </p>
              <p className="mt-1 text-xs text-stone-400">
                ≈ {formatNumber(servingGrams, 0)} г · {formatNumber(per100g.kcal, 0)} ккал / 100 г
              </p>

              <div className="mt-4 space-y-3">
                <MacroBar tone="protein" label="Белки" value={perServing.protein} target={0} unit="г" />
                <MacroBar tone="fat" label="Жиры" value={perServing.fat} target={0} unit="г" />
                <MacroBar tone="carbs" label="Углеводы" value={perServing.carbs} target={0} unit="г" />
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-stone-50 p-3 text-xs">
                <div>
                  <p className="text-stone-400">На 100 г</p>
                  <p className="mt-1 font-medium text-kcal-ink">{formatNumber(per100g.kcal, 0)} ккал</p>
                  <p className="text-[11px] text-stone-500">
                    Б {formatNumber(per100g.protein, 1)} · Ж {formatNumber(per100g.fat, 1)} · У{" "}
                    {formatNumber(per100g.carbs, 1)}
                  </p>
                </div>
                <div>
                  <p className="text-stone-400">Всего в блюде</p>
                  <p className="mt-1 font-medium text-kcal-ink">{formatNumber(totals.kcal, 0)} ккал</p>
                  <p className="text-[11px] text-stone-500">
                    Б {formatNumber(totals.protein, 1)} · Ж {formatNumber(totals.fat, 1)} · У{" "}
                    {formatNumber(totals.carbs, 1)}
                  </p>
                </div>
              </div>

              <div className="mt-5 border-t border-stone-100 pt-4">
                <h3 className="mb-3 text-sm font-semibold text-stone-800">Добавить в дневник</h3>
                <RecipeAddToDiary
                  recipeId={recipe.id}
                  date={toISODate()}
                  defaultMeal={defaultMeal()}
                  perServingKcal={perServing.kcal}
                  perServingProtein={perServing.protein}
                />
              </div>
            </CardContent>
          </Card>

          <div className="px-1">
            <DeleteRecipeButton recipeId={recipe.id} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RecipePage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-8 w-64 animate-pulse rounded-lg bg-stone-200/70" />
          <div className="h-56 animate-pulse rounded-2xl bg-stone-200/50" />
        </div>
      }
    >
      <RecipeView />
    </Suspense>
  );
}
