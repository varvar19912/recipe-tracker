"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Loader2, Plus, Share2, Trash2, Upload } from "lucide-react";

import { Button, Field } from "@/components/ui";
import type { Recipe } from "@/lib/local/types";
import { readJsonFile, shareOrDownloadJson } from "@/lib/local/files";
import {
  addDiaryEntry,
  buildRecipeShareFile,
  deleteDiaryEntry,
  deleteRecipe,
  importRecipe,
} from "@/lib/local/repo";
import type { MealType } from "@/lib/types";
import { MEALS } from "@/lib/types";
import { formatNumber, num } from "@/lib/utils";

export function RecipeAddToDiary({
  recipeId,
  date,
  defaultMeal,
  perServingKcal,
  perServingProtein,
}: {
  recipeId: string;
  date: string;
  defaultMeal: MealType;
  perServingKcal: number;
  perServingProtein: number;
}) {
  const [pending, startTransition] = useTransition();
  const [servings, setServings] = useState(1);
  const [meal, setMeal] = useState<MealType>(defaultMeal);
  const [entryDate, setEntryDate] = useState(date);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  function add() {
    setError(null);
    setDone(false);
    startTransition(async () => {
      const result = await addDiaryEntry({
        date: entryDate,
        meal,
        kind: "recipe",
        id: recipeId,
        servings,
      });
      if (result.error) {
        setError(result.error);
        return;
      }
      setDone(true);
    });
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <Field label="Порций" htmlFor="diary-servings">
          <input
            id="diary-servings"
            type="number"
            min={0.5}
            step={0.5}
            value={servings}
            onChange={(event) => setServings(num(event.target.value, 1))}
            className="field"
          />
        </Field>
        <Field label="Приём пищи" htmlFor="diary-meal">
          <select
            id="diary-meal"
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
        </Field>
      </div>

      <Field label="Дата" htmlFor="diary-date">
        <input
          id="diary-date"
          type="date"
          value={entryDate}
          onChange={(event) => setEntryDate(event.target.value)}
          className="field"
        />
      </Field>

      <p className="text-xs text-stone-500">
        Будет добавлено ≈ {formatNumber(perServingKcal * servings, 0)} ккал и{" "}
        {formatNumber(perServingProtein * servings, 1)} г белка
      </p>

      {error ? <p className="text-xs text-red-600">{error}</p> : null}

      <Button type="button" className="w-full" onClick={add} disabled={pending}>
        {pending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : done ? (
          <Check className="h-4 w-4" />
        ) : (
          <Plus className="h-4 w-4" />
        )}
        {pending ? "Добавляем…" : done ? "Добавлено" : "Добавить в дневник"}
      </Button>

      {done ? (
        <Link
          href={`/diary/?date=${entryDate}`}
          className="block text-center text-xs font-medium text-emerald-700 hover:underline"
        >
          Открыть дневник за этот день
        </Link>
      ) : null}
    </div>
  );
}

export function DeleteRecipeButton({ recipeId }: { recipeId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function remove() {
    if (!window.confirm("Удалить рецепт? Это действие нельзя отменить.")) return;
    startTransition(async () => {
      const result = await deleteRecipe(recipeId);
      if (result.error) {
        setError(result.error);
        return;
      }
      router.push("/recipes/");
    });
  }

  return (
    <div>
      <Button type="button" variant="danger" size="sm" className="w-full" onClick={remove} disabled={pending}>
        {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
        Удалить рецепт
      </Button>
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
    </div>
  );
}

export function DeleteDiaryEntryButton({ entryId }: { entryId: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      aria-label="Удалить запись"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await deleteDiaryEntry(entryId);
        })
      }
      className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-300 transition hover:bg-red-50 hover:text-red-600"
    >
      {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
    </button>
  );
}

export function RecipeShareButton({ recipe }: { recipe: Recipe }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function share() {
    setError(null);
    setPending(true);
    try {
      const safeTitle = recipe.title
        .toLowerCase()
        .replace(/[^a-zа-яё0-9]+/gi, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 60);
      await shareOrDownloadJson(`recipe-${safeTitle || "recipe"}.json`, buildRecipeShareFile(recipe));
    } catch {
      setError("Не удалось поделиться рецептом");
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <Button type="button" variant="outline" onClick={share} disabled={pending}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Share2 className="h-4 w-4" />}
        Поделиться
      </Button>
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
    </div>
  );
}

export function ImportRecipeButton() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File) {
    setError(null);
    setPending(true);
    try {
      const raw = await readJsonFile(file);
      const result = await importRecipe(raw);
      if (result.error) {
        setError(result.error);
        return;
      }
      if (result.id) router.push(`/recipes/view/?id=${result.id}`);
    } catch {
      setError("Не удалось прочитать файл рецепта");
    } finally {
      setPending(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div>
      <Button type="button" variant="outline" onClick={() => input.current?.click()} disabled={pending}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
        Импорт
      </Button>
      <input
        ref={input}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) handleFile(file);
        }}
      />
      {error ? <p className="mt-1 max-w-56 text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
