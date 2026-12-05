"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { Apple, Database } from "lucide-react";

import { AddProductPanel, RemoveProductButton } from "@/components/product-forms";
import { Badge, Card, PageHeader } from "@/components/ui";
import { listBasicProducts, listMyProducts } from "@/lib/local/repo";
import { formatNumber } from "@/lib/utils";

export default function ProductsPage() {
  const data = useLiveQuery(async () => {
    const [myProducts, basicProducts] = await Promise.all([listMyProducts(), listBasicProducts()]);
    return { myProducts, basicProducts };
  }, []);

  if (!data) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-40 animate-pulse rounded-lg bg-stone-200/70" />
        <div className="h-40 animate-pulse rounded-2xl bg-stone-200/50" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Продукты"
        description="Свои продукты и база простых продуктов для расчёта КБЖУ и подбора рациона."
      />

      <AddProductPanel />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4">
            <h2 className="flex items-center gap-2 font-semibold text-stone-900">
              <Apple className="h-4 w-4 text-stone-400" />
              Мои продукты
            </h2>
            <span className="text-xs text-stone-400">{data.myProducts.length}</span>
          </div>
          {data.myProducts.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-stone-500">
              Пока пусто. Сохраните продукт из Open Food Facts или добавьте свой.
            </p>
          ) : (
            <ul className="max-h-[34rem] divide-y divide-stone-100 overflow-y-auto">
              {data.myProducts.map((product) => (
                <li key={product.id} className="flex items-center gap-3 px-5 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-stone-800">{product.name}</p>
                    <p className="mt-0.5 text-[11px] text-stone-400">
                      {product.brand ? `${product.brand} · ` : ""}
                      Б {formatNumber(product.protein100, 1)} · Ж {formatNumber(product.fat100, 1)} · У{" "}
                      {formatNumber(product.carbs100, 1)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold tabular-nums text-stone-700">
                      {formatNumber(product.kcal100, 0)}
                    </p>
                    <p className="text-[10px] text-stone-400">ккал / 100 г</p>
                  </div>
                  <RemoveProductButton productId={product.id} />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4">
            <h2 className="flex items-center gap-2 font-semibold text-stone-900">
              <Database className="h-4 w-4 text-stone-400" />
              Базовые продукты
            </h2>
            <span className="text-xs text-stone-400">{data.basicProducts.length}</span>
          </div>
          <ul className="max-h-[34rem] divide-y divide-stone-100 overflow-y-auto">
            {data.basicProducts.map((product) => (
              <li key={product.id} className="flex items-center gap-3 px-5 py-3">
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 truncate text-sm font-medium text-stone-800">
                    {product.name}
                    <Badge tone="green">база</Badge>
                  </p>
                  <p className="mt-0.5 text-[11px] text-stone-400">
                    Б {formatNumber(product.protein100, 1)} · Ж {formatNumber(product.fat100, 1)} · У{" "}
                    {formatNumber(product.carbs100, 1)}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-semibold tabular-nums text-stone-700">
                    {formatNumber(product.kcal100, 0)}
                  </p>
                  <p className="text-[10px] text-stone-400">ккал / 100 г</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
