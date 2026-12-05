import { products, type Product } from "@/content/products";
import type { Store, ProductOverride } from "../store/types";

export interface CatalogProduct extends Product { published: boolean }

export function applyOverrides(list: Product[], overrides: ProductOverride[]): CatalogProduct[] {
  const map = new Map(overrides.map((o) => [o.productId, o]));
  return list.map((p) => {
    const o = map.get(p.id);
    return { ...p, pricing: o?.pricing ?? p.pricing, stock: o?.stock ?? p.stock, published: o?.published ?? true };
  });
}

/** Yönetim panelindeki fiyat/stok/yayın değişiklikleriyle birleştirilmiş katalog */
export async function getCatalog(store: Store, opts: { includeUnpublished?: boolean } = {}) {
  const all = applyOverrides(products, await store.all("productOverrides"));
  return opts.includeUnpublished ? all : all.filter((p) => p.published);
}

export async function getCatalogProduct(store: Store, slug: string) {
  return (await getCatalog(store)).find((p) => p.slug === slug) ?? null;
}
