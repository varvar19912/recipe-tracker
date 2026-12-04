import type { Metadata } from "next";

import { RecipeForm } from "@/components/recipe-form";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Новый рецепт" };

export default async function NewRecipePage() {
  const user = await requireUser();
  const tags = await prisma.tag.findMany({
    where: { userId: user.id },
    orderBy: { name: "asc" },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Новый рецепт"
        description="Добавьте ингредиенты — калории и БЖУ посчитаются автоматически."
      />
      <RecipeForm availableTags={tags} />
    </div>
  );
}
