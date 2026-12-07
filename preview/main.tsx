/**
 * TARAYICI ÖNİZLEMESİ
 * Next.js uygulamasındaki aynı bileşen ve servisleri kullanır. Sunucu API'leri
 * tarayıcı içinde taklit edilir; veriler yalnızca bu tarayıcıda (localStorage)
 * tutulur. Gerçek e-posta / ödeme / veritabanı yoktur.
 */
import { createRoot } from "react-dom/client";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import "../src/styles/tokens.css";
import "../src/styles/base.css";
import "../src/styles/components.css";
import "../src/styles/layout.css";
import "../src/styles/pages.css";
import "../src/styles/admin.css";
import { RouterCtx } from "./shims/router";
import { MemoryStore } from "../src/lib/store/memory";
import type { ServiceDeps, IntegrationStatus } from "../src/lib/services/deps";
import { getCatalog } from "../src/lib/services/catalog";
import { createOrder, trackOrder } from "../src/lib/services/orders";
import { analyzeForCustomer, submitProject, trackProject, confirmVerification, resendVerification } from "../src/lib/services/projects";
import { startOrderVerification, confirmOrderVerification } from "../src/lib/services/orderVerification";
import { previewPromo } from "../src/lib/services/orders";
import { ProjectTrackView } from "../src/features/builder/ProjectTrackView";
import { submitContact } from "../src/lib/services/contact";
import { updateOrder, updateProject, updateProductOverride, setMessageHandled, projectsCsv, ordersCsv, audit, type AdminActor } from "../src/lib/services/admin";
import { interpretWithRules } from "../src/lib/ai/rules";
import { sanitizeProjectInput } from "../src/lib/validation";
import { emptyInput } from "../src/lib/sizing/common";
import type { CatalogProduct } from "../src/lib/services/catalog";

import { Header } from "../src/components/layout/Header";
import { Footer } from "../src/components/layout/Footer";
import { CircuitBackground } from "../src/components/CircuitBackground";
import { RevealObserver } from "../src/components/RevealObserver";
import { CartProvider } from "../src/features/shop/cart";
import { HomeView } from "../src/features/corporate/HomeView";
import { AboutView, QualityView, SolutionsView, SolutionDetailView, FaqView, KnowledgeView, ArticleView, LegalView } from "../src/features/corporate/CorporateViews";
import { ContactView } from "../src/features/corporate/ContactView";
import { NotFoundView } from "../src/features/corporate/NotFoundView";
import { CatalogView } from "../src/features/shop/CatalogView";
import { ProductDetailView } from "../src/features/shop/ProductDetailView";
import { CartPageView } from "../src/features/shop/CartPageView";
import { CheckoutView } from "../src/features/shop/CheckoutView";
import { OrderCompleteView, OrderTrackView } from "../src/features/shop/OrderViews";
import { BuilderPage } from "../src/features/builder/BuilderPage";
import { AdminShell } from "../src/features/admin/AdminShell";
import { LoginView, DashboardView, ProjectsView, ProjectDetailView, OrdersView, OrderDetailView, ProductsAdminView, MessagesView, SettingsView } from "../src/features/admin/AdminViews";
import { getSolution } from "../src/content/solutions";
import { getArticle } from "../src/content/articles";
import { getLegalPage } from "../src/content/legal";
import { I18nProvider } from "../src/i18n/client";
import { getMessages } from "../src/i18n/messages";
import { splitLocale, isLocale, LOCALE_HEADER, type Locale } from "../src/i18n/config";
import type { MailMessage } from "../src/lib/email/templates";

/* ── Bellek deposu (tarayıcıda kalıcı) ─────────────────── */
const KEY = "ee_preview_store_v1";
const store = new MemoryStore(() => { try { localStorage.setItem(KEY, JSON.stringify(store.snapshot())); } catch { /* yok */ } });
try { const raw = localStorage.getItem(KEY); if (raw) store.load(JSON.parse(raw)); } catch { /* yok */ }

