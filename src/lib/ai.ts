import { Platform } from 'react-native';
import {
  ANALYZE_PATH,
  AnalyzeResponseSchema,
  ApiErrorSchema,
  DEVICE_HEADER,
  type AnalyzeRequest,
  type ApiErrorKind,
  type WireFood,
} from '@/lib/contract';
import { getDeviceId } from '@/lib/device';
import { capQuestions, newId, withFatQuestion } from '@/lib/nutrition';
import { AnalysisError } from '@/lib/types';
import type { AnalysisErrorKind, AnalysisResult, FoodItem, MealInput } from '@/lib/types';

/**
 * Where the wiat API lives. Empty on the deployed website, which calls /api on its own
 * origin; set in .env.development for the local Worker, and for native builds.
 */
const API_BASE = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/+$/, '');
/** Longer than the server's own two DeepSeek attempts, so the server answers first. */
const TIMEOUT_MS = 100_000;
const MAX_QUESTIONS = 2;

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

/**
 * One POST with a timeout. The caller's signal and the timeout share a controller,
 * because AbortSignal.any is not available everywhere (Hermes).
 */
async function post(body: AnalyzeRequest, signal?: AbortSignal): Promise<unknown> {
  if (!API_BASE && Platform.OS !== 'web') {
    throw new AnalysisError('unknown', "The app isn't connected to the wiat server. Set EXPO_PUBLIC_API_URL.");
  }
  const deviceId = await getDeviceId();
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, TIMEOUT_MS);
  const forwardAbort = () => controller.abort();
  if (signal?.aborted) controller.abort();
  signal?.addEventListener('abort', forwardAbort);

  try {
    const response = await fetch(`${API_BASE}${ANALYZE_PATH}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', [DEVICE_HEADER]: deviceId },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!response.ok) throw await responseError(response);
    return await response.json();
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
}

function toFoodItem(food: WireFood): FoodItem {
  return { ...food, id: newId(), servings: 1 };
}

/** Sends a typed meal, a photo or both to the wiat API and returns the foods to review. */
export async function analyzeMeal(input: MealInput, opts: { signal?: AbortSignal } = {}): Promise<AnalysisResult> {
  const text = input.text?.trim();
  const json = await post({ text: text || undefined, imageBase64: input.imageBase64 }, opts.signal);
  const parsed = AnalyzeResponseSchema.safeParse(json);
  if (!parsed.success) throw new AnalysisError('unknown', "The answer couldn't be read. Try again.");

  const items = capQuestions(parsed.data.items.map(toFoodItem).map(withFatQuestion), MAX_QUESTIONS);
  if (items.length === 0) {
    throw new AnalysisError(
      'no-food',
      input.imageBase64 ? "I couldn't find food in this photo." : "I couldn't recognise any food in that.",
    );
  }
  return {
    title: parsed.data.title,
    items,
    caveat: parsed.data.caveat,
  };
}
