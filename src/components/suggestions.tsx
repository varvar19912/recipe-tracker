"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Plus, Sparkles } from "lucide-react";

import { addSuggestionAction } from "@/app/actions/diary";
import { Badge, Button, Card } from "@/components/ui";
import type { Suggestion } from "@/lib/suggest";
import type { MealType } from "@/lib/types";
import { MEALS } from "@/lib/types";
import { cn, formatNumber } from "@/lib/utils";

const KIND_LABEL: Record<Suggestion["kind"], string> = {
  recipe: "Рецепт",
  product: "Продукт",
  combo: "Комбинация",
};

const KIND_TONE: Record<Suggestion["kind"], "green" | "blue" | "purple"> = {
  recipe: "green",
  product: "blue",
  combo: "purple",
};

export function SuggestionList({
  suggestions,
  date,
  defaultMeal,
}: {
  suggestions: Suggestion[];
  date: string;
  defaultMeal: MealType;
}) {
  const router = useRouter();
  const [meal, setMeal] = useState<MealType>(defaultMeal);
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [doneKeys, setDoneKeys] = useState<string[]>([]);
  const [, startTransition] = useTransition();

  function add(suggestion: Suggestion) {
    setPendingKey(suggestion.key);
    startTransition(async () => {
      const result = await addSuggestionAction(
        date,
        meal,
        suggestion.items.map((item) => ({
          kind: item.kind,
          id: item.id,
          grams: item.grams,
          servings: item.servings,
        })),
      );
      setPendingKey(null);
      if (result.ok) {
        setDoneKeys((keys) => [...keys, suggestion.key]);
        router.refresh();
      }
    });
  }

  if (suggestions.length === 0) {
    return (
      <Card className="p-6">
        <p className="flex items-center gap-2 font-medium text-stone-800">
          <Sparkles className="h-4 w-4 text-emerald-600" />
          Норма на сегодня закрыта
        </p>
        <p className="mt-1 text-sm text-stone-500">
          Остаток по калориям и белку уже небольшой — добавлять ничего не нужно.
        </p>
      </Card>
    );
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-stone-500">Подобрано под ваш остаток с учётом белка</p>
        <div className="flex items-center gap-1 rounded-xl border border-stone-200 bg-white p-1">
          {MEALS.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setMeal(item.value)}
              className={cn(
                "rounded-lg px-2.5 py-1 text-xs font-medium transition",
                meal === item.value
                  ? "bg-stone-900 text-white"
                  : "text-stone-500 hover:bg-stone-100",
              )}
            >
              {item.short}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {suggestions.map((suggestion) => {
          const done = doneKeys.includes(suggestion.key);
          const pending = pendingKey === suggestion.key;

          return (
            <Card key={suggestion.key} className="flex flex-col p-4">
              <div className="flex items-start justify-between gap-2">
                <Badge tone={KIND_TONE[suggestion.kind]}>{KIND_LABEL[suggestion.kind]}</Badge>
                <span className="text-sm font-semibold tabular-nums text-stone-900">
                  {formatNumber(suggestion.macros.kcal, 0)} ккал
                </span>
              </div>

              <p className="mt-2 font-medium leading-snug text-stone-900">{suggestion.title}</p>

              <ul className="mt-1.5 space-y-0.5 text-xs text-stone-500">
                {suggestion.items.map((item, index) => (
                  <li key={`${item.kind}-${item.id}-${index}`}>
                    {item.title}
                    {item.kind === "product"
                      ? ` — ${formatNumber(item.grams ?? 0, 0)} г`
                      : ` — ${formatNumber(item.servings ?? 1, 1)} порц.`}
                  </li>
                ))}
              </ul>

              <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px]">
                <span className="rounded-full bg-sky-50 px-2 py-0.5 font-medium text-sky-700">
                  Б {formatNumber(suggestion.macros.protein, 1)}
                </span>
                <span className="rounded-full bg-amber-50 px-2 py-0.5 font-medium text-amber-700">
                  Ж {formatNumber(suggestion.macros.fat, 1)}
                </span>
                <span className="rounded-full bg-violet-50 px-2 py-0.5 font-medium text-violet-700">
                  У {formatNumber(suggestion.macros.carbs, 1)}
                </span>
              </div>

              <p className="mt-2 text-[11px] text-stone-400">
                {suggestion.remainingAfter.kcal >= 0
                  ? `После: останется ${formatNumber(suggestion.remainingAfter.kcal, 0)} ккал и ${formatNumber(
                      Math.max(suggestion.remainingAfter.protein, 0),
                      0,
                    )} г белка`
                  : `Перебор на ${formatNumber(Math.abs(suggestion.remainingAfter.kcal), 0)} ккал`}
              </p>

              <div className="mt-auto pt-3">
                <Button
                  type="button"
                  size="sm"
                  variant={done ? "outline" : "primary"}
                  className="w-full"
                  disabled={pending || done}
                  onClick={() => add(suggestion)}
                >
                  {pending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : done ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" />
                  )}
                  {done ? "Добавлено" : pending ? "Добавляем…" : "Добавить в дневник"}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
