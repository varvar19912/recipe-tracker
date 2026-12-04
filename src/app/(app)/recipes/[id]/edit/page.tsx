import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { RecipeForm, type RecipeFormInitial } from "@/components/recipe-form";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Редактирование рецепта" };

export default async function EditRecipePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;

  const [recipe, tags] = await Promise.all([
    prisma.recipe.findFirst({
      where: { id, userId: user.id },
      include: { ingredients: { orderBy: { position: "asc" } }, tags: { include: { tag: true } } },
    }),
    prisma.tag.findMany({ where: { userId: user.id }, orderBy: { name: "asc" } }),
  ]);

  if (!recipe) notFound();

  const initial: RecipeFormInitial = {
    id: recipe.id,
    title: recipe.title,
    description: recipe.description ?? "",
    videoUrl: recipe.videoUrl ?? "",
    servings: recipe.servings,
    cookTimeMin: recipe.cookTimeMin,
    tags: recipe.tags.map((item) => item.tag.name),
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
      <RecipeForm initial={initial} availableTags={tags} />
    </div>
  );
}
