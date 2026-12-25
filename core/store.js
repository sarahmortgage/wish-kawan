/**
 * Browser storage for Client Moments: one IndexedDB record holding the whole app state.
 * Data never leaves the device. If IndexedDB is unavailable (some private windows), the app runs in memory only.
 */

const DB_NAME = "kaibuilds-client-moments";
const STORE = "kv";
const KEY = "state";

function openDb()                       {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("IndexedDB not available"));
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Could not open storage"));
    req.onblocked = () => reject(new Error("Storage is blocked by another tab"));
  });
}

let dbPromise                              = null;
const db = () => (dbPromise ??= openDb());

export async function loadRaw()                   {
  const d = await db();
  return new Promise((resolve, reject) => {
    const req = d.transaction(STORE, "readonly").objectStore(STORE).get(KEY);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveRaw(value         )                {
  const d = await db();
  return new Promise((resolve, reject) => {
    const tx = d.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(value, KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error("Save aborted"));
  });
}

export async function clearAll()                {
  const d = await db();
  return new Promise((resolve, reject) => {
    const tx = d.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/** Asks the browser not to evict our data under storage pressure. Returns whether it agreed. */
export async function requestPersistence()                          {
  try {
    if (!navigator.storage?.persist) return null;
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return null;
  }
}
