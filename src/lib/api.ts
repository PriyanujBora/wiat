import { Platform } from 'react-native';
import type { z } from 'zod';
import { ApiErrorSchema, DEVICE_HEADER, type ApiErrorKind } from '@/lib/contract';
import { getDeviceId } from '@/lib/device';
import { AnalysisError } from '@/lib/types';
import type { AnalysisErrorKind } from '@/lib/types';

/**
 * Where the wiat API lives. Empty on the deployed website, which calls /api on its own
 * origin; set in .env.development for the local Worker, and for native builds.
 */
const API_BASE = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/+$/, '');
const DEFAULT_TIMEOUT_MS = 20_000;

function toAppKind(kind: ApiErrorKind): AnalysisErrorKind {
  if (kind === 'daily-limit') return 'daily-limit';
  if (kind === 'timeout') return 'offline';
  return 'unknown';
}

function isAbortError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'name' in error && error.name === 'AbortError';
}

/** Turns a non-2xx response into the server's own message when it sent one. */
async function responseError(response: Response): Promise<AnalysisError> {
  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    // Not JSON: fall through to the generic message.
  }
  const parsed = ApiErrorSchema.safeParse(body);
  if (parsed.success) return new AnalysisError(toAppKind(parsed.data.error.kind), parsed.data.error.message);
  return new AnalysisError('unknown', `Something went wrong (${response.status}). Try again.`);
}

type PostOptions = { signal?: AbortSignal; timeoutMs?: number };

/**
 * POSTs JSON to the wiat API with this install's device id and checks the reply against
 * `schema`. Every failure becomes an AnalysisError with a message written for people;
 * only the caller's own abort is rethrown as is. The caller's signal and the timeout
 * share a controller, because AbortSignal.any is not available everywhere (Hermes).
 */
export async function postApi<T>(path: string, body: unknown, schema: z.ZodType<T>, opts: PostOptions = {}): Promise<T> {
  if (!API_BASE && Platform.OS !== 'web') {
    throw new AnalysisError('unknown', "The app isn't connected to the wiat server. Set EXPO_PUBLIC_API_URL.");
  }
  const { signal, timeoutMs = DEFAULT_TIMEOUT_MS } = opts;
  const deviceId = await getDeviceId();
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const forwardAbort = () => controller.abort();
  if (signal?.aborted) controller.abort();
  signal?.addEventListener('abort', forwardAbort);

  let json: unknown;
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', [DEVICE_HEADER]: deviceId },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!response.ok) throw await responseError(response);
    json = await response.json();
  } catch (error) {
    if (error instanceof AnalysisError) throw error;
    if (timedOut) throw new AnalysisError('offline', 'That took too long. Try again.');
    if (isAbortError(error)) throw error;
    if (error instanceof TypeError) {
      throw new AnalysisError('offline', "Couldn't reach wiat. Check your connection.");
    }
    throw new AnalysisError('unknown', 'Something went wrong. Try again.');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', forwardAbort);
  }

  const parsed = schema.safeParse(json);
  if (!parsed.success) throw new AnalysisError('unknown', "The answer couldn't be read. Try again.");
  return parsed.data;
}
