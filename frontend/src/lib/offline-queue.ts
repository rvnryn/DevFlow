export type QueuedMutation = {
  id: string;
  createdAt: number;
  method: "POST" | "PUT" | "PATCH" | "DELETE";
  path: string;
  body?: unknown;
  label: string;
};

const DB_NAME = "devflow-offline";
const STORE = "mutation-queue";
const DB_VERSION = 2;

function canUseIndexedDb() {
  return typeof indexedDB !== "undefined";
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("api-cache")) {
        db.createObjectStore("api-cache", { keyPath: "key" });
      }
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Failed to open IndexedDB"));
  });
}

async function withStore<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  if (!canUseIndexedDb()) return undefined;
  const db = await openDb();
  try {
    return await new Promise<T | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const store = tx.objectStore(STORE);
      const req = run(store);
      tx.oncomplete = () => resolve((req as IDBRequest<T> | undefined)?.result);
      tx.onerror = () => reject(tx.error ?? new Error("IndexedDB request failed"));
      tx.onabort = () => reject(tx.error ?? new Error("IndexedDB request aborted"));
    });
  } finally {
    db.close();
  }
}

export async function enqueueMutation(mutation: Omit<QueuedMutation, "id" | "createdAt">): Promise<QueuedMutation | null> {
  if (!canUseIndexedDb()) return null;
  const item: QueuedMutation = { ...mutation, id: crypto.randomUUID(), createdAt: Date.now() };
  await withStore("readwrite", (store) => store.put(item));
  return item;
}

export async function listMutations(): Promise<QueuedMutation[]> {
  if (!canUseIndexedDb()) return [];
  const db = await openDb();
  try {
    return await new Promise<QueuedMutation[]>((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      const req = tx.objectStore(STORE).getAll();
      req.onsuccess = () => {
        const items = (req.result as QueuedMutation[]).sort((a, b) => a.createdAt - b.createdAt);
        resolve(items);
      };
      req.onerror = () => reject(req.error ?? new Error("Failed to list mutations"));
    });
  } finally {
    db.close();
  }
}

export async function removeMutation(id: string): Promise<void> {
  if (!canUseIndexedDb()) return;
  await withStore("readwrite", (store) => store.delete(id));
}

export async function clearMutations(): Promise<void> {
  if (!canUseIndexedDb()) return;
  await withStore("readwrite", (store) => store.clear());
}
