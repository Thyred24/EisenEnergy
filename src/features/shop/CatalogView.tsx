"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Link, useBasePath, useI18n } from "@/i18n/client";
import { getCategories, type CategorySlug } from "@/content/products";
import { intlLocale } from "@/i18n/config";
import type { CatalogProduct } from "@/lib/services/catalog";
import { PageHero } from "@/components/PageHero";
import { Icon } from "@/components/Icon";
import { ProductCard } from "./ProductCard";

type Sort = "featured" | "price-asc" | "price-desc" | "name";

export function CatalogView({ products, initialCategory, initialQuery }: { products: CatalogProduct[]; initialCategory?: string; initialQuery?: string }) {
  const router = useRouter();
  const { m, fmt, locale, href } = useI18n();
  // URL senkronizasyonu dil önekini korur
  const pathname = href(useBasePath());
  const s = m.shop;
  const categories = useMemo(() => getCategories(locale), [locale]);
  const coll = intlLocale[locale];
  const [cat, setCat] = useState<CategorySlug | "all">(categories.some((c) => c.slug === initialCategory) ? (initialCategory as CategorySlug) : "all");
  const [q, setQ] = useState(initialQuery ?? "");
  const [tech, setTech] = useState<string>("all");
  const [stock, setStock] = useState<"all" | "available">("all");
  const [pricing, setPricing] = useState<"all" | "price" | "quote">("all");
  const [sort, setSort] = useState<Sort>("featured");
  const [showFilters, setShowFilters] = useState(false);

  const techs = useMemo(() => Array.from(new Set(products.map((p) => p.technology))), [products]);

  const syncUrl = (nextCat: string, nextQ: string) => {
    const sp = new URLSearchParams();
    if (nextCat !== "all") sp.set("kategori", nextCat);
    if (nextQ.trim()) sp.set("q", nextQ.trim());
    const s = sp.toString();
    router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false });
  };

  const filtered = useMemo(() => {
    const term = q.trim().toLocaleLowerCase(coll);
    const list = products.filter((p) => {
      if (cat !== "all" && p.category !== cat) return false;
      if (tech !== "all" && p.technology !== tech) return false;
      if (stock === "available" && (p.stock === "out_of_stock")) return false;
      if (pricing !== "all" && p.pricing.mode !== pricing) return false;
      if (term) {
        const hay = [p.name, p.summary, p.technology, ...p.useCases].join(" ").toLocaleLowerCase(coll);
        if (!term.split(/\s+/).every((t) => hay.includes(t))) return false;
      }
      return true;
    });
    const price = (p: CatalogProduct) => (p.pricing.mode === "price" ? p.pricing.amount : Number.POSITIVE_INFINITY);
    if (sort === "price-asc") list.sort((a, b) => price(a) - price(b));
    if (sort === "price-desc") list.sort((a, b) => (price(b) === Infinity ? -1 : price(a) === Infinity ? 1 : price(b) - price(a)));
    if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name, coll));
    if (sort === "featured") list.sort((a, b) => Number(!!b.featured) - Number(!!a.featured));
    return list;
  }, [products, cat, q, tech, stock, pricing, sort, coll]);

  const counts = useMemo(() => Object.fromEntries(categories.map((c) => [c.slug, products.filter((p) => p.category === c.slug).length])), [products, categories]);
  const activeFilters = (cat !== "all" ? 1 : 0) + (tech !== "all" ? 1 : 0) + (stock !== "all" ? 1 : 0) + (pricing !== "all" ? 1 : 0);
  const reset = () => { setCat("all"); setTech("all"); setStock("all"); setPricing("all"); setQ(""); syncUrl("all", ""); };

  return (
    <>
      <PageHero eyebrow={s.catalogEyebrow} title={<><span className="metal">{s.catalogTitleA}</span> <span className="accent">{s.catalogTitleB}</span></>} crumbs={[{ label: m.nav.products }]}
        lead={s.catalogLead}>
        <div className="notice notice--amber" style={{ marginTop: 24, maxWidth: 760 }}>
          <Icon name="info" />
          <span><strong>{s.sampleCatalogTitle}</strong> {s.sampleCatalog}</span>
        </div>
      </PageHero>
      <section className="section section--tight" style={{ paddingTop: 0 }}>
        <div className="container catalog">
          <aside id="filtreler" className={`filters ${showFilters ? "open" : ""}`} aria-label={s.filters}>
            <div>
              <h3>{s.category}</h3>
              <div className="filter-list">
                <button className="filter-btn" aria-pressed={cat === "all"} onClick={() => { setCat("all"); syncUrl("all", q); }}>{m.common.all} <small>{products.length}</small></button>
                {categories.map((c) => (
                  <button key={c.slug} className="filter-btn" aria-pressed={cat === c.slug} onClick={() => { setCat(c.slug); syncUrl(c.slug, q); }} disabled={!counts[c.slug]}>
                    {c.name} <small>{counts[c.slug]}</small>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <h3>{s.technology}</h3>
              <select className="select" value={tech} onChange={(e) => setTech(e.target.value)} aria-label={s.technology}>
                <option value="all">{m.common.all}</option>
                {techs.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <h3>{s.salesType}</h3>
              <div className="segmented" role="group" aria-label={s.salesType}>
                {([["all", m.common.all], ["price", s.priced], ["quote", s.quoteBadge]] as const).map(([v, l]) => (
                  <button key={v} aria-pressed={pricing === v} onClick={() => setPricing(v)}>{l}</button>
                ))}
              </div>
            </div>
            <label className="check" htmlFor="avail"><input id="avail" type="checkbox" checked={stock === "available"} onChange={(e) => setStock(e.target.checked ? "available" : "all")} /><span>{s.availableOnly}</span></label>
            {activeFilters > 0 && <button className="btn btn--quiet btn--sm" onClick={reset}><Icon name="close" /> {s.clearFilters}</button>}
          </aside>
          <div>
            <div className="catalog-bar">
              <div className="search">
                <Icon name="search" />
                <input className="input" type="search" placeholder={s.searchPh} value={q} onChange={(e) => setQ(e.target.value)} onBlur={() => syncUrl(cat, q)} aria-label={s.searchAria} />
              </div>
              <div className="row">
                <button className="btn btn--ghost btn--sm filter-toggle" onClick={() => setShowFilters((v) => !v)} aria-expanded={showFilters} aria-controls="filtreler"><Icon name="filter" /> {s.filters}{activeFilters ? ` (${activeFilters})` : ""}</button>
                <select className="select" style={{ height: 38, width: "auto" }} value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label={s.sort}>
                  <option value="featured">{s.sortFeatured}</option>
                  <option value="price-asc">{s.sortPriceAsc}</option>
                  <option value="price-desc">{s.sortPriceDesc}</option>
                  <option value="name">{s.sortName}</option>
                </select>
              </div>
            </div>
            <p className="muted" style={{ fontSize: ".85rem", marginBottom: 16 }} aria-live="polite">{fmt(s.listed, { n: filtered.length })}</p>
            {filtered.length ? (
              <div className="product-grid">{filtered.map((p, i) => <ProductCard key={p.id} product={p} delay={Math.min(i, 6) * 50} />)}</div>
            ) : (
              <div className="empty">
                <span className="icon-badge"><Icon name="search" /></span>
                <strong>{s.noResults}</strong>
                <p>{s.noResultsText}</p>
                <div className="row" style={{ justifyContent: "center" }}>
                  <button className="btn btn--ghost" onClick={reset}>{s.clearFilters}</button>
                  <Link className="btn btn--primary" href="/proje-olustur">{s.buildProject}</Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

