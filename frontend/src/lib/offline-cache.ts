export type CacheEntry<T> = {
  key: string;
  value: T;
  updatedAt: number;
};

const DB_NAME = "devflow-offline";
const STORE = "api-cache";
const DB_VERSION = 2;

function canUseIndexedDb() {
  return typeof indexedDB !== "undefined";
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "key" });
      }
      if (!db.objectStoreNames.contains("mutation-queue")) {
        db.createObjectStore("mutation-queue", { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Failed to open IndexedDB"));
  });
}

async function withStore<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  if (!canUseIndexedDb()) throw new Error("IndexedDB unavailable");
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const store = tx.objectStore(STORE);
      const req = run(store);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error("IndexedDB request failed"));
    });
  } finally {
    db.close();
  }
}

export async function getCached<T>(key: string): Promise<CacheEntry<T> | null> {
  if (!canUseIndexedDb()) return null;
  try {
    const result = await withStore<CacheEntry<T> | undefined>("readonly", (store) => store.get(key));
    return result ?? null;
  } catch {
    return null;
  }
}

export async function setCached<T>(key: string, value: T): Promise<void> {
  if (!canUseIndexedDb()) return;
  try {
    await withStore<IDBValidKey>("readwrite", (store) => store.put({ key, value, updatedAt: Date.now() } satisfies CacheEntry<T>));
  } catch {
    // Cache failures should not break the app.
  }
}

export async function clearCached(): Promise<void> {
  if (!canUseIndexedDb()) return;
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Failed to clear cache"));
    });
    db.close();
  } catch {
    // ignore
  }
}

export async function clearCachedByPrefixes(prefixes: string[]): Promise<void> {
  if (!canUseIndexedDb() || prefixes.length === 0) return;
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      const store = tx.objectStore(STORE);
      const req = store.getAllKeys();
      req.onsuccess = () => {
        for (const key of req.result) {
          if (typeof key === "string" && prefixes.some((p) => key.startsWith(p))) {
            store.delete(key);
          }
        }
      };
      req.onerror = () => reject(req.error ?? new Error("Failed to clear cache keys"));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Failed to clear cache keys"));
    });
    db.close();
  } catch {
    // ignore
  }
}
