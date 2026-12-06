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
import { localeFromRequest } from "@/i18n/server";
import { serverMessages } from "@/i18n/server-messages";
import type { Locale } from "@/i18n/config";

const list = (v: string | undefined) => (v || "").split(",").map((s) => s.trim()).filter(Boolean);

/**
 * Doğrulama kodu özetleri için sunucu sırrı. VERIFICATION_SECRET (≥ 32 karakter) önerilir;
 * yoksa SESSION_SECRET kullanılır. Yayında ikisi de yoksa null → doğrulama kapalı.
 * Yerel geliştirmede süreç başına rastgele sır üretilir (sunucu yeniden başlarsa kodlar geçersizleşir).
 */
let devSecret: string | null = null;
function verificationSecret(): string | null {
  const s = process.env.VERIFICATION_SECRET || process.env.SESSION_SECRET;
  if (s && s.length >= 32) return s;
  if (process.env.NODE_ENV === "production") return null;
  if (!devSecret) {
    const b = new Uint8Array(32);
    globalThis.crypto.getRandomValues(b);
    devSecret = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  }
  return devSecret;
}

/** İsteğe bağlı bağımlılıklar; `req` verilirse yanıt dili istekten belirlenir */
export function getDeps(req?: NextRequest, locale?: Locale): ServiceDeps {
  return {
    store: getStore(),
    mailer: smtpMailer,
    payment: getPaymentProvider(),
    siteUrl: (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
    notify: { projects: list(process.env.NOTIFY_PROJECTS_TO), orders: list(process.env.NOTIFY_ORDERS_TO) },
    promotions,
    locale: locale ?? (req ? localeFromRequest(req) : "tr"),
    verificationSecret: verificationSecret(),
  };
}

export function clientIp(req: NextRequest) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
}

/** Herkese açık form uç noktaları için ortak koruma: boyut, hız sınırı, bal küpü alanı */
export async function readPublicJson(req: NextRequest, bucket: string, limit = 8, windowMs = 60_000) {
  const f = serverMessages(localeFromRequest(req)).forms;
  const rl = rateLimit(`${bucket}:${clientIp(req)}`, limit, windowMs);
  if (!rl.ok) return { error: NextResponse.json({ error: f.tooMany }, { status: 429, headers: { "Retry-After": String(rl.retryAfter) } }) };
  const len = Number(req.headers.get("content-length") || 0);
  if (len > 64_000) return { error: NextResponse.json({ error: f.tooLarge }, { status: 413 }) };
  let body: Record<string, unknown>;
  try { body = (await req.json()) as Record<string, unknown>; } catch { return { error: NextResponse.json({ error: f.invalid }, { status: 400 }) }; }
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
    verification: Boolean(verificationSecret()),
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
    const req = args[0] as NextRequest | undefined;
    const f = serverMessages(req && "headers" in req ? localeFromRequest(req) : "tr").forms;
    try {
      return await handler(...args);
    } catch (e) {
      if (e instanceof StoreUnavailableError) {
        console.error("[store] Kalıcı veri deposu yapılandırılmadı (KV_REST_API_URL / KV_REST_API_TOKEN). İstek kaydedilemedi.");
        return NextResponse.json({ error: f.storeUnavailable }, { status: 503 });
      }
      console.error("[api] Beklenmeyen hata:", e);
      return NextResponse.json({ error: f.serverError }, { status: 500 });
    }
  };
}