/** Önizleme test posta kutusu: hiçbir e-posta gerçek adrese GİTMEZ; iletiler yalnızca bu tarayıcıda tutulur */
const outbox: MailMessage[] = [];
const outboxListeners = new Set<() => void>();
const deps: ServiceDeps = {
  store,
  mailer: { configured: false, canDeliver: true, send: async (m) => { outbox.push(m); outboxListeners.forEach((f) => f()); return { status: "test" }; } },
  payment: { name: "test", mode: "test", label: "Test modu — gerçek ödeme alınmaz" },
  siteUrl: location.origin,
  notify: { projects: ["info@eisenenergy.com"], orders: ["info@eisenenergy.com"] },
  promotions: [],
  locale: "tr",
  verificationSecret: "preview-only-secret-not-for-production-0000",
};
const depsFor = (locale: Locale): ServiceDeps => ({ ...deps, locale });
const integrations: IntegrationStatus = { email: "test", verification: true, promotions: false, payment: "test", paymentLabel: deps.payment.label, ai: false, storage: "memory", adminUsers: false, sessionSecret: false, notifyProjects: deps.notify.projects, notifyOrders: deps.notify.orders };
const DEMO = { email: "demo@eisenenergy.com", password: "onizleme" };
const actor: AdminActor = { email: DEMO.email, name: "Önizleme Yöneticisi", role: "admin" };
const isAuthed = () => { try { return sessionStorage.getItem("ee_preview_admin") === "1"; } catch { return false; } };

/* ── Örnek kayıtlar (yalnızca önizleme) ───────────────── */
async function seed() {
  if ((await store.all("projects")).length || (await store.all("orders")).length) return;
  await submitProject(deps, {
    contact: { name: "Örnek Müşteri", company: "Önizleme Ltd.", email: "ornek@example.com", phone: "+90 500 000 00 00", consent: true, message: "Önizleme amaçlı örnek kayıttır." },
    interpretMode: "rules",
    input: { ...emptyInput(), description: "Karavanımda buzdolabı ve aydınlatmayı 2 gün çalıştırmak istiyorum. Güneş panelim var.", useCase: "mobile-living", loads: [{ id: "a", name: "Buzdolabı", watts: 50, qty: 1, hoursPerDay: 24 }, { id: "b", name: "LED aydınlatma", watts: 10, qty: 6, hoursPerDay: 5 }], autonomyDays: 2, acLoads: "yes", chargeSources: ["solar"], tempMin: -5, tempMax: 38, environment: "vehicle" },
  });
  await createOrder(deps, {
    items: [{ productId: "p-acc-monitor", qty: 1 }, { productId: "p-mm-36", qty: 2 }],
    customer: { name: "Örnek Alıcı", email: "alici@example.com", phone: "+90 500 000 00 01" },
    shippingAddress: { line: "Örnek Mah. Önizleme Cad. No: 1", city: "İstanbul", country: "Türkiye" }, billingSame: true,
    consents: { kvkk: true, distanceSales: true },
  });
}

