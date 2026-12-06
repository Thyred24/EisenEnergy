import "server-only";
import type { Collections, CollectionName, Store } from "./types";

/**
 * Upstash Redis (REST) deposu — Vercel gibi sunucusuz ortamlar için kalıcı veri.
 * Ek paket gerektirmez; Upstash REST API'sine fetch ile bağlanır.
 *
 * Vercel → Storage / Marketplace → "Upstash for Redis" bağlandığında şu değişkenler
 * otomatik eklenir: KV_REST_API_URL + KV_REST_API_TOKEN
 * (doğrudan Upstash hesabıyla: UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN)
 *
 * Her koleksiyon bir Redis hash'idir: alan = kayıt kimliği, değer = JSON.
 * Tek kayıt güncellemeleri yalnızca o alanı yazar; koleksiyonun tamamı yeniden yazılmaz.
 */
const KEY_FIELD: { [K in CollectionName]: (item: Collections[K]) => string } = {
  projects: (i) => i.id,
  orders: (i) => i.id,
  messages: (i) => i.id,
  productOverrides: (i) => i.productId,
  emailLog: (i) => i.id,
  audit: (i) => i.id,
  verifications: (i) => i.id,
};

/** Listeleme sırası: en yeni kayıt en üstte (dosya deposuyla aynı davranış) */
function sortKey(item: Record<string, unknown>): string {
  return String(item.createdAt ?? item.at ?? item.updatedAt ?? "");
}

export function redisConfig() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ""), token } : null;
}

export class RedisStore implements Store {
  readonly kind = "redis";
  private prefix: string;
  constructor(private cfg: { url: string; token: string }, prefix = process.env.STORE_PREFIX || "eisen") {
    this.prefix = prefix;
  }

  private key(name: CollectionName) { return `${this.prefix}:${name}`; }

  private async cmd<T>(...args: (string | number)[]): Promise<T> {
    const res = await fetch(this.cfg.url, {
      method: "POST",
      headers: { authorization: `Bearer ${this.cfg.token}`, "content-type": "application/json" },
      body: JSON.stringify(args),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const json = (await res.json().catch(() => ({}))) as { result?: T; error?: string };
    if (!res.ok || json.error) throw new Error(`Redis ${args[0]} başarısız: ${json.error ?? res.status}`);
    return json.result as T;
  }

  async all<K extends CollectionName>(name: K): Promise<Collections[K][]> {
    const flat = (await this.cmd<string[] | null>("HGETALL", this.key(name))) ?? [];
    const items: Collections[K][] = [];
    for (let i = 1; i < flat.length; i += 2) {
      try { items.push(JSON.parse(flat[i]) as Collections[K]); } catch { /* bozuk kayıt atlanır */ }
    }
    return items.sort((a, b) => sortKey(b as unknown as Record<string, unknown>).localeCompare(sortKey(a as unknown as Record<string, unknown>)));
  }

  async insert<K extends CollectionName>(name: K, item: Collections[K]) {
    await this.cmd("HSET", this.key(name), KEY_FIELD[name](item), JSON.stringify(item));
  }

  async update<K extends CollectionName>(name: K, match: (i: Collections[K]) => boolean, mutate: (i: Collections[K]) => Collections[K]) {
    const current = (await this.all(name)).find(match);
    if (!current) return null;
    const next = mutate(current);
    await this.cmd("HSET", this.key(name), KEY_FIELD[name](next), JSON.stringify(next));
    return next;
  }

  async upsert<K extends CollectionName>(name: K, match: (i: Collections[K]) => boolean, item: Collections[K]) {
    const existing = (await this.all(name)).find(match);
    if (existing && KEY_FIELD[name](existing) !== KEY_FIELD[name](item)) {
      await this.cmd("HDEL", this.key(name), KEY_FIELD[name](existing));
    }
    await this.cmd("HSET", this.key(name), KEY_FIELD[name](item), JSON.stringify(item));
  }
}
