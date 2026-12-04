import Link from "next/link";
import { BookOpen, Clock, Plus, Search, Video } from "lucide-react";

import { Badge, Button, Card, EmptyState, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatNumber, plural } from "@/lib/utils";

type SortKey = "new" | "kcal-asc" | "kcal-desc" | "protein-desc" | "time-asc" | "title";

const SORTS: { value: SortKey; label: string }[] = [
  { value: "new", label: "Сначала новые" },
  { value: "kcal-asc", label: "Калории: по возрастанию" },
  { value: "kcal-desc", label: "Калории: по убыванию" },
  { value: "protein-desc", label: "Больше белка" },
  { value: "time-asc", label: "Быстрее готовить" },
  { value: "title", label: "По алфавиту" },
];

export default async function RecipesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; sort?: string; tag?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const query = (params.q ?? "").trim();
  const sort = (SORTS.some((item) => item.value === params.sort) ? params.sort : "new") as SortKey;
  const tagId = params.tag ?? "";

  const [recipes, tags] = await Promise.all([
    prisma.recipe.findMany({
      where: { userId: user.id },
      include: { tags: { include: { tag: true } } },
    }),
    prisma.tag.findMany({ where: { userId: user.id }, orderBy: { name: "asc" } }),
  ]);

  const needle = query.toLowerCase();
  const filtered = recipes
    .filter((recipe) => {
      if (tagId && !recipe.tags.some((item) => item.tagId === tagId)) return false;
      if (!needle) return true;
      return (
        recipe.title.toLowerCase().includes(needle) ||
        (recipe.description ?? "").toLowerCase().includes(needle) ||
        recipe.tags.some((item) => item.tag.name.toLowerCase().includes(needle))
      );
    })
    .sort((a, b) => {
      const aPerServing = a.totalKcal / a.servings;
      const bPerServing = b.totalKcal / b.servings;
      switch (sort) {
        case "kcal-asc":
          return aPerServing - bPerServing;
        case "kcal-desc":
          return bPerServing - aPerServing;
        case "protein-desc":
          return b.totalProtein / b.servings - a.totalProtein / a.servings;
        case "time-asc":
          return (a.cookTimeMin ?? 9999) - (b.cookTimeMin ?? 9999);
        case "title":
          return a.title.localeCompare(b.title, "ru");
        default:
          return b.createdAt.getTime() - a.createdAt.getTime();
      }
    });

  const activeFilters = Boolean(query || tagId || sort !== "new");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Рецепты"
        description={`${recipes.length} ${plural(recipes.length, "рецепт", "рецепта", "рецептов")} в вашей коллекции`}
        action={
          <Link href="/recipes/new">
            <Button>
              <Plus className="h-4 w-4" />
              Новый рецепт
            </Button>
          </Link>
        }
      />

      <Card className="p-3">
        <form method="get" className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="search"
              name="q"
              defaultValue={query}
              placeholder="Поиск по названию, описанию или тегу"
              className="field pl-9"
            />
          </div>
          <select name="sort" defaultValue={sort} className="field sm:w-56">
            {SORTS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          <select name="tag" defaultValue={tagId} className="field sm:w-44">
            <option value="">Все теги</option>
            {tags.map((tag) => (
              <option key={tag.id} value={tag.id}>
                {tag.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="inline-flex h-10 items-center justify-center rounded-xl bg-stone-900 px-4 text-sm font-medium text-white transition hover:bg-stone-800"
          >
            Показать
          </button>
          {activeFilters ? (
            <Link
              href="/recipes"
              className="inline-flex h-10 items-center justify-center rounded-xl px-3 text-sm text-stone-500 hover:bg-stone-100"
            >
              Сбросить
            </Link>
          ) : null}
        </form>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-8 w-8" />}
          title={recipes.length === 0 ? "Здесь появятся ваши рецепты" : "Ничего не найдено"}
          description={
            recipes.length === 0
              ? "Добавьте первый рецепт: ингредиенты, КБЖУ посчитается автоматически, а видео можно прикрепить ссылкой."
              : "Попробуйте изменить запрос или сбросить фильтры."
          }
          action={
            recipes.length === 0 ? (
              <Link href="/recipes/new">
                <Button>
                  <Plus className="h-4 w-4" />
                  Добавить рецепт
                </Button>
              </Link>
            ) : (
              <Link href="/recipes">
                <Button variant="outline">Сбросить фильтры</Button>
              </Link>
            )
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((recipe) => {
            const perServing = {
              kcal: recipe.totalKcal / recipe.servings,
              protein: recipe.totalProtein / recipe.servings,
              fat: recipe.totalFat / recipe.servings,
              carbs: recipe.totalCarbs / recipe.servings,
            };
            const per100Kcal = recipe.totalGrams > 0 ? (recipe.totalKcal / recipe.totalGrams) * 100 : 0;

            return (
              <Link
                key={recipe.id}
                href={`/recipes/${recipe.id}`}
                className="surface group flex flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-2">
                  <h2 className="line-clamp-2 font-semibold leading-snug text-stone-900 group-hover:text-emerald-700">
                    {recipe.title}
                  </h2>
                  {recipe.videoUrl ? (
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
                      <Video className="h-3.5 w-3.5" />
                    </span>
                  ) : null}
                </div>

                {recipe.description ? (
                  <p className="mt-1.5 line-clamp-2 text-sm text-stone-500">{recipe.description}</p>
                ) : null}

                <div className="mt-4 flex items-end justify-between gap-2">
                  <div>
                    <p className="text-2xl font-semibold leading-none tabular-nums text-stone-900">
                      {formatNumber(perServing.kcal, 0)}
                      <span className="ml-1 text-xs font-normal text-stone-400">ккал / порция</span>
                    </p>
                    <p className="mt-1 text-xs text-stone-400">
                      {formatNumber(per100Kcal, 0)} ккал / 100 г · {formatNumber(recipe.servings, 1)}{" "}
                      {plural(recipe.servings, "порция", "порции", "порций")}
                    </p>
                  </div>
                  {recipe.cookTimeMin ? (
                    <span className="inline-flex items-center gap-1 text-xs text-stone-400">
                      <Clock className="h-3.5 w-3.5" />
                      {recipe.cookTimeMin} мин
                    </span>
                  ) : null}
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  <Badge tone="blue">Б {formatNumber(perServing.protein, 1)}</Badge>
                  <Badge tone="amber">Ж {formatNumber(perServing.fat, 1)}</Badge>
                  <Badge tone="purple">У {formatNumber(perServing.carbs, 1)}</Badge>
                </div>

                {recipe.tags.length > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {recipe.tags.map((item) => (
                      <span
                        key={item.tagId}
                        className="rounded-full px-2 py-0.5 text-[11px] font-medium text-white"
                        style={{ backgroundColor: item.tag.color }}
                      >
                        {item.tag.name}
                      </span>
                    ))}
                  </div>
                ) : null}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