/* ── Sahte API ─────────────────────────────────────────── */
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "content-type": "application/json" } });
const realFetch = window.fetch.bind(window);
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.pathname + input.search : input.url;
  if (!url.startsWith("/api/")) return realFetch(input, init);
  await new Promise((r) => setTimeout(r, 380));
  const body = init?.body ? JSON.parse(String(init.body)) : {};
  const hv = (init?.headers as Record<string, string> | undefined)?.[LOCALE_HEADER];
  const locale: Locale = isLocale(hv) ? hv : "tr";
  const deps = depsFor(locale);
  const path = url.split("?")[0];
  const res = <T,>(r: { ok: true; data: T } | { ok: false; status: number; error: string; fieldErrors?: unknown }) => (r.ok ? json(r.data) : json({ error: r.error, fieldErrors: r.fieldErrors }, r.status));
  try {
    if (path === "/api/contact") return res(await submitContact(deps, body));
    if (path === "/api/orders") return res(await createOrder(deps, body));
    if (path === "/api/orders/track") return res(await trackOrder(deps, body));
    if (path === "/api/projects/interpret") {
      const r = interpretWithRules(String(body.text ?? ""));
      const clean = sanitizeProjectInput({ ...r.patch }) as unknown as Record<string, unknown>;
      const patch: Record<string, unknown> = {};
      for (const k of Object.keys(r.patch)) patch[k] = clean[k];
      return json({ mode: r.mode, patch, found: r.found });
    }
    if (path === "/api/projects/analyze") { const { issues, customer } = analyzeForCustomer(body.input, locale); return json({ issues, customer }); }
    if (path === "/api/projects/submit") return res(await submitProject(deps, body));
    if (path === "/api/projects/verify") return res(await confirmVerification(deps, body));
    if (path === "/api/orders/verify") return res(await startOrderVerification(deps, body));
    if (path === "/api/orders/verify/confirm") return res(await confirmOrderVerification(deps, body));
    if (path === "/api/projects/resend") return res(await resendVerification(deps, body));
    if (path === "/api/projects/track") { const r = await trackProject(store, body.code, locale); return r.ok ? json(r.data) : json({ error: r.error }, r.status); }
    if (path === "/api/promo") return res(await previewPromo(deps, body));
    if (path === "/api/admin/login") {
      if (String(body.email).toLowerCase() === DEMO.email && body.password === DEMO.password) { try { sessionStorage.setItem("ee_preview_admin", "1"); } catch { /* yok */ } await audit(store, DEMO.email, "login.success", "önizleme"); return json({ ok: true }); }
      return json({ error: "E-posta veya şifre hatalı." }, 401);
    }
    if (path === "/api/admin/logout") { try { sessionStorage.removeItem("ee_preview_admin"); } catch { /* yok */ } return json({ ok: true }); }
    if (!isAuthed()) return json({ error: "Yetkisiz" }, 401);
    const id = path.split("/").pop() as string;
    if (path.startsWith("/api/admin/projects/")) { const r = await updateProject(deps, actor, id, body); return r ? json({ ok: true, statusChanged: r.statusChanged, email: r.email, emailSkipped: r.emailSkipped }) : json({ error: "Bulunamadı" }, 404); }
    if (path.startsWith("/api/admin/orders/")) { const r = await updateOrder(deps, actor, id, body); return r ? json({ ok: true, statusChanged: r.statusChanged, email: r.email }) : json({ error: "Bulunamadı" }, 404); }
    if (path.startsWith("/api/admin/products/")) return (await updateProductOverride(store, actor, id, body)) ? json({ ok: true }) : json({ error: "Bulunamadı" }, 404);
    if (path.startsWith("/api/admin/messages/")) return (await setMessageHandled(store, actor, id, body.handled !== false)) ? json({ ok: true }) : json({ error: "Bulunamadı" }, 404);
  } catch (e) {
    console.error(e);
    return json({ error: "Önizleme hatası" }, 500);
  }
  return json({ error: "Bulunamadı" }, 404);
};

// Dil seçici gerçek sayfa geçişi yapar; önizlemede (hash yönlendirme) aynı sayfanın dil karşılığına geçilir
document.addEventListener("click", (e) => {
  const a = (e.target as HTMLElement).closest?.("a[hreflang]") as HTMLAnchorElement | null;
  if (!a || e.defaultPrevented) return;
  e.preventDefault();
  const u = new URL(a.href, location.href);
  const q = location.hash.includes("?") ? `?${location.hash.split("?")[1]}` : "";
  location.hash = u.pathname + q;
});

// CSV dışa aktarma bağlantıları önizlemede dosya üretir
document.addEventListener("click", async (e) => {
  const a = (e.target as HTMLElement).closest?.("a[href^='/api/admin/export']") as HTMLAnchorElement | null;
  if (!a) return;
  e.preventDefault();
  const type = new URL(a.href, location.href).searchParams.get("type");
  const csv = type === "projects" ? projectsCsv(await store.all("projects")) : ordersCsv(await store.all("orders"));
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  link.download = `eisen-${type}.csv`;
  link.click();
});

