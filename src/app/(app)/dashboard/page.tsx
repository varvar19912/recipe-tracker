"use client";

import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Dumbbell,
  Flame,
  Plus,
  Scale,
  Settings2,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";

import { MacroBar, MacroRing } from "@/components/macro";
import { SuggestionList } from "@/components/suggestions";
import { Badge, Button, Card, CardContent, PageHeader } from "@/components/ui";
import { formatDateHuman, shiftISODate, toISODate, weekdayName } from "@/lib/date";
import {
  getProfile,
  listDiary,
  listProducts,
  listRecipes,
  listWeights,
  listWorkouts,
} from "@/lib/local/repo";
import { subtractMacros, sumMacros } from "@/lib/macros";
import { buildSuggestions } from "@/lib/suggest";
import type { MealType } from "@/lib/types";
import { mealLabel } from "@/lib/types";
import { formatNumber, tagTextColor } from "@/lib/utils";

function defaultMeal(): MealType {
  const hour = new Date().getHours();
  if (hour < 11) return "breakfast";
  if (hour < 16) return "lunch";
  if (hour < 20) return "dinner";
  return "snack";
}

export default function DashboardPage() {
  const today = toISODate();

  const data = useLiveQuery(async () => {
    const profile = await getProfile();
    if (!profile) return null;
    const [entries, recipes, products, weights, workouts] = await Promise.all([
      listDiary(today),
      listRecipes(),
      listProducts(),
      listWeights(),
      listWorkouts(),
    ]);
    return { profile, entries, recipes, products, weights, workouts };
  }, [today]);

  if (data === undefined) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-56 animate-pulse rounded-lg bg-stone-200/70" />
        <div className="h-40 animate-pulse rounded-2xl bg-stone-200/50" />
        <div className="h-28 animate-pulse rounded-2xl bg-stone-200/40" />
      </div>
    );
  }

  if (data === null) return null;

  const { profile, entries, recipes, products, weights, workouts } = data;
  const goal = profile.goal;
  const latestWeight = weights[weights.length - 1];
  const weekday = (new Date(`${today}T00:00:00`).getDay() + 6) % 7;
  const weekStart = shiftISODate(today, -weekday);
  const weekWorkouts = workouts.filter((workout) => workout.date >= weekStart && workout.date <= today);

  const consumed = sumMacros(
    entries.map((entry) => ({
      kcal: entry.kcal,
      protein: entry.protein,
      fat: entry.fat,
      carbs: entry.carbs,
    })),
  );

  const remaining = subtractMacros(goal, consumed);

  const suggestions = buildSuggestions(
    remaining,
    recipes.map((recipe) => ({
      id: recipe.id,
      title: recipe.title,
      perServing: {
        kcal: recipe.totalKcal / recipe.servings,
        protein: recipe.totalProtein / recipe.servings,
        fat: recipe.totalFat / recipe.servings,
        carbs: recipe.totalCarbs / recipe.servings,
      },
      servingGrams: recipe.totalGrams > 0 ? recipe.totalGrams / recipe.servings : 0,
      videoUrl: recipe.videoUrl,
      description: recipe.description,
      tags: recipe.tags.map((tag) => tag.name),
    })),
    products.map((product) => ({
      id: product.id,
      name: product.name,
      brand: product.brand,
      per100: {
        kcal: product.kcal100,
        protein: product.protein100,
        fat: product.fat100,
        carbs: product.carbs100,
      },
      isBasic: product.isBasic,
    })),
  );

  const over = remaining.kcal < 0;

  return (
    <div className="space-y-7">
      <PageHeader
        title={`Привет, ${profile.name}!`}
        description={`${weekdayName(today)}, ${formatDateHuman(today)}`}
        action={
          <div className="flex gap-2">
            <Link href="/diary">
              <Button variant="outline" size="md">
                <CalendarDays className="h-4 w-4" />
                Дневник
              </Button>
            </Link>
            <Link href="/recipes/new">
              <Button size="md">
                <Plus className="h-4 w-4" />
                Рецепт
              </Button>
            </Link>
          </div>
        }
      />

      <Card className="overflow-hidden">
        <div className="grid grid-cols-2 gap-4 border-b border-stone-100 p-5 sm:grid-cols-4 sm:gap-2">
          <MacroRing tone="kcal" label="Калории" unit="ккал" value={consumed.kcal} target={goal.kcal} />
          <MacroRing tone="protein" label="Белки" value={consumed.protein} target={goal.protein} />
          <MacroRing tone="fat" label="Жиры" value={consumed.fat} target={goal.fat} />
          <MacroRing tone="carbs" label="Углеводы" value={consumed.carbs} target={goal.carbs} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-stone-400">
              {over ? "Перебор за сегодня" : "Осталось на сегодня"}
            </p>
            <p className={`text-2xl font-semibold tabular-nums ${over ? "text-red-600" : "text-kcal-ink"}`}>
              {formatNumber(Math.abs(remaining.kcal), 0)} ккал
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
            <Badge tone="blue">Б {formatNumber(Math.max(remaining.protein, 0), 0)} г</Badge>
            <Badge tone="amber">Ж {formatNumber(Math.max(remaining.fat, 0), 0)} г</Badge>
            <Badge tone="purple">У {formatNumber(Math.max(remaining.carbs, 0), 0)} г</Badge>
            <Link href="/settings" className="ml-1 inline-flex items-center gap-1 text-stone-400 hover:text-stone-700">
              <Settings2 className="h-3.5 w-3.5" />
              Норма
            </Link>
          </div>
        </div>
      </Card>

      <Link
        href="/progress"
        className="surface flex flex-wrap items-center gap-4 p-4 transition hover:-translate-y-0.5 hover:shadow-md"
      >
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/60 text-stone-700">
            <Scale className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs text-stone-500">Вес</p>
            <p className="font-semibold text-stone-900">
              {latestWeight ? `${formatNumber(latestWeight.kg, 1)} кг` : "Добавить измерение"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 border-stone-300/60 sm:border-l sm:pl-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/60 text-stone-700">
            <Dumbbell className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs text-stone-500">Тренировки за неделю</p>
            <p className="font-semibold text-stone-900">
              {weekWorkouts.length > 0
                ? `${weekWorkouts.length} · ${formatNumber(
                    weekWorkouts.reduce((sum, workout) => sum + workout.durationMin, 0),
                    0,
                  )} мин`
                : "Пока нет"}
            </p>
          </div>
        </div>
        <ArrowRight className="ml-auto h-4 w-4 shrink-0 text-stone-500" />
      </Link>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-stone-900">
            <Sparkles className="h-4.5 w-4.5 text-emerald-600" />
            Чем добрать остаток
          </h2>
        </div>
        {recipes.length === 0 ? (
          <Card className="p-6">
            <p className="font-medium text-stone-800">Пока нет своих рецептов</p>
            <p className="mt-1 text-sm text-stone-500">
              Добавьте первый рецепт — и подсказки будут подбираться из него и базовых продуктов.
            </p>
            <Link href="/recipes/new" className="mt-4 inline-block">
              <Button size="sm">
                <Plus className="h-4 w-4" />
                Добавить рецепт
              </Button>
            </Link>
          </Card>
        ) : (
          <SuggestionList suggestions={suggestions} date={today} defaultMeal={defaultMeal()} />
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4">
            <h2 className="flex items-center gap-2 font-semibold text-stone-900">
              <UtensilsCrossed className="h-4 w-4 text-stone-400" />
              Съедено сегодня
            </h2>
            <Link href="/diary" className="text-xs font-medium text-emerald-700 hover:underline">
              Открыть дневник
            </Link>
          </div>
          {entries.length === 0 ? (
            <div className="px-5 py-8 text-center text-sm text-stone-500">
              Пока ничего не добавлено.
              <br />
              <Link href="/diary" className="mt-2 inline-block font-medium text-emerald-700 hover:underline">
                Записать приём пищи
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-stone-100">
              {entries.map((entry) => (
                <li key={entry.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-stone-800">{entry.title}</p>
                    <p className="text-xs text-stone-400">
                      {mealLabel(entry.meal)}
                      {entry.grams ? ` · ${formatNumber(entry.grams, 0)} г` : ""}
                      {entry.recipeId ? ` · ${formatNumber(entry.servings, 1)} порц.` : ""}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-semibold tabular-nums text-kcal-ink">
                    {formatNumber(entry.kcal, 0)} ккал
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <div className="border-b border-stone-100 px-5 py-4">
            <h2 className="flex items-center gap-2 font-semibold text-stone-900">
              <Flame className="h-4 w-4 text-stone-400" />
              Норма и прогресс
            </h2>
          </div>
          <CardContent className="space-y-4">
            <MacroBar tone="kcal" label="Калории" unit="ккал" value={consumed.kcal} target={goal.kcal} />
            <MacroBar tone="protein" label="Белки" value={consumed.protein} target={goal.protein} />
            <MacroBar tone="fat" label="Жиры" value={consumed.fat} target={goal.fat} />
            <MacroBar tone="carbs" label="Углеводы" value={consumed.carbs} target={goal.carbs} />
            <Link
              href="/settings"
              className="flex items-center justify-between rounded-xl bg-stone-50 px-3 py-2.5 text-sm text-stone-600 transition hover:bg-stone-100"
            >
              Настроить дневную норму
              <ArrowRight className="h-4 w-4" />
            </Link>
          </CardContent>
        </Card>
      </div>

      {recipes.length > 0 ? (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-stone-900">
              <BookOpen className="h-4.5 w-4.5 text-stone-400" />
              Недавние рецепты
            </h2>
            <Link href="/recipes" className="text-xs font-medium text-emerald-700 hover:underline">
              Все рецепты
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {recipes.slice(0, 3).map((recipe) => (
              <Link
                key={recipe.id}
                href={`/recipes/view/?id=${recipe.id}`}
                className="surface group p-4 transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <p className="line-clamp-2 font-medium text-stone-900 group-hover:text-emerald-700">
                  {recipe.title}
                </p>
                <p className="mt-2 text-sm text-stone-500">
                  {formatNumber(recipe.totalKcal / recipe.servings, 0)} ккал / порция
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {recipe.tags.slice(0, 3).map((tag) => (
                    <span
                      key={tag.id}
                      className="rounded-full px-2 py-0.5 text-[11px] font-medium"
                      style={{ backgroundColor: tag.color, color: tagTextColor(tag.color) }}
                    >
                      {tag.name}
                    </span>
                  ))}
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
