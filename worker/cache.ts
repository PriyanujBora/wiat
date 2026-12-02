import type { AnalyzedMeal } from './deepseek';

/**
 * The analysis cache: a typed meal is answered from D1 for 30 days, so the same words
 * always give the same numbers and no DeepSeek call. Photos are never cached.
 */

const CACHE_TTL_MS = 30 * 24 * 60 * 60_000;

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * The cache key for typed text. Bump "v1" whenever the system prompt in worker/deepseek.ts
 * changes, so answers from the old prompt are no longer served.
 */
export function analysisKey(text: string): Promise<string> {
  return sha256Hex(`v1|${text.toLowerCase().trim().replace(/\s+/g, ' ')}`);
}

/** The cached meal, or null on a miss or when the row is older than 30 days. */
export async function readCachedMeal(db: D1Database, key: string): Promise<AnalyzedMeal | null> {
  const row = await db
    .prepare('SELECT response, created_at FROM analysis_cache WHERE key = ?1')
    .bind(key)
    .first<{ response: string; created_at: string }>();
  if (!row || !(Date.now() - Date.parse(row.created_at) < CACHE_TTL_MS)) return null;
  try {
    return JSON.parse(row.response) as AnalyzedMeal;
  } catch {
    return null;
  }
}

export async function storeCachedMeal(db: D1Database, key: string, meal: AnalyzedMeal): Promise<void> {
  await db
    .prepare('INSERT OR REPLACE INTO analysis_cache (key, response, created_at) VALUES (?1, ?2, ?3)')
    .bind(key, JSON.stringify(meal), new Date().toISOString())
    .run();
}
