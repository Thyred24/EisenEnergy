import { getProducts, type Product } from "@/content/products";
import type { Locale } from "@/i18n/config";
import type { Store, ProductOverride } from "../store/types";

export interface CatalogProduct extends Product { published: boolean }

export function applyOverrides(list: Product[], overrides: ProductOverride[]): CatalogProduct[] {
  const map = new Map(overrides.map((o) => [o.productId, o]));
  return list.map((p) => {
    const o = map.get(p.id);
    return { ...p, pricing: o?.pricing ?? p.pricing, stock: o?.stock ?? p.stock, published: o?.published ?? true };
  });
}

/**
 * Yönetim panelindeki fiyat/stok/yayın değişiklikleriyle birleştirilmiş katalog.
 * Ürün metinleri istenen dilde döner; fiyat ve stok dilden bağımsızdır.
 */
export async function getCatalog(store: Store, opts: { includeUnpublished?: boolean; locale?: Locale } = {}) {
  const all = applyOverrides(getProducts(opts.locale ?? "tr"), await store.all("productOverrides"));
  return opts.includeUnpublished ? all : all.filter((p) => p.published);
}

export async function getCatalogProduct(store: Store, slug: string, locale: Locale = "tr") {
  return (await getCatalog(store, { locale })).find((p) => p.slug === slug) ?? null;
}
