"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";

import { ProductSearch, type PickedProduct } from "@/components/product-search";
import { Badge, Button, Card, Field } from "@/components/ui";
import { saveRecipe } from "@/lib/local/repo";
import { RECIPE_CATEGORIES, type RecipeCategory } from "@/lib/recipe-categories";
import type { RecipeInput } from "@/lib/types";
import { formatNumber, num, tagTextColor } from "@/lib/utils";

type EditableIngredient = {
  key: string;
  productId?: string | null;
  name: string;
  grams: number;
  kcal100: number;
  protein100: number;
  fat100: number;
  carbs100: number;
};

export type RecipeFormInitial = {
  id: string;
  title: string;
  description: string;
  comment?: string | null;
  category?: RecipeCategory | null;
  videoUrl: string;
  servings: number;
  cookTimeMin: number | null;
  tags: string[];
  ingredients: {
    productId: string | null;
    name: string;
    grams: number;
    kcal100: number;
    protein100: number;
    fat100: number;
    carbs100: number;
  }[];
};

function newKey() {
  return `ing-${Math.random().toString(36).slice(2, 9)}`;
}

function toEditable(
  ingredient: RecipeFormInitial["ingredients"][number],
  index: number,
): EditableIngredient {
  return { key: `init-${index}`, ...ingredient };
}

