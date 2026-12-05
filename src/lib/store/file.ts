import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { Collections, CollectionName, Store } from "./types";

/**
 * JSON dosya tabanlı depo. Geliştirme ve tek sunuculu kurulumlar içindir.
 * Yazmalar koleksiyon başına sıraya alınır ve atomik olarak (geçici dosya +
 * yeniden adlandırma) yapılır. Sunucusuz/salt okunur barındırmada kullanılamaz.
 */
export class FileStore implements Store {
  readonly kind = "file";
  private queues = new Map<string, Promise<unknown>>();
  constructor(private dir: string) {}

  private file(name: CollectionName) { return path.join(this.dir, `${name}.json`); }

  private async read<K extends CollectionName>(name: K): Promise<Collections[K][]> {
    try {
      const raw = await fs.readFile(this.file(name), "utf8");
      return JSON.parse(raw) as Collections[K][];
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return [];
      throw e;
    }
  }

  private async write<K extends CollectionName>(name: K, items: Collections[K][]) {
    await fs.mkdir(this.dir, { recursive: true });
    const tmp = `${this.file(name)}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(items, null, 2), "utf8");
    await fs.rename(tmp, this.file(name));
  }

  /** Aynı koleksiyona yapılan yazmaları sıraya koyar */
  private serial<T>(name: string, fn: () => Promise<T>): Promise<T> {
    const prev = this.queues.get(name) ?? Promise.resolve();
    const next = prev.then(fn, fn);
    this.queues.set(name, next.catch(() => undefined));
    return next;
  }

  all<K extends CollectionName>(name: K) { return this.read(name); }

  insert<K extends CollectionName>(name: K, item: Collections[K]) {
    return this.serial(name, async () => {
      const items = await this.read(name);
      items.unshift(item);
      await this.write(name, items);
    });
  }

  update<K extends CollectionName>(name: K, match: (i: Collections[K]) => boolean, mutate: (i: Collections[K]) => Collections[K]) {
    return this.serial(name, async () => {
      const items = await this.read(name);
      const idx = items.findIndex(match);
      if (idx < 0) return null;
      items[idx] = mutate(items[idx]);
      await this.write(name, items);
      return items[idx];
    });
  }

  upsert<K extends CollectionName>(name: K, match: (i: Collections[K]) => boolean, item: Collections[K]) {
    return this.serial(name, async () => {
      const items = await this.read(name);
      const idx = items.findIndex(match);
      if (idx < 0) items.unshift(item); else items[idx] = item;
      await this.write(name, items);
    });
  }
}
