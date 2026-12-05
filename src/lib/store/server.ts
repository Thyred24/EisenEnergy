import "server-only";
import path from "node:path";
import { FileStore } from "./file";
import type { Store } from "./types";

let instance: Store | null = null;

/** Sunucu tarafı depo örneği. Veritabanı bağlanınca burada değiştirilir. */
export function getStore(): Store {
  if (!instance) {
    const dir = path.resolve(process.cwd(), process.env.DATA_DIR || ".data");
    instance = new FileStore(dir);
  }
  return instance;
}
