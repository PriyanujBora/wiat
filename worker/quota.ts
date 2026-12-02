/**
 * The beta's daily quota: a counter per device and per hashed IP in D1. A slot is
 * reserved before the DeepSeek call and handed back when the call fails, so only
 * analyses that reach the user count.
 */

/** India Standard Time, UTC+5:30, with no daylight saving. Quotas reset at midnight there. */
const IST_OFFSET_MS = 330 * 60_000;

const RESERVE_SQL =
  'INSERT INTO usage (day, subject, count) VALUES (?1, ?2, 1) ' +
  'ON CONFLICT (day, subject) DO UPDATE SET count = count + 1 RETURNING count';
const REFUND_SQL = 'UPDATE usage SET count = count - 1 WHERE day = ?1 AND subject = ?2 AND count > 0';

export type QuotaSubject = { key: string; limit: number };

export type Reservation =
  | { ok: true; day: string; subjects: QuotaSubject[]; used: number }
  | { ok: false; subject: QuotaSubject };

export function quotaDay(now = Date.now()): string {
  return new Date(now + IST_OFFSET_MS).toISOString().slice(0, 10);
}

/** SHA-256 of salt and IP, shortened. The raw IP is never stored. */
export async function hashIp(ip: string, salt: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${ip}`));
  return Array.from(new Uint8Array(digest).slice(0, 16), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function refundAll(db: D1Database, day: string, subjects: QuotaSubject[]): Promise<void> {
  await db.batch(subjects.map((s) => db.prepare(REFUND_SQL).bind(day, s.key)));
}

/**
 * Takes one slot from every subject in a single transaction. If any subject is over
 * its limit, the slots are returned and the call is refused. `used` is the first
 * subject's count, which the app is told about.
 */
export async function reserve(db: D1Database, subjects: QuotaSubject[]): Promise<Reservation> {
  const day = quotaDay();
  const results = await db.batch<{ count: number }>(
    subjects.map((s) => db.prepare(RESERVE_SQL).bind(day, s.key)),
  );
  const counts = results.map((result) => result.results[0]?.count ?? Number.POSITIVE_INFINITY);
  const over = subjects.findIndex((s, index) => counts[index] > s.limit);
  if (over !== -1) {
    await refundAll(db, day, subjects);
    return { ok: false, subject: subjects[over] };
  }
  return { ok: true, day, subjects, used: counts[0] };
}

/** Today's count for one subject, read without taking a slot. */
export async function usedToday(db: D1Database, key: string): Promise<number> {
  const row = await db
    .prepare('SELECT count FROM usage WHERE day = ?1 AND subject = ?2')
    .bind(quotaDay(), key)
    .first<{ count: number }>();
  return row?.count ?? 0;
}

export async function refund(db: D1Database, reservation: Extract<Reservation, { ok: true }>): Promise<void> {
  await refundAll(db, reservation.day, reservation.subjects);
}
