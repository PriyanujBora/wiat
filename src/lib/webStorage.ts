import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import type { StateStorage } from 'zustand/middleware';

/** How many thumbnails to drop on the first quota error; doubles on each retry. */
const FIRST_BATCH = 10;

function isQuotaError(error: unknown): boolean {
  return (
    typeof DOMException !== 'undefined' &&
    error instanceof DOMException &&
    (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED')
  );
}

type PersistedShape = { state?: { entries?: { thumbnail?: string }[] } };

/**
 * Drops up to `count` photo thumbnails, oldest meal first. Meals and their numbers are
 * never dropped. Returns null when there was nothing left to drop.
 */
function withoutOldThumbnails(value: string, count: number): string | null {
  let parsed: PersistedShape;
  try {
    parsed = JSON.parse(value) as PersistedShape;
  } catch {
    return null;
  }
  const entries = parsed.state?.entries;
  if (!entries) return null;
  let removed = 0;
  for (const entry of entries) {
    if (removed >= count) break;
    if (entry.thumbnail) {
      delete entry.thumbnail;
      removed += 1;
    }
  }
  return removed > 0 ? JSON.stringify(parsed) : null;
}

/**
 * localStorage holds about 5 MB per site. Each photo meal keeps a small thumbnail, so a
 * long-time user can fill it, and then every save would fail silently. When that happens
 * this frees room by dropping the oldest thumbnails.
 */
const webLedgerStorage: StateStorage = {
  // Async on purpose, like AsyncStorage: a synchronous read would rehydrate inside the
  // store's own create() call, before the ledger's onRehydrateStorage can reach it.
  getItem: async (name) => {
    try {
      return window.localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    let next: string | null = value;
    let batch = FIRST_BATCH;
    while (next !== null) {
      try {
        window.localStorage.setItem(name, next);
        return;
      } catch (error) {
        if (!isQuotaError(error)) throw error;
        next = withoutOldThumbnails(next, batch);
        batch *= 2;
      }
    }
    console.warn('wiat: browser storage is full; this change was not saved.');
  },
  removeItem: (name) => {
    try {
      window.localStorage.removeItem(name);
    } catch {
      // Storage unavailable: nothing to remove.
    }
  },
};

/** Where the ledger is persisted: AsyncStorage on phones, guarded localStorage on web. */
export const ledgerStorage: StateStorage = Platform.OS === 'web' ? webLedgerStorage : AsyncStorage;

let persistRequested = false;

/**
 * Web: asks the browser not to evict wiat's data under storage pressure. Chrome decides
 * silently (installed apps and frequently used sites are granted). Asked once, after the
 * first meal is logged, so the request comes when there is something worth keeping.
 */
export function requestPersistentStorage(): void {
  if (Platform.OS !== 'web' || persistRequested) return;
  persistRequested = true;
  if (typeof navigator === 'undefined' || !navigator.storage?.persist) return;
  void navigator.storage.persist().catch(() => undefined);
}
