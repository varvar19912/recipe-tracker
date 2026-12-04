export type OffProduct = {
  offId: string;
  name: string;
  brand?: string;
  barcode?: string;
  kcal100: number;
  protein100: number;
  fat100: number;
  carbs100: number;
  imageUrl?: string;
};

const USER_AGENT = "RecipeTracker/0.1 (local educational project)";
const SEARCH_URL = "https://world.openfoodfacts.org/cgi/search.pl";
const PRODUCT_URL = "https://world.openfoodfacts.org/api/v2/product";

function toNumber(value: unknown): number {
  const result = typeof value === "number" ? value : Number(value);
  return Number.isFinite(result) ? result : 0;
}

type OffNutriments = Record<string, unknown> & {
  "energy-kcal_100g"?: unknown;
  energy_100g?: unknown;
  proteins_100g?: unknown;
  fat_100g?: unknown;
  carbohydrates_100g?: unknown;
};

type OffRawProduct = {
  code?: string;
  _id?: string;
  product_name?: string;
  product_name_ru?: string;
  brands?: string;
  image_small_url?: string;
  image_front_small_url?: string;
  nutriments?: OffNutriments;
};

function normalize(raw: OffRawProduct): OffProduct | null {
  const name = (raw.product_name_ru || raw.product_name || "").trim();
  if (!name) return null;

  const nutriments = raw.nutriments ?? {};
  let kcal = toNumber(nutriments["energy-kcal_100g"]);
  if (!kcal) {
    const kj = toNumber(nutriments.energy_100g);
    if (kj) kcal = kj / 4.184;
  }
  if (!kcal || kcal <= 0) return null;

  const offId = String(raw.code || raw._id || "").trim();
  if (!offId) return null;

  return {
    offId,
    name: name.slice(0, 120),
    brand: raw.brands ? raw.brands.split(",")[0].trim().slice(0, 80) : undefined,
    barcode: raw.code,
    kcal100: Math.round(kcal * 10) / 10,
    protein100: Math.round(toNumber(nutriments.proteins_100g) * 10) / 10,
    fat100: Math.round(toNumber(nutriments.fat_100g) * 10) / 10,
    carbs100: Math.round(toNumber(nutriments.carbohydrates_100g) * 10) / 10,
    imageUrl: raw.image_front_small_url || raw.image_small_url || undefined,
  };
}

export async function searchOffProducts(query: string, pageSize = 20): Promise<OffProduct[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const params = new URLSearchParams({
    search_terms: trimmed,
    search_simple: "1",
    action: "process",
    json: "1",
    page_size: String(pageSize),
    lc: "ru",
    fields: "code,product_name,product_name_ru,brands,image_small_url,image_front_small_url,nutriments",
  });

  try {
    const response = await fetch(`${SEARCH_URL}?${params.toString()}`, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
    if (!response.ok) return [];

    const data = (await response.json()) as { products?: OffRawProduct[] };
    const products = Array.isArray(data.products) ? data.products : [];

    return products
      .map(normalize)
      .filter((item): item is OffProduct => item !== null)
      .slice(0, pageSize);
  } catch {
    return [];
  }
}

export async function fetchOffProductByBarcode(barcode: string): Promise<OffProduct | null> {
  const code = barcode.trim();
  if (!/^\d{6,14}$/.test(code)) return null;

  const params = new URLSearchParams({
    fields:
      "code,product_name,product_name_ru,brands,image_small_url,image_front_small_url,nutriments",
  });

  try {
    const response = await fetch(`${PRODUCT_URL}/${code}.json?${params.toString()}`, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
    if (!response.ok) return null;

    const data = (await response.json()) as { status?: number; product?: OffRawProduct };
    if (data.status !== 1 || !data.product) return null;
    return normalize(data.product);
  } catch {
    return null;
  }
}
