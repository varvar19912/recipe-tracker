import Dexie, { type Table } from "dexie";

import type { DiaryEntry, MetaRow, Product, Profile, Recipe } from "./types";

class KitchenDatabase extends Dexie {
  profile!: Table<Profile, string>;
  products!: Table<Product, string>;
  recipes!: Table<Recipe, string>;
  diary!: Table<DiaryEntry, string>;
  meta!: Table<MetaRow, string>;

  constructor() {
    super("kitchen-local");
    this.version(1).stores({
      profile: "id",
      products: "id, name, offId, createdAt",
      recipes: "id, title, createdAt, totalKcal",
      diary: "id, date, createdAt",
      meta: "key",
    });
  }
}

let instance: KitchenDatabase | null = null;

/**
 * IndexedDB доступен только в браузере. На этапе статической сборки
 * страницы рендерятся на сервере, поэтому база создаётся лениво.
 */
export function getDb(): KitchenDatabase {
  if (typeof window === "undefined" || typeof indexedDB === "undefined") {
    throw new Error("Локальная база доступна только в браузере");
  }
  if (!instance) instance = new KitchenDatabase();
  return instance;
}

export function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
