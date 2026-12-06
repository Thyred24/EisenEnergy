import type { Collections, CollectionName, Store } from "./types";

/** Bellek içi depo — önizleme ve testler için. Kalıcı değildir. */
export class MemoryStore implements Store {
  readonly kind = "memory";
  private data: { [K in CollectionName]: Collections[K][] } = {
    projects: [], orders: [], messages: [], productOverrides: [], emailLog: [], audit: [], verifications: [],
  };
  constructor(private onChange?: () => void) {}
  load(snapshot: Partial<{ [K in CollectionName]: Collections[K][] }>) {
    this.data = { ...this.data, ...snapshot };
  }
  snapshot() { return this.data; }
  async all<K extends CollectionName>(name: K) { return [...this.data[name]] as Collections[K][]; }
  async insert<K extends CollectionName>(name: K, item: Collections[K]) {
    (this.data[name] as Collections[K][]).unshift(item);
    this.onChange?.();
  }
  async update<K extends CollectionName>(name: K, match: (i: Collections[K]) => boolean, mutate: (i: Collections[K]) => Collections[K]) {
    const list = this.data[name] as Collections[K][];
    const idx = list.findIndex(match);
    if (idx < 0) return null;
    list[idx] = mutate(structuredClone(list[idx]));
    this.onChange?.();
    return list[idx];
  }
  async upsert<K extends CollectionName>(name: K, match: (i: Collections[K]) => boolean, item: Collections[K]) {
    const list = this.data[name] as Collections[K][];
    const idx = list.findIndex(match);
    if (idx < 0) list.unshift(item); else list[idx] = item;
    this.onChange?.();
  }
}
