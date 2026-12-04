import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight, Flame } from "lucide-react";

import { MacroBar } from "@/components/macro";
import { DiaryAddForm } from "@/components/diary-add-form";
import { DeleteDiaryEntryButton } from "@/components/recipe-actions";
import { Button, Card, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import {
  formatDateHuman,
  isValidISODate,
  relativeDayLabel,
  shiftISODate,
  toISODate,
  weekdayName,
} from "@/lib/date";
import { prisma } from "@/lib/db";
import { subtractMacros, sumMacros } from "@/lib/macros";
import type { MealType } from "@/lib/types";
import { MEALS } from "@/lib/types";
import { formatNumber } from "@/lib/utils";

export const metadata: Metadata = { title: "Дневник" };

function defaultMeal(): MealType {
  const hour = new Date().getHours();
  if (hour < 11) return "breakfast";
  if (hour < 16) return "lunch";
  if (hour < 20) return "dinner";
  return "snack";
}

export default async function DiaryPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const today = toISODate();
  const date = isValidISODate(params.date) ? params.date : today;

  const [entries, recipes, products] = await Promise.all([
    prisma.diaryEntry.findMany({
      where: { userId: user.id, date },
      orderBy: { createdAt: "asc" },
    }),
    prisma.recipe.findMany({
      where: { userId: user.id },
      orderBy: { title: "asc" },
      select: {
        id: true,
        title: true,
        servings: true,
        totalKcal: true,
        totalProtein: true,
        totalFat: true,
        totalCarbs: true,
      },
    }),
    prisma.product.findMany({
      where: { OR: [{ isBasic: true }, { createdById: user.id }] },
      orderBy: [{ isBasic: "desc" }, { name: "asc" }],
    }),
  ]);

  const goal = user.goal ?? { kcal: 2000, protein: 120, fat: 65, carbs: 240 };
  const consumed = sumMacros(
    entries.map((entry) => ({
      kcal: entry.kcal,
      protein: entry.protein,
      fat: entry.fat,
      carbs: entry.carbs,
    })),
  );
  const remaining = subtractMacros(
    { kcal: goal.kcal, protein: goal.protein, fat: goal.fat, carbs: goal.carbs },
    consumed,
  );

  const label = relativeDayLabel(date);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Дневник питания"
        description={`${label ? `${label} · ` : ""}${weekdayName(date)}, ${formatDateHuman(date)}`}
        action={
          <div className="flex items-center gap-2">
            <Link href={`/diary?date=${shiftISODate(date, -1)}`}>
              <Button variant="outline" size="icon" aria-label="Предыдущий день">
                <ChevronLeft className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/diary">
              <Button variant={date === today ? "secondary" : "outline"} size="sm">
                <CalendarDays className="h-4 w-4" />
                Сегодня
              </Button>
            </Link>
            <Link href={`/diary?date=${shiftISODate(date, 1)}`}>
              <Button variant="outline" size="icon" aria-label="Следующий день">
                <ChevronRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        }
      />

      <Card className="p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-wide text-stone-400">Съедено</p>
            <p className="text-2xl font-semibold tabular-nums text-stone-900">
              {formatNumber(consumed.kcal, 0)}
              <span className="ml-1 text-sm font-normal text-stone-400">/ {formatNumber(goal.kcal, 0)} ккал</span>
            </p>
          </div>
          <p
            className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium ${
              remaining.kcal < 0 ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"
            }`}
          >
            <Flame className="h-4 w-4" />
            {remaining.kcal < 0 ? "Перебор" : "Осталось"} {formatNumber(Math.abs(remaining.kcal), 0)} ккал
            <span className="font-normal opacity-70">
              · Б {formatNumber(Math.max(remaining.protein, 0), 0)} г
            </span>
          </p>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <MacroBar tone="protein" label="Белки" value={consumed.protein} target={goal.protein} />
          <MacroBar tone="fat" label="Жиры" value={consumed.fat} target={goal.fat} />
          <MacroBar tone="carbs" label="Углеводы" value={consumed.carbs} target={goal.carbs} />
          <MacroBar tone="kcal" label="Калории" unit="ккал" value={consumed.kcal} target={goal.kcal} />
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          {MEALS.map((meal) => {
            const mealEntries = entries.filter((entry) => entry.meal === meal.value);
            const mealKcal = mealEntries.reduce((sum, entry) => sum + entry.kcal, 0);

            return (
              <Card key={meal.value}>
                <div className="flex items-center justify-between border-b border-stone-100 px-5 py-3">
                  <h2 className="font-semibold text-stone-900">{meal.label}</h2>
                  <span className="text-xs text-stone-400">
                    {mealEntries.length > 0 ? `${formatNumber(mealKcal, 0)} ккал` : "пусто"}
                  </span>
                </div>
                {mealEntries.length === 0 ? (
                  <p className="px-5 py-4 text-sm text-stone-400">Ничего не добавлено</p>
                ) : (
                  <ul className="divide-y divide-stone-100">
                    {mealEntries.map((entry) => (
                      <li key={entry.id} className="group flex items-center gap-3 px-5 py-3">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-stone-800">{entry.title}</p>
                          <p className="mt-0.5 text-[11px] text-stone-400">
                            {entry.grams ? `${formatNumber(entry.grams, 0)} г` : ""}
                            {entry.recipeId ? ` · ${formatNumber(entry.servings, 1)} порц.` : ""}
                            {` · Б ${formatNumber(entry.protein, 1)} · Ж ${formatNumber(entry.fat, 1)} · У ${formatNumber(entry.carbs, 1)}`}
                          </p>
                        </div>
                        <span className="shrink-0 text-sm font-semibold tabular-nums text-stone-700">
                          {formatNumber(entry.kcal, 0)}
                        </span>
                        <DeleteDiaryEntryButton entryId={entry.id} />
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            );
          })}
        </div>

        <div className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <DiaryAddForm
            date={date}
            defaultMeal={defaultMeal()}
            recipes={recipes.map((recipe) => ({
              id: recipe.id,
              title: recipe.title,
              kcalPerServing: recipe.totalKcal / recipe.servings,
              proteinPerServing: recipe.totalProtein / recipe.servings,
              fatPerServing: recipe.totalFat / recipe.servings,
              carbsPerServing: recipe.totalCarbs / recipe.servings,
              servingsCount: recipe.servings,
            }))}
            products={products.map((product) => ({
              id: product.id,
              name: product.name,
              brand: product.brand,
              kcal100: product.kcal100,
              protein100: product.protein100,
              fat100: product.fat100,
              carbs100: product.carbs100,
              isBasic: product.isBasic,
            }))}
          />

          <Card className="p-5">
            <h2 className="font-semibold text-stone-900">Остаток дня</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-stone-500">Калории</dt>
                <dd className="font-medium tabular-nums text-stone-800">
                  {formatNumber(remaining.kcal, 0)} ккал
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone-500">Белки</dt>
                <dd className="font-medium tabular-nums text-sky-700">
                  {formatNumber(remaining.protein, 1)} г
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone-500">Жиры</dt>
                <dd className="font-medium tabular-nums text-amber-700">
                  {formatNumber(remaining.fat, 1)} г
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone-500">Углеводы</dt>
                <dd className="font-medium tabular-nums text-violet-700">
                  {formatNumber(remaining.carbs, 1)} г
                </dd>
              </div>
            </dl>
            <Link
              href="/dashboard"
              className="mt-4 block rounded-xl bg-emerald-50 px-3 py-2.5 text-center text-xs font-medium text-emerald-800 transition hover:bg-emerald-100"
            >
              Подобрать, чем добрать остаток →
            </Link>
          </Card>
        </div>
      </div>
    </div>
  );
}
