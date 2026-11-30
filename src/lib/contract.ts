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
