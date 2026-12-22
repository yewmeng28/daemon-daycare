/** Where the serialized save lives. IndexedDB in the browser; in-memory in tests. */
export interface SaveStore {
  get(key: string): Promise<string | null>;
  put(key: string, json: string): Promise<void>;
  remove(key: string): Promise<void>;
}

export const MAIN_KEY = "main";
export const CORRUPT_KEY = "main.corrupt";

export class MemoryStore implements SaveStore {
  readonly data = new Map<string, string>();
  async get(key: string) {
    return this.data.get(key) ?? null;
  }
  async put(key: string, json: string) {
    this.data.set(key, json);
  }
  async remove(key: string) {
    this.data.delete(key);
  }
}

const DB = "daemon-daycare";
const STORE = "saves";

export class IndexedDbStore implements SaveStore {
  private db?: Promise<IDBDatabase>;

  private open(): Promise<IDBDatabase> {
    this.db ??= new Promise((resolve, reject) => {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return this.db;
  }

  private async run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const req = fn(db.transaction(STORE, mode).objectStore(STORE));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async get(key: string): Promise<string | null> {
    return ((await this.run("readonly", (s) => s.get(key))) as string | undefined) ?? null;
  }
  async put(key: string, json: string): Promise<void> {
    await this.run("readwrite", (s) => s.put(json, key));
  }
  async remove(key: string): Promise<void> {
    await this.run("readwrite", (s) => s.delete(key));
  }
}
