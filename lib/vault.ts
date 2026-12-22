"use client";

/* ============================================================
   THE VAULT — where media lives on this device.

   A tiny IndexedDB store: blobs in, blobs out, keys stable
   across reloads. It is the local half of the media layer;
   when the platform connects to Supabase Storage the same
   keys become storage paths and the same calls become uploads —
   the screens above never change.

   Real technology, no simulation: put/get/delete/list on
   IndexedDB with a graceful failure state.
   ============================================================ */

const DB_NAME = "ibal.vault";
const DB_VERSION = 1;
const STORE = "media";

function openDB(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function tx<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T | null> {
  const db = await openDB();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const t = db.transaction(STORE, mode);
      const req = run(t.objectStore(STORE));
      req.onsuccess = () => resolve(req.result as T);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export type VaultMeta = {
  key: string;
  mime: string;
  name: string;
  size: number;
  at: number;
};

/* a stable, readable key for anything the vault keeps */
export function vaultKey(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e9).toString(36)}`;
}

export async function vaultPut(key: string, blob: Blob, meta?: { name?: string; mime?: string }): Promise<boolean> {
  const ok = await tx("readwrite", (s) => s.put({ blob, mime: meta?.mime ?? blob.type, name: meta?.name ?? key, at: Date.now() }, key));
  return ok !== null;
}

export async function vaultGet(key: string): Promise<{ blob: Blob; mime: string; name: string; at: number } | null> {
  const v = await tx<{ blob: Blob; mime: string; name: string; at: number }>("readonly", (s) => s.get(key) as IDBRequest<{ blob: Blob; mime: string; name: string; at: number }>);
  return v ?? null;
}

export async function vaultURL(key: string): Promise<string | null> {
  const v = await vaultGet(key);
  if (!v) return null;
  return URL.createObjectURL(v.blob);
}

export async function vaultDelete(key: string): Promise<boolean> {
  const ok = await tx("readwrite", (s) => s.delete(key));
  return ok !== null;
}

/* every object URL is a small lease — revoke it when the view unmounts */
export function revokeURL(url: string | null | undefined) {
  if (url && url.startsWith("blob:")) {
    try { URL.revokeObjectURL(url); } catch { /* already gone */ }
  }
}
