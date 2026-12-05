import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { getStore, StoreUnavailableError } from "./store/server";
import { smtpMailer, emailMode } from "./email/smtp";
import { promotionsEnabled } from "./services/promotions";
import { promotions } from "@/content/promotions";
import { getPaymentProvider } from "./payments";
import { rateLimit } from "./rate-limit";
import type { ServiceDeps, IntegrationStatus } from "./services/deps";
import { getAdmin } from "./auth/server";

const list = (v: string | undefined) => (v || "").split(",").map((s) => s.trim()).filter(Boolean);

export function getDeps(): ServiceDeps {
  return {
    store: getStore(),
    mailer: smtpMailer,
    payment: getPaymentProvider(),
    siteUrl: (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
    notify: { projects: list(process.env.NOTIFY_PROJECTS_TO), orders: list(process.env.NOTIFY_ORDERS_TO) },
    promotions,
  };
}

export function clientIp(req: NextRequest) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
}

/** Herkese açık form uç noktaları için ortak koruma: boyut, hız sınırı, bal küpü alanı */
export async function readPublicJson(req: NextRequest, bucket: string, limit = 8, windowMs = 60_000) {
  const rl = rateLimit(`${bucket}:${clientIp(req)}`, limit, windowMs);
  if (!rl.ok) return { error: NextResponse.json({ error: "Çok fazla istek gönderildi. Lütfen biraz sonra tekrar deneyin." }, { status: 429, headers: { "Retry-After": String(rl.retryAfter) } }) };
  const len = Number(req.headers.get("content-length") || 0);
  if (len > 64_000) return { error: NextResponse.json({ error: "İstek çok büyük." }, { status: 413 }) };
  let body: Record<string, unknown>;
  try { body = (await req.json()) as Record<string, unknown>; } catch { return { error: NextResponse.json({ error: "Geçersiz istek." }, { status: 400 }) }; }
  // Bal küpü: botların doldurduğu gizli alan
  if (typeof body.website === "string" && body.website.trim() !== "") return { error: NextResponse.json({ ok: true }) };
  return { body };
}

/** Yönetici API'leri: oturum + aynı kaynak (CSRF) kontrolü */
export async function requireAdminApi(req: NextRequest) {
  const session = await getAdmin();
  if (!session) return { error: NextResponse.json({ error: "Yetkisiz" }, { status: 401 }) };
  if (req.method !== "GET") {
    const origin = req.headers.get("origin");
    const host = req.headers.get("host");
    if (origin && host && new URL(origin).host !== host) return { error: NextResponse.json({ error: "Geçersiz kaynak" }, { status: 403 }) };
  }
  return { session };
}

export function integrationStatus(): IntegrationStatus {
  const payment = getPaymentProvider();
  return {
    email: emailMode(),
    promotions: promotionsEnabled(promotions),
    payment: payment.mode,
    paymentLabel: payment.label,
    ai: Boolean(process.env.ANTHROPIC_API_KEY),
    storage: getStore().kind,
    adminUsers: Boolean(process.env.ADMIN_USERS),
    sessionSecret: Boolean(process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 32),
    notifyProjects: list(process.env.NOTIFY_PROJECTS_TO),
    notifyOrders: list(process.env.NOTIFY_ORDERS_TO),
  };
}

/**
 * Tüm route handler'lar için ortak hata yakalayıcı: istemci asla boş bir 500
 * almaz. Kalıcı veri deposu yoksa 503 ve ne yapılması gerektiğini anlatan mesaj döner.
 */
export function withErrors<A extends unknown[]>(handler: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (e) {
      if (e instanceof StoreUnavailableError) {
        console.error("[store] Kalıcı veri deposu yapılandırılmadı (KV_REST_API_URL / KV_REST_API_TOKEN). İstek kaydedilemedi.");
        return NextResponse.json(
          { error: "Talebiniz şu anda kaydedilemiyor: sitenin veri deposu henüz yapılandırılmadı. Lütfen daha sonra tekrar deneyin veya info@eisenenergy.com adresine yazın." },
          { status: 503 },
        );
      }
      console.error("[api] Beklenmeyen hata:", e);
      return NextResponse.json({ error: "Sunucuda beklenmeyen bir hata oluştu. Lütfen biraz sonra tekrar deneyin." }, { status: 500 });
    }
  };
}
