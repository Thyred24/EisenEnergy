"use client";
import { Link, useBasePath, useI18n, useLocaleRouter } from "@/i18n/client";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useState, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/Icon";

type NavKey = "overview" | "projects" | "orders" | "products" | "messages" | "settings";
const nav: { href: string; label: NavKey; icon: IconName; key?: "projects" | "orders" | "messages" }[] = [
  { href: "/yonetim", label: "overview", icon: "grid" },
  { href: "/yonetim/projeler", label: "projects", icon: "sparkle", key: "projects" },
  { href: "/yonetim/siparisler", label: "orders", icon: "cart", key: "orders" },
  { href: "/yonetim/urunler", label: "products", icon: "box" },
  { href: "/yonetim/mesajlar", label: "messages", icon: "message", key: "messages" },
  { href: "/yonetim/ayarlar", label: "settings", icon: "settings" },
];

export interface AdminUserInfo { name: string; email: string; role: string }


export function AdminShell({ user, counts, children }: { user: AdminUserInfo; counts: { projects: number; orders: number; messages: number }; children: ReactNode }) {
  const pathname = useBasePath();
  const router = useLocaleRouter();
  const { m, fmt } = useI18n();
  const a = m.admin;
  const roleLabel = a.roles as Record<string, string>;
  const [open, setOpen] = useState(false);
  const active = (href: string) => (href === "/yonetim" ? pathname === href : pathname.startsWith(href));

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => undefined);
    router.push("/yonetim/giris");
    router.refresh();
  }

  return (
    <div className="admin">
      <aside className={`admin-side ${open ? "open" : ""}`} aria-label={a.menu}>
        <Link href="/yonetim" className="brand" onClick={() => setOpen(false)}>
          <img className="brand-mark" src="/brand/eisen-mark.webp" alt="" width={53} height={30} />
          <span className="mono" style={{ fontSize: ".7rem", letterSpacing: ".2em", color: "var(--green-soft)" }}>{a.brand}</span>
        </Link>
        <nav className="admin-nav">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} aria-current={active(n.href) ? "page" : undefined} onClick={() => setOpen(false)}>
              <Icon name={n.icon} />{a.nav[n.label]}
              {n.key && counts[n.key] > 0 && <span className="count" aria-label={fmt(a.newCount, { n: counts[n.key] })}>{counts[n.key]}</span>}
            </Link>
          ))}
          <Link href="/" target="_blank"><Icon name="external" />{a.viewSite}</Link>
        </nav>
        <div className="admin-user">
          <strong>{user.name}</strong>
          <small>{user.email} · {roleLabel[user.role] ?? user.role}</small>
          <button className="btn btn--quiet btn--sm" style={{ marginTop: 8, paddingLeft: 0 }} onClick={logout}><Icon name="logout" /> {a.logout}</button>
          <div style={{ marginTop: 10 }}><LanguageSwitcher variant="inline" /></div>
        </div>
      </aside>
      <div style={{ minWidth: 0 }}>
        <div className="admin-mobilebar">
          <img src="/brand/eisen-mark.webp" alt="Eisen Energy" width={53} height={30} style={{ height: 26, width: "auto" }} />
          <button className="icon-btn" onClick={() => setOpen((v) => !v)} aria-label={a.menu} aria-expanded={open}><Icon name={open ? "close" : "menu"} /></button>
        </div>
        <main className="admin-main" id="icerik">{children}</main>
      </div>
    </div>
  );
}

export function StatusPill({ value, label }: { value: string; label: string }) {
  return <span className={`status-pill status-${value}`}>{label}</span>;
}
