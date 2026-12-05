"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Search, Store, WifiOff } from "lucide-react";

import { searchOffProducts, type OffProduct } from "@/lib/off";
import { searchLocalProducts } from "@/lib/local/repo";
import type { Product } from "@/lib/local/types";
import { cn, formatNumber } from "@/lib/utils";

export type PickedProduct = {
  productId?: string;
  offId?: string;
  name: string;
  brand?: string;
  kcal100: number;
  protein100: number;
  fat100: number;
  carbs100: number;
};

export function ProductSearch({
  onSelect,
  placeholder = "Найти продукт: курица, творог, рис…",
  className,
}: {
  onSelect: (product: PickedProduct) => void;
  placeholder?: string;
  className?: string;
}) {
  const [query, setQuery] = useState("");
  const [local, setLocal] = useState<Product[]>([]);
  const [off, setOff] = useState<OffProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [touched, setTouched] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const requestId = useRef(0);

  useEffect(() => {
    function handleClick(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setLocal([]);
      setOff([]);
      setLoading(false);
      return;
    }

    const current = ++requestId.current;
    setLoading(true);
    setTouched(true);

    const timeout = setTimeout(async () => {
      try {
        const localItems = await searchLocalProducts(trimmed);
        const online = typeof navigator === "undefined" || navigator.onLine;
        const offItems = online ? await searchOffProducts(trimmed, 20) : [];
        if (current !== requestId.current) return;
        setLocal(localItems);
        setOff(offItems);
        setOpen(true);
      } finally {
        if (current === requestId.current) setLoading(false);
      }
    }, 350);

    return () => clearTimeout(timeout);
  }, [query]);

  function pick(product: PickedProduct) {
    onSelect(product);
    setQuery("");
    setLocal([]);
    setOff([]);
    setOpen(false);
  }

  const hasResults = local.length > 0 || off.length > 0;

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
        <input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => query.trim().length >= 2 && setOpen(true)}
          placeholder={placeholder}
          className="field pl-9 pr-9"
        />
        {loading ? (
          <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-emerald-600" />
        ) : null}
      </div>

      {open && query.trim().length >= 2 ? (
        <div className="absolute z-30 mt-1.5 max-h-80 w-full overflow-y-auto rounded-xl border border-stone-200 bg-white p-1.5 shadow-xl">
          {!hasResults && !loading ? (
            <p className="px-3 py-4 text-center text-xs text-stone-400">
              {touched ? "Ничего не найдено. Можно добавить продукт вручную." : ""}
            </p>
          ) : null}

          {local.length > 0 ? (
            <div className="mb-1">
              <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                Мои продукты
              </p>
              {local.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  onClick={() =>
                    pick({
                      productId: product.id,
                      name: product.name,
                      brand: product.brand ?? undefined,
                      kcal100: product.kcal100,
                      protein100: product.protein100,
                      fat100: product.fat100,
                      carbs100: product.carbs100,
                    })
                  }
                  className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-2 text-left text-sm hover:bg-stone-100"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-stone-800">{product.name}</span>
                    {product.brand ? (
                      <span className="block truncate text-[11px] text-stone-400">{product.brand}</span>
                    ) : null}
                  </span>
                  <span className="shrink-0 text-xs tabular-nums text-stone-500">
                    {formatNumber(product.kcal100, 0)} ккал
                  </span>
                </button>
              ))}
            </div>
          ) : null}

          {off.length > 0 ? (
            <div>
              <p className="flex items-center gap-1.5 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                <Store className="h-3 w-3" />
                Open Food Facts
              </p>
              {off.map((product) => (
                <button
                  key={product.offId}
                  type="button"
                  onClick={() =>
                    pick({
                      offId: product.offId,
                      name: product.name,
                      brand: product.brand,
                      kcal100: product.kcal100,
                      protein100: product.protein100,
                      fat100: product.fat100,
                      carbs100: product.carbs100,
                    })
                  }
                  className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-2 text-left text-sm hover:bg-stone-100"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-stone-800">{product.name}</span>
                    <span className="block truncate text-[11px] text-stone-400">
                      {product.brand ? `${product.brand} · ` : ""}
                      Б {formatNumber(product.protein100, 1)} · Ж {formatNumber(product.fat100, 1)} · У{" "}
                      {formatNumber(product.carbs100, 1)}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs tabular-nums text-stone-500">
                    {formatNumber(product.kcal100, 0)} ккал
                  </span>
                </button>
              ))}
            </div>
          ) : null}

          {touched && !loading && local.length === 0 && off.length === 0 ? (
            <p className="flex items-center gap-1.5 px-3 py-2 text-[11px] text-stone-400">
              <WifiOff className="h-3 w-3" />
              Если OFF недоступен — заполните ингредиент вручную ниже.
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
