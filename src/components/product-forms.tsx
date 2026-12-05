"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Check, Loader2, Plus, Search, Store, Trash2 } from "lucide-react";

import { Button, Field } from "@/components/ui";
import { searchOffProducts, type OffProduct } from "@/lib/off";
import { createProduct, deleteProduct, saveOffProduct } from "@/lib/local/repo";
import { formatNumber, num } from "@/lib/utils";

export function AddProductPanel() {
  const [tab, setTab] = useState<"search" | "custom">("search");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<OffProduct[]>([]);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [offline, setOffline] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const requestId = useRef(0);

  function runSearch(value: string) {
    const trimmed = value.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearched(false);
      return;
    }
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setOffline(true);
      setResults([]);
      setSearched(true);
      return;
    }
    const current = ++requestId.current;
    setSearching(true);
    setOffline(false);
    startTransition(async () => {
      const items = await searchOffProducts(trimmed, 20);
      if (current !== requestId.current) return;
      setResults(items);
      setSearched(true);
      setSearching(false);
    });
  }

  useEffect(() => {
    const timeout = setTimeout(() => runSearch(query), 450);
    return () => clearTimeout(timeout);
  }, [query]);

  function saveOff(product: OffProduct) {
    setSavingId(product.offId);
    setError(null);
    setMessage(null);
    startTransition(async () => {
      const result = await saveOffProduct(product);
      setSavingId(null);
      if (result.error) {
        setError(result.error);
        return;
      }
      setMessage(`«${product.name}» добавлен в мои продукты`);
    });
  }

  function saveCustom(formData: FormData) {
    setError(null);
    setMessage(null);
    startTransition(async () => {
      const result = await createProduct({
        name: String(formData.get("name") ?? ""),
        brand: String(formData.get("brand") ?? "") || undefined,
        kcal100: num(formData.get("kcal100"), 0),
        protein100: num(formData.get("protein100"), 0),
        fat100: num(formData.get("fat100"), 0),
        carbs100: num(formData.get("carbs100"), 0),
      });
      if (result.error) {
        setError(result.error);
        return;
      }
      setMessage("Продукт добавлен в мои продукты");
    });
  }

  return (
    <div className="surface p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold text-stone-900">Добавить продукт</h2>
          <p className="mt-0.5 text-xs text-stone-500">
            Найдите в Open Food Facts или создайте свой с КБЖУ на 100 г.
          </p>
        </div>
        <div className="flex rounded-xl border border-stone-200 bg-stone-50 p-1">
          <button
            type="button"
            onClick={() => setTab("search")}
            className={
              tab === "search"
                ? "rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-stone-900 shadow-sm"
                : "rounded-lg px-3 py-1.5 text-xs font-medium text-stone-500"
            }
          >
            Поиск в OFF
          </button>
          <button
            type="button"
            onClick={() => setTab("custom")}
            className={
              tab === "custom"
                ? "rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-stone-900 shadow-sm"
                : "rounded-lg px-3 py-1.5 text-xs font-medium text-stone-500"
            }
          >
            Свой продукт
          </button>
        </div>
      </div>

      {tab === "search" ? (
        <div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Например: творог 5%, овсянка, куриная грудка"
              className="field pl-9 pr-9"
            />
            {searching ? (
              <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-emerald-600" />
            ) : null}
          </div>

          {results.length > 0 ? (
            <div className="mt-3 max-h-80 space-y-1 overflow-y-auto rounded-xl border border-stone-100 p-1">
              {results.map((product) => (
                <div
                  key={product.offId}
                  className="flex items-center justify-between gap-3 rounded-lg px-3 py-2 hover:bg-stone-50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-stone-800">{product.name}</p>
                    <p className="truncate text-[11px] text-stone-400">
                      {product.brand ? `${product.brand} · ` : ""}
                      {formatNumber(product.kcal100, 0)} ккал · Б {formatNumber(product.protein100, 1)} · Ж{" "}
                      {formatNumber(product.fat100, 1)} · У {formatNumber(product.carbs100, 1)}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={savingId === product.offId || pending}
                    onClick={() => saveOff(product)}
                  >
                    {savingId === product.offId ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Plus className="h-3.5 w-3.5" />
                    )}
                    Сохранить
                  </Button>
                </div>
              ))}
            </div>
          ) : null}

          {searched && !searching && results.length === 0 ? (
            <p className="mt-3 flex items-center gap-1.5 rounded-xl bg-stone-50 px-3 py-2.5 text-xs text-stone-500">
              <Store className="h-3.5 w-3.5" />
              {offline
                ? "Нет интернета — поиск в Open Food Facts недоступен. Добавьте продукт вручную."
                : "Ничего не найдено или Open Food Facts недоступен. Добавьте продукт вручную."}
            </p>
          ) : null}
        </div>
      ) : (
        <form action={saveCustom} className="grid gap-3 sm:grid-cols-2">
          <Field label="Название" htmlFor="product-name" className="sm:col-span-2">
            <input id="product-name" name="name" required placeholder="Мой продукт" className="field" />
          </Field>
          <Field label="Бренд" htmlFor="product-brand" className="sm:col-span-2" hint="Необязательно">
            <input id="product-brand" name="brand" placeholder="Бренд" className="field" />
          </Field>
          <Field label="Ккал / 100 г" htmlFor="product-kcal">
            <input id="product-kcal" name="kcal100" type="number" min={0} step={1} required className="field" />
          </Field>
          <Field label="Белки / 100 г" htmlFor="product-protein">
            <input id="product-protein" name="protein100" type="number" min={0} step={0.1} className="field" />
          </Field>
          <Field label="Жиры / 100 г" htmlFor="product-fat">
            <input id="product-fat" name="fat100" type="number" min={0} step={0.1} className="field" />
          </Field>
          <Field label="Углеводы / 100 г" htmlFor="product-carbs">
            <input id="product-carbs" name="carbs100" type="number" min={0} step={0.1} className="field" />
          </Field>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Добавить продукт
            </Button>
          </div>
        </form>
      )}

      {message ? (
        <p className="mt-3 flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
          <Check className="h-3.5 w-3.5" />
          {message}
        </p>
      ) : null}
      {error ? <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p> : null}
    </div>
  );
}

export function RemoveProductButton({ productId }: { productId: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      aria-label="Удалить продукт"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await deleteProduct(productId);
        })
      }
      className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-300 transition hover:bg-red-50 hover:text-red-600"
    >
      {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
    </button>
  );
}
