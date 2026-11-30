import {
  ANALYZE_PATH,
  AnalyzeRequestSchema,
  DEVICE_HEADER,
  DEVICE_ID_PATTERN,
  MAX_BODY_BYTES,
  type AnalyzeResponse,
  type ApiErrorBody,
  type ApiErrorKind,
} from '../src/lib/contract';
import { analyzeWithDeepSeek, UpstreamError } from './deepseek';
import { hashIp, refund, reserve, type QuotaSubject } from './quota';

/**
 * The wiat Worker. Static files in dist/ are served by the assets layer before this
 * code runs; only /api/* reaches it (see run_worker_first in wrangler.jsonc).
 */

const LOCALHOST_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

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

function json(body: AnalyzeResponse | ApiErrorBody, status: number, origin: string | null): Response {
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

/** Reads at most MAX_BODY_BYTES and parses it as JSON. */
async function readJson(request: Request): Promise<{ ok: true; value: unknown } | { ok: false; kind: ApiErrorKind }> {
  const declared = Number(request.headers.get('Content-Length') ?? '0');
  if (declared > MAX_BODY_BYTES) return { ok: false, kind: 'too-large' };
  const buffer = await request.arrayBuffer();
  if (buffer.byteLength > MAX_BODY_BYTES) return { ok: false, kind: 'too-large' };
  try {
    return { ok: true, value: JSON.parse(new TextDecoder().decode(buffer)) };
  } catch {
    return { ok: false, kind: 'bad-request' };
  }
}

async function analyzeMeal(request: Request, env: Env, origin: string | null): Promise<Response> {
  if (!env.DEEPSEEK_API_KEY || !env.IP_SALT) {
    console.error('Missing DEEPSEEK_API_KEY or IP_SALT secret');
    return fail('unavailable', origin);
  }
  if (!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json')) {
    return fail('bad-request', origin);
  }
  const deviceId = request.headers.get(DEVICE_HEADER) ?? '';
  if (!DEVICE_ID_PATTERN.test(deviceId)) return fail('bad-request', origin);

  const body = await readJson(request);
  if (!body.ok) return fail(body.kind, origin);
  const input = AnalyzeRequestSchema.safeParse(body.value);
  if (!input.success) return fail('bad-request', origin);

  const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
  const reservation = await reserve(env.DB, [
    { key: `d:${deviceId.toLowerCase()}`, limit: positiveInt(env.DAILY_LIMIT_DEVICE, 10) },
    { key: `i:${await hashIp(ip, env.IP_SALT)}`, limit: positiveInt(env.DAILY_LIMIT_IP, 60) },
  ]);
  if (!reservation.ok) return fail('daily-limit', origin, dailyLimitMessage(reservation.subject));

  try {
    const meal = await analyzeWithDeepSeek(input.data, env.DEEPSEEK_API_KEY);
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

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);

    const origin = checkOrigin(request, env);
    if (origin === false) return fail('forbidden', null);
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    if (url.pathname === ANALYZE_PATH && request.method === 'POST') {
      return analyzeMeal(request, env, origin);
    }
    return fail('not-found', origin);
  },
} satisfies ExportedHandler<Env>;
