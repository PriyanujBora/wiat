import {
  ANALYZE_PATH,
  AnalyzeRequestSchema,
  BACKUP_PATH,
  BackupRequestSchema,
  DEVICE_HEADER,
  DEVICE_ID_PATTERN,
  FEEDBACK_PATH,
  FeedbackRequestSchema,
  MAX_BACKUP_BYTES,
  MAX_BODY_BYTES,
  RESTORE_PATH,
  RestoreRequestSchema,
  WAITLIST_PATH,
  WaitlistRequestSchema,
  type AnalyzeResponse,
  type ApiErrorBody,
  type ApiErrorKind,
} from '../src/lib/contract';
import { analysisKey, readCachedMeal, sha256Hex, storeCachedMeal } from './cache';
import { analyzeWithDeepSeek, UpstreamError } from './deepseek';
import { hashIp, refund, reserve, usedToday, type QuotaSubject } from './quota';

/**
 * The wiat Worker. Static files in dist/ are served by the assets layer before this
 * code runs; only /api/* reaches it (see run_worker_first in wrangler.jsonc).
 */

/** A restore answer: the snapshot exactly as the app saved it, and when. */
type RestoreResponse = { snapshot: Record<string, unknown>; savedAt: string };

const LOCALHOST_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;
/** Generous for a person, tight for a script. Feedback and sign-ups cost nothing but rows. */
const DAILY_LIMIT_FEEDBACK = 30;
const DAILY_LIMIT_WAITLIST = 5;
/** Feedback and sign-ups are tiny; a big body is not one of ours. */
const MAX_SMALL_BODY_BYTES = 64 * 1024;
/** Auto-backup saves after most edits, so it gets a higher limit than the others. */
const DAILY_LIMIT_BACKUP = 200;
/** Restore is for a new phone or a cleared browser. Every attempt counts, so a code can't be guessed. */
const DAILY_LIMIT_RESTORE = 20;

const STATUS: Record<ApiErrorKind, number> = {
  'bad-request': 400,
  forbidden: 403,
  'not-found': 404,
  'too-large': 413,
  'daily-limit': 429,
  unreadable: 502,
  busy: 503,
  unavailable: 503,
  timeout: 504,
};

const MESSAGES: Record<Exclude<ApiErrorKind, 'daily-limit'>, string> = {
  'bad-request': "That meal couldn't be sent. Try again.",
  forbidden: 'This request is not allowed.',
  'not-found': 'Not found.',
  'too-large': 'That photo is too large. Try another one.',
  unreadable: "The answer couldn't be read. Try again.",
  busy: 'wiat is busy right now. Try again in a minute.',
  unavailable: "wiat can't analyze meals right now. Try again later.",
  timeout: 'That took too long. Try again.',
};

const SMALL_LIMIT_MESSAGE = "That's a lot for one day. Try again tomorrow.";
const TOO_LONG_MESSAGE = "That's too long. Shorten it and try again.";
const BACKUP_PAUSED_MESSAGE = 'Backups are paused for today. They resume tomorrow.';
const BACKUP_TOO_LARGE_MESSAGE = 'Your backup is too large to save.';
const BACKUP_FAILED_MESSAGE = "Your backup couldn't be saved. Try again later.";
const RESTORE_LIMIT_MESSAGE = 'Too many restore attempts today. Try again tomorrow.';
const RESTORE_FAILED_MESSAGE = "That code doesn't look right. It has 16 letters and numbers.";
const RESTORE_NOT_FOUND_MESSAGE = 'No backup found for that code. Check it and try again.';

function dailyLimitMessage(subject: QuotaSubject): string {
  return subject.key.startsWith('d:')
    ? `That's all ${subject.limit} meal analyses for today. More unlock at midnight.`
    : 'This network has used up today’s meal analyses. More unlock at midnight.';
}

/** The Origin to echo in CORS headers, null for requests without one, or false when refused. */
function checkOrigin(request: Request, env: Env): string | null | false {
  const origin = request.headers.get('Origin');
  // Native apps and server-to-server calls send no Origin. The quota still applies to them.
  if (!origin) return null;
  if (origin === new URL(request.url).origin) return origin;
  const allowed = env.ALLOWED_ORIGINS.split(',').map((value) => value.trim()).filter(Boolean);
  if (allowed.includes(origin)) return origin;
  if (env.ALLOW_LOCALHOST === 'true' && LOCALHOST_ORIGIN.test(origin)) return origin;
  return false;
}

function corsHeaders(origin: string | null): Record<string, string> {
  if (!origin) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': `Content-Type, ${DEVICE_HEADER}`,
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function json(
  body: AnalyzeResponse | ApiErrorBody | { ok: true } | { ok: true; savedAt: string } | RestoreResponse,
  status: number,
  origin: string | null,
): Response {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store', ...corsHeaders(origin) },
  });
}

function fail(kind: ApiErrorKind, origin: string | null, message?: string): Response {
  const text = message ?? (kind === 'daily-limit' ? 'Daily limit reached.' : MESSAGES[kind]);
  return json({ error: { kind, message: text } }, STATUS[kind], origin);
}

