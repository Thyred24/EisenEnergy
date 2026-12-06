import type { MailMessage } from "../email/templates";
import type { Store } from "../store/types";
import type { PromotionRule } from "@/content/promotions";
import type { Locale } from "@/i18n/config";
import { serverMessages } from "@/i18n/server-messages";

export interface MailResult { status: "sent" | "not_configured" | "failed" | "test"; error?: string }

export interface Mailer {
  /** Gerçek gönderim yapılandırılmış mı (SMTP veya HTTP API) */
  readonly configured: boolean;
  /** Herhangi bir teslim yolu var mı (gerçek gönderim veya yerel test posta kutusu) */
  readonly canDeliver: boolean;
  send(m: MailMessage): Promise<MailResult>;
}

export interface PaymentProvider {
  readonly name: string;
  readonly mode: "test" | "live" | "unavailable";
  readonly label: string;
}

export interface ServiceDeps {
  store: Store;
  mailer: Mailer;
  payment: PaymentProvider;
  siteUrl: string;
  notify: { projects: string[]; orders: string[] };
  /** Onaylı promosyon kuralları (sunucu tarafı) */
  promotions: PromotionRule[];
  /** İsteği yapan ziyaretçinin dili (yanıt mesajları ve müşteri e-postaları) */
  locale: Locale;
  /**
   * Doğrulama kodu özetleri için sunucu sırrı (VERIFICATION_SECRET, yoksa SESSION_SECRET).
   * null → doğrulama kullanılamaz (yayında sır tanımlanmamış).
   */
  verificationSecret: string | null;
}

/** Hizmet katmanı için dil sözlükleri */
export const msgs = (deps: Pick<ServiceDeps, "locale">) => serverMessages(deps.locale);

/** E-postayı gönderir ve sonucu kayıt altına alır; hata akışı durdurmaz */
export async function deliver(deps: ServiceDeps, m: MailMessage): Promise<MailResult> {
  const r: MailResult = await deps.mailer.send(m).catch(() => ({ status: "failed" as const, error: "Gönderim hatası" }));
  await deps.store.insert("emailLog", {
    id: globalThis.crypto.randomUUID(),
    at: new Date().toISOString(),
    kind: m.kind,
    to: m.to,
    subject: m.subject,
    status: r.status,
    error: r.error,
  });
  return r;
}

export interface IntegrationStatus {
  /** smtp / resend: gerçek gönderim · test: gönderilmez, outbox klasörüne yazılır · off: yapılandırılmadı */
  email: "smtp" | "resend" | "test" | "off";
  /** Doğrulama kodu sırrı tanımlı mı */
  verification: boolean;
  promotions: boolean;
  payment: "test" | "live" | "unavailable";
  paymentLabel: string;
  ai: boolean;
  storage: string;
  adminUsers: boolean;
  sessionSecret: boolean;
  notifyProjects: string[];
  notifyOrders: string[];
}
