"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Link, useBasePath, useI18n } from "@/i18n/client";
import { BrandLink } from "../Brand";
import { Icon, type IconName } from "../Icon";
import { LanguageSwitcher } from "../LanguageSwitcher";
import { useCart } from "@/features/shop/cart";
import { useOverlay } from "../useLockBody";
import { getSolutions } from "@/content/solutions";
import { hasTrustContent } from "@/content/certificates";
import { CartDrawer } from "@/features/shop/CartDrawer";

const solutionIcon: Record<string, IconName> = { storage: "storage", mobility: "mobility", shield: "shield", factory: "factory" };

type Drop = "solutions" | "corporate" | null;

export function Header() {
  const pathname = useBasePath();
  const { m, fmt, locale } = useI18n();
  const solutions = useMemo(() => getSolutions(locale), [locale]);
  const corporate: { href: string; label: string; desc: string; icon: IconName }[] = [
    { href: "/hakkimizda", label: m.nav.about, desc: m.nav.aboutDesc, icon: "layers" },
    { href: "/uretim-ve-kalite", label: m.nav.quality, desc: m.nav.qualityDesc, icon: "wrench" },
    ...(hasTrustContent ? [{ href: "/sertifikalar", label: m.nav.certs, desc: m.nav.certsDesc, icon: "shield" as IconName }] : []),
    { href: "/sss", label: m.nav.faq, desc: m.nav.faqDesc, icon: "message" },
  ];
  const { count, setOpen: setCartOpen } = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [drop, setDrop] = useState<Drop>(null);
  const [menu, setMenu] = useState(false);
  const [bump, setBump] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const closeTimer = useRef<number | null>(null);
  // Fare açılır panele geçerken menü kapanmasın: kısa gecikmeyle kapat
  const openDrop = (d: Drop) => { if (closeTimer.current) window.clearTimeout(closeTimer.current); setDrop(d); };
  const scheduleClose = () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setDrop(null), 220);
  };
  const isHome = pathname === "/";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => { setDrop(null); setMenu(false); }, [pathname]);
  useEffect(() => {
    if (!count) return;
    setBump(true);
    const t = window.setTimeout(() => setBump(false), 450);
    return () => window.clearTimeout(t);
  }, [count]);
  useEffect(() => {
    const onDoc = (e: MouseEvent) => { if (navRef.current && !navRef.current.contains(e.target as Node)) setDrop(null); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setDrop(null); };
    document.addEventListener("click", onDoc);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("click", onDoc); document.removeEventListener("keydown", onKey); };
  }, []);

  const closeMenu = useCallback(() => { setMenu(false); toggleRef.current?.focus(); }, []);
  useOverlay(menu, closeMenu);
  useEffect(() => { if (menu) closeRef.current?.focus(); }, [menu]);

  const active = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));
  const current = (href: string) => (active(href) ? "page" : undefined);
  const leadShort = (s: string) => `${s.split(" ").slice(0, 8).join(" ")}…`;

  return (
    <>
      <header className={`header ${scrolled || !isHome ? "is-scrolled" : ""}`}>
        <div className="container">
          <BrandLink />
          <nav className="nav" aria-label={m.nav.main} ref={navRef}>
            <div className="nav-drop" onMouseEnter={() => openDrop("solutions")} onMouseLeave={scheduleClose}>
              <button className="nav-link" aria-expanded={drop === "solutions"} aria-controls="drop-solutions" onClick={() => setDrop((d) => (d === "solutions" ? null : "solutions"))} aria-current={active("/cozumler") ? "page" : undefined}>
                {m.nav.solutions} <Icon name="chevronDown" />
              </button>
              <div id="drop-solutions" className={`drop-panel ${drop === "solutions" ? "open" : ""}`}>
                {solutions.map((s) => (
                  <Link key={s.slug} href={`/cozumler/${s.slug}`} className="drop-item">
                    <span className="icon-badge"><Icon name={solutionIcon[s.icon]} /></span>
                    <span><strong>{s.name}</strong><span>{leadShort(s.lead)}</span></span>
                  </Link>
                ))}
                <Link href="/cozumler" className="drop-item" style={{ justifyContent: "center" }}><span className="link-arrow">{m.nav.allSolutions} <Icon name="arrowRight" /></span></Link>
              </div>
            </div>
            <Link href="/urunler" className="nav-link" aria-current={current("/urunler")}>{m.nav.products}</Link>
            <Link href="/proje-olustur" className="nav-link" aria-current={current("/proje-olustur")}>{m.nav.builder}</Link>
            <div className="nav-drop" onMouseEnter={() => openDrop("corporate")} onMouseLeave={scheduleClose}>
              <button className="nav-link" aria-expanded={drop === "corporate"} aria-controls="drop-corporate" onClick={() => setDrop((d) => (d === "corporate" ? null : "corporate"))} aria-current={corporate.some((c) => active(c.href)) ? "page" : undefined}>
                {m.nav.corporate} <Icon name="chevronDown" />
              </button>
              <div id="drop-corporate" className={`drop-panel ${drop === "corporate" ? "open" : ""}`}>
                {corporate.map((c) => (
                  <Link key={c.href} href={c.href} className="drop-item">
                    <span className="icon-badge"><Icon name={c.icon} /></span>
                    <span><strong>{c.label}</strong><span>{c.desc}</span></span>
                  </Link>
                ))}
              </div>
            </div>
            <Link href="/bilgi-merkezi" className="nav-link" aria-current={current("/bilgi-merkezi")}>{m.nav.knowledge}</Link>
            <Link href="/iletisim" className="nav-link" aria-current={current("/iletisim")}>{m.nav.contact}</Link>
          </nav>
          <div className="header-actions">
            <LanguageSwitcher />
            <button className="icon-btn" onClick={() => setCartOpen(true)} aria-label={fmt(m.nav.cart, { n: count })}>
              <Icon name="cart" />
              {count > 0 && <span className={`count ${bump ? "bump" : ""}`}>{count}</span>}
            </button>
            <Link href="/proje-olustur" className="btn btn--primary btn--sm btn--cta"><Icon name="sparkle" /> {m.nav.cta}</Link>
            <button ref={toggleRef} className="icon-btn menu-toggle" onClick={() => setMenu(true)} aria-label={m.nav.open} aria-expanded={menu} aria-controls="mobile-menu">
              <Icon name="menu" />
            </button>
          </div>
        </div>
      </header>

      <div className={`drawer-backdrop ${menu ? "open" : ""}`} onClick={closeMenu} aria-hidden="true" />
      <aside id="mobile-menu" className={`drawer ${menu ? "open" : ""}`} aria-label={m.nav.mobile} aria-hidden={!menu} inert={!menu}>
        <div className="drawer-head">
          <BrandLink onClick={() => setMenu(false)} />
          <button ref={closeRef} className="icon-btn" onClick={closeMenu} aria-label={m.nav.closeMenu}><Icon name="close" /></button>
        </div>
        <div className="drawer-body">
          <nav className="mnav" aria-label={m.nav.mobileMain}>
            {[
              { href: "/urunler", label: m.nav.products },
              { href: "/proje-olustur", label: m.nav.builder },
              { href: "/bilgi-merkezi", label: m.nav.knowledge },
              { href: "/iletisim", label: m.nav.contact },
            ].map((l, i) => (
              <Link key={l.href} href={l.href} aria-current={current(l.href)} style={{ ["--i" as string]: i } as CSSProperties}>{l.label}<Icon name="chevronRight" /></Link>
            ))}
            <span className="mnav-label">{m.nav.solutions}</span>
            {solutions.map((s, i) => (
              <Link key={s.slug} href={`/cozumler/${s.slug}`} aria-current={current(`/cozumler/${s.slug}`)} style={{ ["--i" as string]: i + 4 } as CSSProperties}>{s.name}<Icon name="chevronRight" /></Link>
            ))}
            <span className="mnav-label">{m.nav.corporate}</span>
            {corporate.map((c, i) => (
              <Link key={c.href} href={c.href} aria-current={current(c.href)} style={{ ["--i" as string]: i + 8 } as CSSProperties}>{c.label}<Icon name="chevronRight" /></Link>
            ))}
            <Link href="/siparis-takip" aria-current={current("/siparis-takip")} style={{ ["--i" as string]: 12 } as CSSProperties}>{m.nav.orderTrack}<Icon name="chevronRight" /></Link>
            <Link href="/proje-takip" aria-current={current("/proje-takip")} style={{ ["--i" as string]: 13 } as CSSProperties}>{m.nav.projectTrack}<Icon name="chevronRight" /></Link>
            <span className="mnav-label">{m.common.language}</span>
          </nav>
          <LanguageSwitcher variant="inline" />
        </div>
        <div className="drawer-foot">
          <Link href="/proje-olustur" className="btn btn--primary btn--block btn--lg"><Icon name="sparkle" /> {m.nav.cta}</Link>
        </div>
      </aside>

      <CartDrawer />
    </>
  );
}