/* ── Uygulama ──────────────────────────────────────────── */
function readHash() {
  const h = location.hash.replace(/^#/, "") || "/";
  const [path, search = ""] = h.split("?");
  return { path: path || "/", search };
}

function App() {
  const [{ path: fullPath, search }, setLoc] = useState(readHash);
  const { locale, path } = splitLocale(fullPath);
  const messages = useMemo(() => getMessages(locale), [locale]);
  useEffect(() => { document.documentElement.lang = locale; }, [locale]);
  const [version, setVersion] = useState(0);
  const [catalog, setCatalog] = useState<CatalogProduct[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => { seed().then(() => setReady(true)); }, []);
  useEffect(() => { getCatalog(store, { locale }).then(setCatalog); }, [version, ready, locale]);
  useEffect(() => {
    const on = () => { setLoc(readHash()); window.scrollTo({ top: 0 }); };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  const navigate = useCallback((href: string, replace?: boolean) => {
    const target = `#${href}`;
    if (replace) { history.replaceState(null, "", target); setLoc(readHash()); }
    else { location.hash = href; }
  }, []);
  const refresh = useCallback(() => setVersion((v) => v + 1), []);
  const router = useMemo(() => ({ path: fullPath, search, navigate, refresh }), [fullPath, search, navigate, refresh]);
  const q = new URLSearchParams(search);

  if (!ready) return null;
  const snap = store.snapshot();
  const seg = path.split("/").filter(Boolean);

  let page: ReactNode;
  let admin = false;
  if (seg[0] === "yonetim") {
    admin = true;
    if (seg[1] === "giris" || !isAuthed()) page = <LoginView devHint={DEMO} />;
    else {
      const shell = (c: ReactNode) => (
        <AdminShell user={{ name: actor.name, email: actor.email, role: actor.role }} counts={{ projects: snap.projects.filter((p) => p.status === "new").length, orders: snap.orders.filter((o) => o.status === "received").length, messages: snap.messages.filter((m) => !m.handled).length }}>
          <div className="notice notice--amber" style={{ marginBottom: 18 }}><span>Önizleme / Preview: veriler yalnızca bu tarayıcıda saklanır; e-posta gönderilmez.</span></div>
          {c}
        </AdminShell>
      );
      const proj = seg[1] === "projeler" && seg[2] ? snap.projects.find((p) => p.id === seg[2]) : null;
      const ord = seg[1] === "siparisler" && seg[2] ? snap.orders.find((o) => o.id === seg[2]) : null;
      page = shell(
        !seg[1] ? <DashboardView projects={snap.projects} orders={snap.orders} messages={snap.messages} integrations={integrations} />
        : seg[1] === "projeler" ? (seg[2] ? (proj ? <ProjectDetailView key={proj.updatedAt} project={proj} actor={actor.name} /> : <p>Bulunamadı</p>) : <ProjectsView projects={snap.projects} />)
        : seg[1] === "siparisler" ? (seg[2] ? (ord ? <OrderDetailView key={ord.updatedAt} order={ord} /> : <p>Bulunamadı</p>) : <OrdersView orders={snap.orders} />)
        : seg[1] === "urunler" ? <ProductsAdminView products={catalog.length ? catalog : []} canEdit />
        : seg[1] === "mesajlar" ? <MessagesView messages={snap.messages} />
        : seg[1] === "ayarlar" ? <SettingsView integrations={integrations} emailLog={snap.emailLog} audit={snap.audit} />
        : <p>Bulunamadı</p>,
      );
    }
  } else {
    const published = catalog.filter((p) => p.published);
    const sol = seg[0] === "cozumler" && seg[1] ? getSolution(seg[1], locale) : null;
    const prod = seg[0] === "urunler" && seg[1] ? published.find((p) => p.slug === seg[1]) : null;
    const art = seg[0] === "bilgi-merkezi" && seg[1] ? getArticle(seg[1], locale) : null;
    const legal = seg[0] === "yasal" && seg[1] ? getLegalPage(seg[1], locale) : null;
    page =
      path === "/" ? <HomeView featured={published.filter((p) => p.featured).slice(0, 4)} />
      : path === "/hakkimizda" ? <AboutView />
      : path === "/uretim-ve-kalite" ? <QualityView />
      : path === "/cozumler" ? <SolutionsView />
      : sol ? <SolutionDetailView solution={sol} products={published.filter((p) => p.category === sol.productCategory)} />
      : path === "/urunler" ? <CatalogView key={search} products={published} initialCategory={q.get("kategori") ?? undefined} initialQuery={q.get("q") ?? undefined} />
      : prod ? <ProductDetailView key={prod.id} product={prod} related={published.filter((p) => p.id !== prod.id && p.category === prod.category).slice(0, 3)} />
      : path === "/sepet" ? <CartPageView />
      : path === "/odeme" ? <CheckoutView payment={{ mode: "test", label: deps.payment.label }} verifyEmail />
      : path === "/siparis-tamamlandi" ? <OrderCompleteView number={q.get("no") ?? undefined} />
      : path === "/siparis-takip" ? <OrderTrackView />
      : path === "/proje-takip" ? <ProjectTrackView />
      : path === "/proje-olustur" ? <BuilderPage key={search} initialUseCase={q.get("alan") ?? undefined} />
      : path === "/bilgi-merkezi" ? <KnowledgeView />
      : art ? <ArticleView article={art} />
      : path === "/sss" ? <FaqView />
      : path === "/iletisim" ? <ContactView key={search} topic={q.get("konu") ?? undefined} product={q.get("urun") ?? undefined} />
      : legal ? <LegalView page={legal} />
      : <NotFoundView />;
  }

  return (
    <I18nProvider locale={locale} messages={messages}>
    <RouterCtx.Provider value={router}>
      {admin ? (
        <>{isAuthed() && seg[1] !== "giris" ? null : <CircuitBackground />}<div style={{ position: "relative", zIndex: 1 }} key={version}>{page}</div></>
      ) : (
        <CartProvider catalog={catalog}>
          <a href="#icerik" className="skip-link" onClick={(e) => { e.preventDefault(); document.getElementById("icerik")?.focus(); }}>{messages.common.skip}</a>
          <CircuitBackground />
          <div className="site-shell">
            <Header />
            <main id="icerik" className="site-main" tabIndex={-1} key={path}>{page}</main>
            <Footer />
            <PreviewBadge />
          </div>
          <RevealObserver />
        </CartProvider>
      )}
    </RouterCtx.Provider>
    </I18nProvider>
  );
}

function PreviewBadge() {
  const [open, setOpen] = useState(() => { try { return sessionStorage.getItem("ee_badge") !== "0"; } catch { return true; } });
  const [, force] = useState(0);
  useEffect(() => { const f = () => force((n) => n + 1); outboxListeners.add(f); return () => { outboxListeners.delete(f); }; }, []);
  const last = [...outbox].reverse().find((m) => m.kind === "project.verification" || m.kind === "order.verification");
  const code = last?.text.match(/\n\n(\d{6})\n\n/)?.[1];
  if (!open) return code ? <div style={{ position: "fixed", left: 16, bottom: 16, zIndex: 80, padding: "8px 12px", borderRadius: 12, background: "rgba(26,29,34,.95)", border: "1px solid rgba(226,179,95,.4)", fontSize: ".74rem", color: "#e4e7eb" }}>Test posta kutusu · kod: <strong className="mono">{code}</strong></div> : null;
  return (
    <div style={{ position: "fixed", left: 16, bottom: 16, zIndex: 80, maxWidth: "min(330px, calc(100vw - 32px))", padding: "10px 12px", borderRadius: 14, background: "rgba(26,29,34,.95)", border: "1px solid rgba(226,179,95,.4)", boxShadow: "0 20px 50px rgba(0,0,0,.5)", fontSize: ".74rem", color: "#e4e7eb", backdropFilter: "blur(10px)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center", marginBottom: 6 }}>
        <strong style={{ color: "#e2b35f", fontFamily: "var(--font-plex-mono)", letterSpacing: ".12em", fontSize: ".7rem" }}>ÖNİZLEME</strong>
        <button aria-label="Kapat" onClick={() => { setOpen(false); try { sessionStorage.setItem("ee_badge", "0"); } catch { /* yok */ } }} style={{ color: "#a2abb5", fontSize: "1rem", lineHeight: 1 }}>×</button>
      </div>
      Sunucu işlemleri tarayıcıda taklit edilir; ödeme ve e-posta gerçek değildir. Yönetim paneli: <a href="#/yonetim" style={{ color: "#7ec49b", textDecoration: "underline" }}>#/yonetim</a> · {DEMO.email} / {DEMO.password}
      {code && <div style={{ marginTop: 8, paddingTop: 8, borderTop: "1px solid rgba(255,255,255,.1)" }}>Test posta kutusu (gerçek e-posta gönderilmez) · son doğrulama kodu: <strong className="mono" style={{ color: "#7ec49b", letterSpacing: ".2em" }}>{code}</strong></div>}
    </div>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<App />);
