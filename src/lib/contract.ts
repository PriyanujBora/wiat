import { z } from 'zod';

/**
 * The wire format between the app and the wiat API in worker/. Both sides import this
 * file, so it must import nothing but zod: no React Native, no '@/' paths.
 */

export const ANALYZE_PATH = '/api/analyze-meal';

/** Anonymous per-install id, sent on every API call for the daily quota. */
export const DEVICE_HEADER = 'X-Wiat-Device';
export const DEVICE_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Largest request body the API reads. A 1024px JPEG is about 0.3 MB as base64. */
export const MAX_BODY_BYTES = 2 * 1024 * 1024;
export const MAX_TEXT_LENGTH = 1000;

const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;
/** Every JPEG starts with FF D8 FF, which is "/9j/" in base64. */
const JPEG_BASE64_PREFIX = '/9j/';

export const AnalyzeRequestSchema = z
  .object({
    text: z.string().trim().max(MAX_TEXT_LENGTH).optional(),
    imageBase64: z
      .string()
      .max(MAX_BODY_BYTES)
      .refine((value) => value.startsWith(JPEG_BASE64_PREFIX) && BASE64.test(value), 'Not a base64 JPEG')
      .optional(),
  })
  .refine((body) => Boolean(body.text) || Boolean(body.imageBase64), 'Send text, a photo or both');

export type AnalyzeRequest = z.infer<typeof AnalyzeRequestSchema>;

const NutrientsSchema = z.object({
  calories: z.number(),
  protein: z.number(),
  carbs: z.number(),
  fat: z.number(),
  fiber: z.number(),
  sugar: z.number(),
  sodium: z.number(),
});

const QuantityQuestionSchema = z.object({
  text: z.string(),
  options: z.array(z.object({ label: z.string(), factor: z.number() })),
});

/** A food as the API returns it: a FoodItem without the app's id and servings. */
export const WireFoodSchema = z.object({
  name: z.string(),
  portion: z.string(),
  grams: z.number().nullable(),
  nutrients: NutrientsSchema,
  confidence: z.enum(['high', 'medium', 'low']),
  quantityQuestion: QuantityQuestionSchema.nullable(),
});

export type WireFood = z.infer<typeof WireFoodSchema>;

export const AnalyzeResponseSchema = z.object({
  title: z.string(),
  caveat: z.string().nullable(),
  /** Empty when the model found no food; the app explains that. */
  items: z.array(WireFoodSchema),
  /** This device's analyses today, counting this one. */
  quota: z.object({ used: z.number(), limit: z.number() }),
});

export type AnalyzeResponse = z.infer<typeof AnalyzeResponseSchema>;

export const FEEDBACK_PATH = '/api/feedback';
export const WAITLIST_PATH = '/api/waitlist';

export const FEEDBACK_REASONS = ['wrong-portion', 'missing-item', 'calories-high', 'calories-low'] as const;
export type FeedbackReason = (typeof FEEDBACK_REASONS)[number];
export const MAX_FEEDBACK_NOTE = 200;
const MAX_FEEDBACK_ITEMS = 40;

/** A logged food as sent with a flag: what the person saw, without ids. */
const FlaggedFoodSchema = z.object({
  name: z.string().max(200),
  portion: z.string().max(200),
  grams: z.number().nullable(),
  servings: z.number(),
  nutrients: NutrientsSchema,
});

export const FeedbackRequestSchema = z.object({
  entryId: z.string().min(1).max(100),
  reason: z.enum(FEEDBACK_REASONS),
  note: z.string().trim().max(MAX_FEEDBACK_NOTE).optional(),
  meal: z.object({
    title: z.string().max(200),
    source: z.enum(['text', 'photo']),
    /** What the person typed, if anything. Never the photo. */
    text: z.string().max(MAX_TEXT_LENGTH).optional(),
    items: z.array(FlaggedFoodSchema).max(MAX_FEEDBACK_ITEMS),
  }),
});

export type FeedbackRequest = z.infer<typeof FeedbackRequestSchema>;

export const WAITLIST_PLATFORMS = ['android', 'ios', 'other'] as const;
export type WaitlistPlatform = (typeof WAITLIST_PLATFORMS)[number];

export const WaitlistRequestSchema = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  platform: z.enum(WAITLIST_PLATFORMS),
});

export type WaitlistRequest = z.infer<typeof WaitlistRequestSchema>;

/** Feedback and waitlist answer with this when they succeed. */
export const OkResponseSchema = z.object({ ok: z.literal(true) });

export const BACKUP_PATH = '/api/backup';
export const RESTORE_PATH = '/api/restore';

/**
 * A restore code: 16 characters of Crockford base32 (no I, L, O or U), shown and typed as
 * four groups, e.g. "7K3Q-M9XD-2HPA-V8RN". 80 random bits, so it cannot be guessed.
 * The server stores only a SHA-256 of the normalized code.
 */
export const BACKUP_CODE_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export const BACKUP_CODE_PATTERN = /^[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/;

/** Uppercases, maps look-alikes (O to 0, I and L to 1), drops spaces, and regroups as XXXX-XXXX-XXXX-XXXX. */
export function normalizeBackupCode(input: string): string {
  const raw = input
    .toUpperCase()
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1')
    .replace(/[^0-9A-Z]/g, '');
  return raw.match(/.{1,4}/g)?.join('-') ?? '';
}

/** A backup is the ledger without photo thumbnails; 1.5 MB holds years of meals. */
export const MAX_BACKUP_BYTES = 1_500_000;

export const BackupRequestSchema = z.object({
  code: z.string().regex(BACKUP_CODE_PATTERN),
  /** The LedgerSnapshot from src/store/ledger.ts. The server stores it as opaque JSON. */
  snapshot: z.record(z.string(), z.unknown()),
});

export const BackupResponseSchema = z.object({ ok: z.literal(true), savedAt: z.string() });

export const RestoreRequestSchema = z.object({ code: z.string().regex(BACKUP_CODE_PATTERN) });

export const RestoreResponseSchema = z.object({
  snapshot: z.record(z.string(), z.unknown()),
  savedAt: z.string(),
});

export const API_ERROR_KINDS = [
  'bad-request',
  'too-large',
  'forbidden',
  'not-found',
  'daily-limit',
  'busy',
  'timeout',
  'unreadable',
  'unavailable',
] as const;

export type ApiErrorKind = (typeof API_ERROR_KINDS)[number];

/** Every non-2xx response has this body. `message` is written for people. */
export const ApiErrorSchema = z.object({
  error: z.object({ kind: z.enum(API_ERROR_KINDS), message: z.string() }),
});

export type ApiErrorBody = z.infer<typeof ApiErrorSchema>;
