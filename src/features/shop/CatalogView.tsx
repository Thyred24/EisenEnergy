"use client";
import { useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { categories, type CategorySlug } from "@/content/products";
import type { CatalogProduct } from "@/lib/services/catalog";
import { PageHero } from "@/components/PageHero";
import { Icon } from "@/components/Icon";
import { ProductCard } from "./ProductCard";

type Sort = "featured" | "price-asc" | "price-desc" | "name";

export function CatalogView({ products, initialCategory, initialQuery }: { products: CatalogProduct[]; initialCategory?: string; initialQuery?: string }) {
  const router = useRouter();
  const pathname = usePathname();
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
    const term = q.trim().toLocaleLowerCase("tr-TR");
    const list = products.filter((p) => {
      if (cat !== "all" && p.category !== cat) return false;
      if (tech !== "all" && p.technology !== tech) return false;
      if (stock === "available" && (p.stock === "out_of_stock")) return false;
      if (pricing !== "all" && p.pricing.mode !== pricing) return false;
      if (term) {
        const hay = [p.name, p.summary, p.technology, ...p.useCases].join(" ").toLocaleLowerCase("tr-TR");
        if (!term.split(/\s+/).every((t) => hay.includes(t))) return false;
      }
      return true;
    });
    const price = (p: CatalogProduct) => (p.pricing.mode === "price" ? p.pricing.amount : Number.POSITIVE_INFINITY);
    if (sort === "price-asc") list.sort((a, b) => price(a) - price(b));
    if (sort === "price-desc") list.sort((a, b) => (price(b) === Infinity ? -1 : price(a) === Infinity ? 1 : price(b) - price(a)));
    if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name, "tr"));
    if (sort === "featured") list.sort((a, b) => Number(!!b.featured) - Number(!!a.featured));
    return list;
  }, [products, cat, q, tech, stock, pricing, sort]);

  const counts = useMemo(() => Object.fromEntries(categories.map((c) => [c.slug, products.filter((p) => p.category === c.slug).length])), [products]);
  const activeFilters = (cat !== "all" ? 1 : 0) + (tech !== "all" ? 1 : 0) + (stock !== "all" ? 1 : 0) + (pricing !== "all" ? 1 : 0);
  const reset = () => { setCat("all"); setTech("all"); setStock("all"); setPricing("all"); setQ(""); syncUrl("all", ""); };

  return (
    <>
      <PageHero eyebrow="Ürün kataloğu" title={<><span className="metal">Batarya ve enerji</span> <span className="accent">ürünleri.</span></>} crumbs={[{ label: "Ürünler" }]}
        lead="Teknik özellikleri inceleyin, sepete ekleyin veya projeye özel ürünler için teklif isteyin.">
        <div className="notice notice--amber" style={{ marginTop: 24, maxWidth: 760 }}>
          <Icon name="info" />
          <span><strong>Örnek katalog:</strong> Listelenen ürünler, teknik değerler ve fiyatlar arayüzü göstermek için hazırlanmıştır. Onaylı ürün verisi eklendiğinde güncellenecektir.</span>
        </div>
      </PageHero>
      <section className="section section--tight" style={{ paddingTop: 0 }}>
        <div className="container catalog">
          <aside id="filtreler" className={`filters ${showFilters ? "open" : ""}`} aria-label="Filtreler">
            <div>
              <h3>Kategori</h3>
              <div className="filter-list">
                <button className="filter-btn" aria-pressed={cat === "all"} onClick={() => { setCat("all"); syncUrl("all", q); }}>Tümü <small>{products.length}</small></button>
                {categories.map((c) => (
                  <button key={c.slug} className="filter-btn" aria-pressed={cat === c.slug} onClick={() => { setCat(c.slug); syncUrl(c.slug, q); }} disabled={!counts[c.slug]}>
                    {c.name} <small>{counts[c.slug]}</small>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <h3>Teknoloji</h3>
              <select className="select" value={tech} onChange={(e) => setTech(e.target.value)} aria-label="Teknoloji">
                <option value="all">Tümü</option>
                {techs.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <h3>Satış şekli</h3>
              <div className="segmented" role="group" aria-label="Satış şekli">
                {([["all", "Tümü"], ["price", "Fiyatlı"], ["quote", "Teklif"]] as const).map(([v, l]) => (
                  <button key={v} aria-pressed={pricing === v} onClick={() => setPricing(v)}>{l}</button>
                ))}
              </div>
            </div>
            <label className="check" htmlFor="avail"><input id="avail" type="checkbox" checked={stock === "available"} onChange={(e) => setStock(e.target.checked ? "available" : "all")} /><span>Yalnızca temin edilebilir ürünler</span></label>
            {activeFilters > 0 && <button className="btn btn--quiet btn--sm" onClick={reset}><Icon name="close" /> Filtreleri temizle</button>}
          </aside>
          <div>
            <div className="catalog-bar">
              <div className="search">
                <Icon name="search" />
                <input className="input" type="search" placeholder="Ürün, teknoloji veya kullanım alanı ara" value={q} onChange={(e) => setQ(e.target.value)} onBlur={() => syncUrl(cat, q)} aria-label="Ürünlerde ara" />
              </div>
              <div className="row">
                <button className="btn btn--ghost btn--sm filter-toggle" onClick={() => setShowFilters((v) => !v)} aria-expanded={showFilters} aria-controls="filtreler"><Icon name="filter" /> Filtreler{activeFilters ? ` (${activeFilters})` : ""}</button>
                <select className="select" style={{ height: 38, width: "auto" }} value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sırala">
                  <option value="featured">Öne çıkanlar</option>
                  <option value="price-asc">Fiyat (artan)</option>
                  <option value="price-desc">Fiyat (azalan)</option>
                  <option value="name">Ada göre</option>
                </select>
              </div>
            </div>
            <p className="muted" style={{ fontSize: ".85rem", marginBottom: 16 }} aria-live="polite">{filtered.length} ürün listeleniyor</p>
            {filtered.length ? (
              <div className="product-grid">{filtered.map((p, i) => <ProductCard key={p.id} product={p} delay={Math.min(i, 6) * 50} />)}</div>
            ) : (
              <div className="empty">
                <span className="icon-badge"><Icon name="search" /></span>
                <strong>Aramanızla eşleşen ürün bulunamadı</strong>
                <p>Filtreleri değiştirmeyi deneyin. İhtiyacınıza uygun hazır ürün yoksa proje oluşturucu ile özel sistem talep edebilirsiniz.</p>
                <div className="row" style={{ justifyContent: "center" }}>
                  <button className="btn btn--ghost" onClick={reset}>Filtreleri temizle</button>
                  <Link className="btn btn--primary" href="/proje-olustur">Proje oluştur</Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