export function RecipeForm({
  initial,
  availableTags,
}: {
  initial?: RecipeFormInitial;
  availableTags: { id: string; name: string; color: string }[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [comment, setComment] = useState(initial?.comment ?? "");
  const [category, setCategory] = useState<RecipeCategory | "">(initial?.category ?? "");
  const [videoUrl, setVideoUrl] = useState(initial?.videoUrl ?? "");
  const [servings, setServings] = useState(initial?.servings ?? 2);
  const [cookTime, setCookTime] = useState(initial?.cookTimeMin ? String(initial.cookTimeMin) : "");
  const [tagsInput, setTagsInput] = useState(initial?.tags.join(", ") ?? "");
  const [ingredients, setIngredients] = useState<EditableIngredient[]>(
    initial?.ingredients.map(toEditable) ?? [],
  );

  const tags = useMemo(
    () =>
      [...new Set(tagsInput.split(",").map((tag) => tag.trim()).filter(Boolean))].slice(0, 12),
    [tagsInput],
  );

  const totals = useMemo(() => {
    return ingredients.reduce(
      (acc, item) => {
        const factor = item.grams / 100;
        return {
          grams: acc.grams + item.grams,
          kcal: acc.kcal + item.kcal100 * factor,
          protein: acc.protein + item.protein100 * factor,
          fat: acc.fat + item.fat100 * factor,
          carbs: acc.carbs + item.carbs100 * factor,
        };
      },
      { grams: 0, kcal: 0, protein: 0, fat: 0, carbs: 0 },
    );
  }, [ingredients]);

  function addIngredient() {
    setIngredients((items) => [
      ...items,
      {
        key: newKey(),
        productId: null,
        name: "",
        grams: 100,
        kcal100: 0,
        protein100: 0,
        fat100: 0,
        carbs100: 0,
      },
    ]);
  }

  function addPicked(product: PickedProduct) {
    setIngredients((items) => [
      ...items,
      {
        key: newKey(),
        productId: product.productId ?? null,
        name: product.brand ? `${product.name} (${product.brand})` : product.name,
        grams: 100,
        kcal100: product.kcal100,
        protein100: product.protein100,
        fat100: product.fat100,
        carbs100: product.carbs100,
      },
    ]);
  }

  function updateIngredient(key: string, patch: Partial<EditableIngredient>) {
    setIngredients((items) =>
      items.map((item) => (item.key === key ? { ...item, ...patch } : item)),
    );
  }

  function removeIngredient(key: string) {
    setIngredients((items) => items.filter((item) => item.key !== key));
  }

  function toggleTag(name: string) {
    const current = tags;
    const next = current.includes(name)
      ? current.filter((tag) => tag !== name)
      : [...current, name];
    setTagsInput(next.join(", "));
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (title.trim().length < 2) {
      setError("Укажите название рецепта");
      return;
    }
    if (servings < 0.5) {
      setError("Количество порций должно быть не меньше 0,5");
      return;
    }

    const cleaned = ingredients
      .filter((item) => item.name.trim().length > 0)
      .map((item) => ({
        productId: item.productId || null,
        name: item.name.trim(),
        grams: item.grams,
        kcal100: item.kcal100,
        protein100: item.protein100,
        fat100: item.fat100,
        carbs100: item.carbs100,
      }));

    if (cleaned.length === 0) {
      setError("Добавьте хотя бы один ингредиент");
      return;
    }
    if (cleaned.some((item) => item.grams <= 0)) {
      setError("У каждого ингредиента должен быть вес больше нуля");
      return;
    }

    const payload: RecipeInput = {
      title: title.trim(),
      description: description.trim() || undefined,
      comment: comment.trim() || undefined,
      category: category || null,
      videoUrl: videoUrl.trim() || undefined,
      servings,
      cookTimeMin: cookTime ? Number(cookTime) : null,
      tags,
      ingredients: cleaned,
    };

    startTransition(async () => {
      const result = await saveRecipe(initial?.id ?? null, payload);
      if (result.error) {
        setError(result.error);
        return;
      }
      if (result.id) router.push(`/recipes/view/?id=${result.id}`);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <Card className="p-5">
        <h2 className="mb-4 text-base font-semibold text-stone-900">Основное</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Название" htmlFor="title" className="sm:col-span-2">
            <input
              id="title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Например, куриная грудка с гречкой"
              className="field"
              required
            />
          </Field>

          <Field label="Описание" htmlFor="description" className="sm:col-span-2" hint="Необязательно">
            <textarea
              id="description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={3}
              placeholder="Коротко о блюде, особенности приготовления…"
              className="field resize-y"
            />
          </Field>

          <Field label="Количество порций" htmlFor="servings">
            <input
              id="servings"
              type="number"
              min={0.5}
              step={0.5}
              value={servings}
              onChange={(event) => setServings(num(event.target.value, 1))}
              className="field"
            />
          </Field>

          <Field label="Время готовки, мин" htmlFor="cookTime" hint="Необязательно">
            <input
              id="cookTime"
              type="number"
              min={0}
              step={5}
              value={cookTime}
              onChange={(event) => setCookTime(event.target.value)}
              placeholder="30"
              className="field"
            />
          </Field>

          <Field label="Категория вкуса" htmlFor="category" hint="Поможет фильтровать рецепты">
            <select
              id="category"
              value={category}
              onChange={(event) => setCategory(event.target.value as RecipeCategory | "")}
              className="field"
            >
              <option value="">Без категории</option>
              {RECIPE_CATEGORIES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </Field>

          <Field
            label="Ссылка на видео"
            htmlFor="videoUrl"
            className="sm:col-span-2"
            hint="YouTube, Rutube или VK Видео — встроим плеер автоматически"
          >
            <input
              id="videoUrl"
              type="url"
              value={videoUrl}
              onChange={(event) => setVideoUrl(event.target.value)}
              placeholder="https://youtube.com/watch?v=…"
              className="field"
            />
          </Field>
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="text-base font-semibold text-stone-900">Мой комментарий</h2>
        <p className="mt-0.5 text-xs text-stone-500">
          Личная заметка: покажется при открытии рецепта. Видна только на этом устройстве.
        </p>
        <textarea
          id="comment"
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          rows={4}
          maxLength={4000}
          placeholder="Например: в следующий раз добавить меньше соли, Соне понравилось с соусом…"
          className="field mt-3 resize-y"
        />
      </Card>

      <Card className="p-5">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-stone-900">Ингредиенты</h2>
            <p className="mt-0.5 text-xs text-stone-500">
              КБЖУ считается автоматически. Значения указаны на 100 г.
            </p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={addIngredient}>
            <Plus className="h-3.5 w-3.5" />
            Вручную
          </Button>
        </div>

        <div className="mb-4">
          <ProductSearch onSelect={addPicked} />
          <p className="mt-1.5 text-[11px] text-stone-400">
            Начните вводить название — поиск идёт по вашим продуктам и базе Open Food Facts.
          </p>
        </div>

        {ingredients.length === 0 ? (
          <div className="rounded-xl border border-dashed border-stone-300 px-4 py-8 text-center text-sm text-stone-500">
            Добавьте ингредиенты через поиск или вручную.
          </div>
        ) : (
          <div className="space-y-3">
            {ingredients.map((item) => {
              const factor = item.grams / 100;
              return (
                <div key={item.key} className="rounded-xl border border-stone-200 bg-stone-50/60 p-3">
                  <div className="flex items-start gap-2">
                    <input
                      value={item.name}
                      onChange={(event) => updateIngredient(item.key, { name: event.target.value })}
                      placeholder="Название ингредиента"
                      className="field flex-1"
                    />
                    <button
                      type="button"
                      onClick={() => removeIngredient(item.key)}
                      aria-label="Удалить ингредиент"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-stone-400 transition hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
                    <label className="block">
                      <span className="mb-1 block text-[10px] font-medium uppercase tracking-wide text-stone-400">
                        Граммы
                      </span>
                      <input
                        type="number"
                        min={0}
                        step={1}
                        value={item.grams || ""}
                        onChange={(event) =>
                          updateIngredient(item.key, { grams: num(event.target.value, 0) })
                        }
                        className="field h-9 px-2 text-sm"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-[10px] font-medium uppercase tracking-wide text-stone-400">
                        Ккал / 100 г
                      </span>
                      <input
                        type="number"
                        min={0}
                        step={1}
                        value={item.kcal100 || ""}
                        onChange={(event) =>
                          updateIngredient(item.key, { kcal100: num(event.target.value, 0) })
                        }
                        className="field h-9 px-2 text-sm"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-[10px] font-medium uppercase tracking-wide text-protein-ink">
                        Белки
                      </span>
                      <input
                        type="number"
                        min={0}
                        step={0.1}
                        value={item.protein100 || ""}
                        onChange={(event) =>
                          updateIngredient(item.key, { protein100: num(event.target.value, 0) })
                        }
                        className="field h-9 px-2 text-sm"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-[10px] font-medium uppercase tracking-wide text-fat-ink">
                        Жиры
                      </span>
                      <input
                        type="number"
                        min={0}
                        step={0.1}
                        value={item.fat100 || ""}
                        onChange={(event) =>
                          updateIngredient(item.key, { fat100: num(event.target.value, 0) })
                        }
                        className="field h-9 px-2 text-sm"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-[10px] font-medium uppercase tracking-wide text-carbs-ink">
                        Углеводы
                      </span>
                      <input
                        type="number"
                        min={0}
                        step={0.1}
                        value={item.carbs100 || ""}
                        onChange={(event) =>
                          updateIngredient(item.key, { carbs100: num(event.target.value, 0) })
                        }
                        className="field h-9 px-2 text-sm"
                      />
                    </label>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-stone-500">
                    <span className="font-semibold text-kcal-ink">
                      {formatNumber(item.kcal100 * factor, 0)} ккал
                    </span>
                    <span className="text-protein-ink">Б {formatNumber(item.protein100 * factor, 1)}</span>
                    <span className="text-fat-ink">Ж {formatNumber(item.fat100 * factor, 1)}</span>
                    <span className="text-carbs-ink">У {formatNumber(item.carbs100 * factor, 1)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm">
          <span className="font-medium text-kcal-ink">
            Итого: {formatNumber(totals.kcal, 0)} ккал
          </span>
          <span className="text-xs text-emerald-800/70">
            {formatNumber(totals.grams, 0)} г · Б {formatNumber(totals.protein, 1)} · Ж{" "}
            {formatNumber(totals.fat, 1)} · У {formatNumber(totals.carbs, 1)}
          </span>
          {servings > 0 ? (
            <span className="ml-auto text-xs font-medium text-kcal-ink">
              {formatNumber(totals.kcal / servings, 0)} ккал / порция
            </span>
          ) : null}
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="text-base font-semibold text-stone-900">Теги</h2>
        <p className="mt-0.5 text-xs text-stone-500">
          Через запятую. По тегам можно фильтровать рецепты.
        </p>
        <input
          value={tagsInput}
          onChange={(event) => setTagsInput(event.target.value)}
          placeholder="завтрак, высокий белок, быстро"
          className="field mt-3"
        />
        {availableTags.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {availableTags.map((tag) => {
              const active = tags.includes(tag.name);
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => toggleTag(tag.name)}
                  className={
                    active
                      ? "rounded-full px-2.5 py-1 text-[11px] font-medium"
                      : "rounded-full border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-500 hover:border-stone-300"
                  }
                  style={
                    active ? { backgroundColor: tag.color, color: tagTextColor(tag.color) } : undefined
                  }
                >
                  {tag.name}
                </button>
              );
            })}
          </div>
        ) : null}
        {tags.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <Badge key={tag} tone="neutral">
                {tag}
              </Badge>
            ))}
          </div>
        ) : null}
      </Card>

      {error ? (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {pending ? "Сохраняем…" : initial ? "Сохранить изменения" : "Сохранить рецепт"}
        </Button>
        <Link href={initial ? `/recipes/view/?id=${initial.id}` : "/recipes"}>
          <Button type="button" variant="ghost" size="lg">
            Отмена
          </Button>
        </Link>
      </div>
    </form>
  );
}