function positiveInt(value: string, fallback: number): number {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/** Reads at most `maxBytes` and parses it as JSON. */
async function readJson(
  request: Request,
  maxBytes = MAX_BODY_BYTES,
): Promise<{ ok: true; value: unknown } | { ok: false; kind: ApiErrorKind }> {
  const declared = Number(request.headers.get('Content-Length') ?? '0');
  if (declared > maxBytes) return { ok: false, kind: 'too-large' };
  const buffer = await request.arrayBuffer();
  if (buffer.byteLength > maxBytes) return { ok: false, kind: 'too-large' };
  try {
    return { ok: true, value: JSON.parse(new TextDecoder().decode(buffer)) };
  } catch {
    return { ok: false, kind: 'bad-request' };
  }
}

/** The device id of a JSON request, or null when the request isn't one of ours. */
function deviceOf(request: Request): string | null {
  if (!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json')) return null;
  const deviceId = request.headers.get(DEVICE_HEADER) ?? '';
  return DEVICE_ID_PATTERN.test(deviceId) ? deviceId.toLowerCase() : null;
}

async function analyzeMeal(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
  origin: string | null,
): Promise<Response> {
  if (!env.DEEPSEEK_API_KEY || !env.IP_SALT) {
    console.error('Missing DEEPSEEK_API_KEY or IP_SALT secret');
    return fail('unavailable', origin);
  }
  const deviceId = deviceOf(request);
  if (!deviceId) return fail('bad-request', origin);

  const body = await readJson(request);
  if (!body.ok) return fail(body.kind, origin);
  const input = AnalyzeRequestSchema.safeParse(body.value);
  if (!input.success) return fail('bad-request', origin);

  // Typed meals only. A cache hit costs no DeepSeek call and no quota slot, so it is answered before reserving.
  const cacheKey = input.data.text && !input.data.imageBase64 ? await analysisKey(input.data.text) : null;
  if (cacheKey) {
    const cached = await readCachedMeal(env.DB, cacheKey);
    if (cached) {
      const limit = positiveInt(env.DAILY_LIMIT_DEVICE, 10);
      const used = await usedToday(env.DB, `d:${deviceId}`);
      return json({ ...cached, quota: { used, limit } }, 200, origin);
    }
  }

  const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
  const reservation = await reserve(env.DB, [
    { key: `d:${deviceId}`, limit: positiveInt(env.DAILY_LIMIT_DEVICE, 10) },
    { key: `i:${await hashIp(ip, env.IP_SALT)}`, limit: positiveInt(env.DAILY_LIMIT_IP, 60) },
  ]);
  if (!reservation.ok) return fail('daily-limit', origin, dailyLimitMessage(reservation.subject));

  try {
    const meal = await analyzeWithDeepSeek(input.data, env.DEEPSEEK_API_KEY);
    if (cacheKey && meal.items.length > 0) {
      ctx.waitUntil(
        storeCachedMeal(env.DB, cacheKey, meal).catch((error) => console.error('Cache write failed', error)),
      );
    }
    return json(
      { ...meal, quota: { used: reservation.used, limit: reservation.subjects[0].limit } },
      200,
      origin,
    );
  } catch (error) {
    await refund(env.DB, reservation);
    if (error instanceof UpstreamError) {
      console.error('Analysis failed', error.kind, error.message);
      return fail(error.kind, origin);
    }
    console.error('Analysis crashed', error);
    return fail('unavailable', origin);
  }
}

/** "Estimate off? Flag meal": stores the reason and the meal as the person saw it. */
async function saveFeedback(request: Request, env: Env, origin: string | null): Promise<Response> {
  const deviceId = deviceOf(request);
  if (!deviceId) return fail('bad-request', origin);
  const body = await readJson(request, MAX_SMALL_BODY_BYTES);
  if (!body.ok) return fail(body.kind, origin, body.kind === 'too-large' ? TOO_LONG_MESSAGE : undefined);
  const input = FeedbackRequestSchema.safeParse(body.value);
  if (!input.success) return fail('bad-request', origin);

  const reservation = await reserve(env.DB, [{ key: `f:${deviceId}`, limit: DAILY_LIMIT_FEEDBACK }]);
  if (!reservation.ok) return fail('daily-limit', origin, SMALL_LIMIT_MESSAGE);

  const { entryId, reason, note, meal } = input.data;
  await env.DB.prepare(
    'INSERT INTO feedback (created_at, device, entry_id, reason, note, meal) VALUES (?1, ?2, ?3, ?4, ?5, ?6)',
  )
    .bind(new Date().toISOString(), deviceId, entryId, reason, note || null, JSON.stringify(meal))
    .run();
  return json({ ok: true }, 200, origin);
}

/**
 * Native beta waitlist. Signing up twice is not an error, and the answer is the same
 * either way, so the endpoint never reveals whether an email is already on the list.
 */
async function joinWaitlist(request: Request, env: Env, origin: string | null): Promise<Response> {
  const deviceId = deviceOf(request);
  if (!deviceId) return fail('bad-request', origin);
  const body = await readJson(request, MAX_SMALL_BODY_BYTES);
  if (!body.ok) return fail(body.kind, origin, body.kind === 'too-large' ? TOO_LONG_MESSAGE : undefined);
  const input = WaitlistRequestSchema.safeParse(body.value);
  if (!input.success) return fail('bad-request', origin, "That email doesn't look right. Check it and try again.");

  const reservation = await reserve(env.DB, [{ key: `w:${deviceId}`, limit: DAILY_LIMIT_WAITLIST }]);
  if (!reservation.ok) return fail('daily-limit', origin, SMALL_LIMIT_MESSAGE);

  await env.DB.prepare(
    'INSERT INTO waitlist (email, platform, device, created_at) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (email) DO NOTHING',
  )
    .bind(input.data.email, input.data.platform, deviceId, new Date().toISOString())
    .run();
  return json({ ok: true }, 200, origin);
}

/**
 * Auto-backup: stores the ledger snapshot under the SHA-256 of its restore code. Saving
 * again with the same code replaces the snapshot, so the code is the only key a person needs.
 */
async function saveBackup(request: Request, env: Env, origin: string | null): Promise<Response> {
  const deviceId = deviceOf(request);
  if (!deviceId) return fail('bad-request', origin, BACKUP_FAILED_MESSAGE);
  const body = await readJson(request, MAX_BACKUP_BYTES);
  if (!body.ok) {
    return fail(body.kind, origin, body.kind === 'too-large' ? BACKUP_TOO_LARGE_MESSAGE : BACKUP_FAILED_MESSAGE);
  }
  const input = BackupRequestSchema.safeParse(body.value);
  if (!input.success) return fail('bad-request', origin, BACKUP_FAILED_MESSAGE);

  const reservation = await reserve(env.DB, [{ key: `b:${deviceId}`, limit: DAILY_LIMIT_BACKUP }]);
  if (!reservation.ok) return fail('daily-limit', origin, BACKUP_PAUSED_MESSAGE);

  const savedAt = new Date().toISOString();
  try {
    await env.DB.prepare(
      'INSERT INTO backups (code_hash, snapshot, updated_at, device) VALUES (?1, ?2, ?3, ?4) ' +
        'ON CONFLICT(code_hash) DO UPDATE SET snapshot = excluded.snapshot, updated_at = excluded.updated_at, device = excluded.device',
    )
      .bind(await sha256Hex(input.data.code), JSON.stringify(input.data.snapshot), savedAt, deviceId)
      .run();
  } catch (error) {
    console.error('Backup failed', error);
    await refund(env.DB, reservation);
    return fail('unavailable', origin, BACKUP_FAILED_MESSAGE);
  }
  return json({ ok: true, savedAt }, 200, origin);
}

/**
 * Restore by code. Every attempt takes a slot per hashed IP, found or not, so the
 * 80-bit code can't be searched at any useful speed.
 */
async function restoreBackup(request: Request, env: Env, origin: string | null): Promise<Response> {
  if (!env.IP_SALT) {
    console.error('Missing IP_SALT secret');
    return fail('unavailable', origin);
  }
  const deviceId = deviceOf(request);
  if (!deviceId) return fail('bad-request', origin, RESTORE_FAILED_MESSAGE);
  const body = await readJson(request, MAX_SMALL_BODY_BYTES);
  if (!body.ok) {
    return fail(body.kind, origin, body.kind === 'too-large' ? TOO_LONG_MESSAGE : RESTORE_FAILED_MESSAGE);
  }
  const input = RestoreRequestSchema.safeParse(body.value);
  if (!input.success) return fail('bad-request', origin, RESTORE_FAILED_MESSAGE);

  const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
  const reservation = await reserve(env.DB, [
    { key: `r:${await hashIp(ip, env.IP_SALT)}`, limit: DAILY_LIMIT_RESTORE },
  ]);
  if (!reservation.ok) return fail('daily-limit', origin, RESTORE_LIMIT_MESSAGE);

  const row = await env.DB.prepare('SELECT snapshot, updated_at FROM backups WHERE code_hash = ?1')
    .bind(await sha256Hex(input.data.code))
    .first<{ snapshot: string; updated_at: string }>();
  if (!row) return fail('not-found', origin, RESTORE_NOT_FOUND_MESSAGE);
  return json({ snapshot: JSON.parse(row.snapshot) as Record<string, unknown>, savedAt: row.updated_at }, 200, origin);
}

export default {
  async fetch(request, env, ctx): Promise<Response> {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);

    const origin = checkOrigin(request, env);
    if (origin === false) return fail('forbidden', null);
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    if (request.method === 'POST') {
      if (url.pathname === ANALYZE_PATH) return analyzeMeal(request, env, ctx, origin);
      if (url.pathname === FEEDBACK_PATH) return saveFeedback(request, env, origin);
      if (url.pathname === WAITLIST_PATH) return joinWaitlist(request, env, origin);
      if (url.pathname === BACKUP_PATH) return saveBackup(request, env, origin);
      if (url.pathname === RESTORE_PATH) return restoreBackup(request, env, origin);
    }
    return fail('not-found', origin);
  },
} satisfies ExportedHandler<Env>;
