"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/Icon";

const nav: { href: string; label: string; icon: IconName; key?: "projects" | "orders" | "messages" }[] = [
  { href: "/yonetim", label: "Genel bakış", icon: "grid" },
  { href: "/yonetim/projeler", label: "Proje talepleri", icon: "sparkle", key: "projects" },
  { href: "/yonetim/siparisler", label: "Siparişler", icon: "cart", key: "orders" },
  { href: "/yonetim/urunler", label: "Ürün ve stok", icon: "box" },
  { href: "/yonetim/mesajlar", label: "Mesajlar", icon: "message", key: "messages" },
  { href: "/yonetim/ayarlar", label: "Ayarlar ve kayıtlar", icon: "settings" },
];

export interface AdminUserInfo { name: string; email: string; role: string }

const roleLabel: Record<string, string> = { admin: "Yönetici", engineer: "Mühendis", sales: "Satış" };

export function AdminShell({ user, counts, children }: { user: AdminUserInfo; counts: { projects: number; orders: number; messages: number }; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const active = (href: string) => (href === "/yonetim" ? pathname === href : pathname.startsWith(href));

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => undefined);
    router.push("/yonetim/giris");
    router.refresh();
  }

  return (
    <div className="admin">
      <aside className={`admin-side ${open ? "open" : ""}`} aria-label="Yönetim menüsü">
        <Link href="/yonetim" className="brand" onClick={() => setOpen(false)}>
          <img className="brand-mark" src="/brand/eisen-mark.webp" alt="" width={53} height={30} />
          <span className="mono" style={{ fontSize: ".7rem", letterSpacing: ".2em", color: "var(--green-soft)" }}>YÖNETİM</span>
        </Link>
        <nav className="admin-nav">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} aria-current={active(n.href) ? "page" : undefined} onClick={() => setOpen(false)}>
              <Icon name={n.icon} />{n.label}
              {n.key && counts[n.key] > 0 && <span className="count" aria-label={`${counts[n.key]} yeni`}>{counts[n.key]}</span>}
            </Link>
          ))}
          <Link href="/" target="_blank"><Icon name="external" />Siteyi görüntüle</Link>
        </nav>
        <div className="admin-user">
          <strong>{user.name}</strong>
          <small>{user.email} · {roleLabel[user.role] ?? user.role}</small>
          <button className="btn btn--quiet btn--sm" style={{ marginTop: 8, paddingLeft: 0 }} onClick={logout}><Icon name="logout" /> Çıkış yap</button>
        </div>
      </aside>
      <div style={{ minWidth: 0 }}>
        <div className="admin-mobilebar">
          <img src="/brand/eisen-mark.webp" alt="Eisen Energy" width={53} height={30} style={{ height: 26, width: "auto" }} />
          <button className="icon-btn" onClick={() => setOpen((v) => !v)} aria-label="Yönetim menüsü" aria-expanded={open}><Icon name={open ? "close" : "menu"} /></button>
        </div>
        <main className="admin-main" id="icerik">{children}</main>
      </div>
    </div>
  );
}

export function StatusPill({ value, label }: { value: string; label: string }) {
  return <span className={`status-pill status-${value}`}>{label}</span>;
}
