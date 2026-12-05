"use client";

import { useLiveQuery } from "dexie-react-hooks";

import { RecipeForm } from "@/components/recipe-form";
import { PageHeader } from "@/components/ui";
import { listTags } from "@/lib/local/repo";

export default function NewRecipePage() {
  const tags = useLiveQuery(() => listTags(), []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Новый рецепт"
        description="Добавьте ингредиенты — калории и БЖУ посчитаются автоматически."
      />
      {tags ? <RecipeForm availableTags={tags} /> : null}
    </div>
  );
}
