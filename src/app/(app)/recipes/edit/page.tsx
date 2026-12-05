"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeft } from "lucide-react";

import { RecipeForm, type RecipeFormInitial } from "@/components/recipe-form";
import { Button, PageHeader } from "@/components/ui";
import { getRecipe, listTags } from "@/lib/local/repo";

function EditRecipe() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id") ?? "";

  const data = useLiveQuery(async () => {
    if (!id) return { recipe: null, tags: await listTags() };
    const [recipe, tags] = await Promise.all([getRecipe(id), listTags()]);
    return { recipe, tags };
  }, [id]);

  if (!data) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-64 animate-pulse rounded-lg bg-stone-200/70" />
        <div className="h-96 animate-pulse rounded-2xl bg-stone-200/50" />
      </div>
    );
  }

  if (!data.recipe) {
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

  const recipe = data.recipe;
  const initial: RecipeFormInitial = {
    id: recipe.id,
    title: recipe.title,
    description: recipe.description ?? "",
    comment: recipe.comment ?? "",
    category: recipe.category ?? null,
    videoUrl: recipe.videoUrl ?? "",
    servings: recipe.servings,
    cookTimeMin: recipe.cookTimeMin,
    tags: recipe.tags.map((tag) => tag.name),
    ingredients: recipe.ingredients.map((ingredient) => {
      const factor = ingredient.grams > 0 ? 100 / ingredient.grams : 0;
      return {
        productId: ingredient.productId,
        name: ingredient.name,
        grams: ingredient.grams,
        kcal100: Math.round(ingredient.kcal * factor * 10) / 10,
        protein100: Math.round(ingredient.protein * factor * 10) / 10,
        fat100: Math.round(ingredient.fat * factor * 10) / 10,
        carbs100: Math.round(ingredient.carbs * factor * 10) / 10,
      };
    }),
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Редактировать рецепт" description={recipe.title} />
      <RecipeForm initial={initial} availableTags={data.tags} />
    </div>
  );
}

export default function EditRecipePage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-8 w-64 animate-pulse rounded-lg bg-stone-200/70" />
          <div className="h-96 animate-pulse rounded-2xl bg-stone-200/50" />
        </div>
      }
    >
      <EditRecipe />
    </Suspense>
  );
}
