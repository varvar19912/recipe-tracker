"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { searchOffProducts, type OffProduct } from "@/lib/off";
import type { ProductInput } from "@/lib/types";

export type ProductListItem = {
  id: string;
  name: string;
  brand: string | null;
  kcal100: number;
  protein100: number;
  fat100: number;
  carbs100: number;
  isBasic: boolean;
  source: string;
  barcode: string | null;
};

const productSchema = z.object({
  name: z.string().trim().min(2, "Название слишком короткое").max(140),
  brand: z.string().trim().max(80).optional(),
  kcal100: z.number().min(0).max(10_000),
  protein100: z.number().min(0).max(1_000),
  fat100: z.number().min(0).max(1_000),
  carbs100: z.number().min(0).max(1_000),
  barcode: z.string().trim().max(30).optional(),
});

const offSchema = z.object({
  offId: z.string().min(1),
  name: z.string().trim().min(1).max(140),
  brand: z.string().optional(),
  barcode: z.string().optional(),
  kcal100: z.number().min(0).max(10_000),
  protein100: z.number().min(0).max(1_000),
  fat100: z.number().min(0).max(1_000),
  carbs100: z.number().min(0).max(1_000),
});

export type ProductsSearchResult = {
  local: ProductListItem[];
  off: OffProduct[];
  offError?: boolean;
};

export async function searchProductsAction(query: string): Promise<ProductsSearchResult> {
  const user = await requireUser();
  const trimmed = query.trim();

  const allLocal = await prisma.product.findMany({
    where: { OR: [{ isBasic: true }, { createdById: user.id }] },
    orderBy: [{ isBasic: "desc" }, { name: "asc" }],
    take: 300,
  });

  const needle = trimmed.toLowerCase();
  const local = (needle
    ? allLocal.filter(
        (product) =>
          product.name.toLowerCase().includes(needle) ||
          (product.brand ?? "").toLowerCase().includes(needle),
      )
    : allLocal
  )
    .slice(0, 30)
    .map((product) => ({
      id: product.id,
      name: product.name,
      brand: product.brand,
      kcal100: product.kcal100,
      protein100: product.protein100,
      fat100: product.fat100,
      carbs100: product.carbs100,
      isBasic: product.isBasic,
      source: product.source,
      barcode: product.barcode,
    }));

  if (trimmed.length < 2) {
    return { local, off: [] };
  }

  const off = await searchOffProducts(trimmed, 20);
  return { local, off };
}

export async function saveOffProductAction(input: OffProduct): Promise<{
  product?: ProductListItem;
  error?: string;
}> {
  const user = await requireUser();
  const parsed = offSchema.safeParse(input);
  if (!parsed.success) return { error: "Некорректные данные продукта" };

  const data = parsed.data;
  const product = await prisma.product.upsert({
    where: { offId: data.offId },
    create: {
      offId: data.offId,
      name: data.name,
      brand: data.brand || null,
      barcode: data.barcode || null,
      kcal100: data.kcal100,
      protein100: data.protein100,
      fat100: data.fat100,
      carbs100: data.carbs100,
      source: "off",
      createdById: user.id,
    },
    update: {
      name: data.name,
      brand: data.brand || null,
      barcode: data.barcode || null,
      kcal100: data.kcal100,
      protein100: data.protein100,
      fat100: data.fat100,
      carbs100: data.carbs100,
    },
  });

  revalidatePath("/products");
  return { product: toListItem(product) };
}

export async function createProductAction(input: ProductInput): Promise<{
  product?: ProductListItem;
  error?: string;
}> {
  const user = await requireUser();
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Проверьте данные продукта" };
  }

  const product = await prisma.product.create({
    data: {
      ...parsed.data,
      brand: parsed.data.brand || null,
      barcode: parsed.data.barcode || null,
      source: "custom",
      createdById: user.id,
    },
  });

  revalidatePath("/products");
  return { product: toListItem(product) };
}

export async function deleteProductAction(productId: string): Promise<{ ok?: boolean; error?: string }> {
  const user = await requireUser();
  const product = await prisma.product.findFirst({
    where: { id: productId, createdById: user.id, isBasic: false },
  });
  if (!product) return { error: "Можно удалять только свои продукты" };

  await prisma.product.delete({ where: { id: productId } });
  revalidatePath("/products");
  return { ok: true };
}

function toListItem(product: {
  id: string;
  name: string;
  brand: string | null;
  kcal100: number;
  protein100: number;
  fat100: number;
  carbs100: number;
  isBasic: boolean;
  source: string;
  barcode: string | null;
}): ProductListItem {
  return {
    id: product.id,
    name: product.name,
    brand: product.brand,
    kcal100: product.kcal100,
    protein100: product.protein100,
    fat100: product.fat100,
    carbs100: product.carbs100,
    isBasic: product.isBasic,
    source: product.source,
    barcode: product.barcode,
  };
}
