import "server-only";
import path from "node:path";
import { FileStore } from "./file";
import { RedisStore, redisConfig } from "./redis";
import type { Store } from "./types";

/** Kalıcı depo yapılandırılmadığında yazma denemelerinde fırlatılır; API'ler 503 + açık mesaj döner */
export class StoreUnavailableError extends Error {
  constructor() {
    super("Veri deposu yapılandırılmadı");
    this.name = "StoreUnavailableError";
  }
}

/**
 * Sunucusuz ortamda (Vercel) veritabanı yokken kullanılır: okumalar boş döner
 * (site açılmaya devam eder), yazmalar açık bir hatayla reddedilir. Böylece
 * kayıt yapılmadığı hâlde "sipariş alındı" izlenimi verilmez.
 */
class UnavailableStore implements Store {
  readonly kind = "unavailable";
  async all() { return []; }
  async insert(): Promise<void> { throw new StoreUnavailableError(); }
  async update(): Promise<null> { throw new StoreUnavailableError(); }
  async upsert(): Promise<void> { throw new StoreUnavailableError(); }
}

/** Vercel ve benzeri sunucusuz platformlarda dosya sistemi salt okunurdur */
export const isServerless = () => Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.NETLIFY);

let instance: Store | null = null;

/**
 * Depo seçimi:
 *  1. KV_REST_API_URL/TOKEN (veya UPSTASH_REDIS_REST_URL/TOKEN) varsa → Upstash Redis
 *  2. Sunucusuz ortamdaysa ve veritabanı yoksa → UnavailableStore (yazma reddedilir)
 *  3. Aksi hâlde → yerel JSON dosyaları (DATA_DIR, varsayılan .data)
 */
export function getStore(): Store {
  if (!instance) {
    const redis = redisConfig();
    if (redis) instance = new RedisStore(redis);
    else if (isServerless()) instance = new UnavailableStore();
    else instance = new FileStore(path.resolve(process.cwd(), process.env.DATA_DIR || ".data"));
  }
  return instance;
}
