/**
 * Shared domain types. This file is the contract between the data layer,
 * the UI kit and the screens. Change it only with the lead's review.
 */

/** Nutrients for one portion. Energy in kcal, sodium in mg, the rest in grams. */
export type Nutrients = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  sodium: number;
};

export type Confidence = 'high' | 'medium' | 'low';

/** One food on the plate, e.g. "Steamed basmati rice". */
export type FoodItem = {
  id: string;
  name: string;
  /** Human portion as estimated, e.g. "1 cup", "2 rotis", "1 medium". */
  portion: string;
  /** Estimated weight of that portion in grams, when it can be estimated. */
  grams: number | null;
  /** Nutrients for `portion` at servings = 1. */
  nutrients: Nutrients;
  /** Multiplier the user can adjust in review: 0.5, 1, 1.5, 2 ... Never <= 0. */
  servings: number;
  confidence: Confidence;
  /**
   * Present only when the amount could not be worked out (e.g. "dal" with no
   * quantity). The review card asks it; answering rescales the item.
   */
  quantityQuestion?: QuantityQuestion | null;
};

/** "How much dal did you have?" with quick answers in household measures. */
export type QuantityQuestion = {
  text: string;
  /** 2–4 answers. `factor` multiplies the estimated portion: ½ katori = 0.5 when the estimate is 1 katori. */
  options: { label: string; factor: number }[];
};

export type EntrySource = 'text' | 'photo';

/** One logged meal in the ledger. */
export type Entry = {
  id: string;
  /** ISO timestamp of when it was logged. */
  createdAt: string;
  /** Local calendar day this entry belongs to, 'YYYY-MM-DD'. */
  date: string;
  /** Short meal name from the model, editable, e.g. "Dal, rice and salad". */
  title: string;
  source: EntrySource;
  /** What the user typed, if anything. */
  note?: string;
  /** Small JPEG thumbnail as a data URI (about 192px), for photo entries. */
  thumbnail?: string;
  items: FoodItem[];
};

/**
 * Daily targets. Calories, protein and fiber are the key three that wiat shows
 * everywhere; carbs and fat live behind the "Carbs, fat and more" toggle.
 */
export type Goals = {
  calories: number;
  protein: number;
  fiber: number;
  carbs: number;
  fat: number;
};

export const DEFAULT_GOALS: Goals = { calories: 2200, protein: 140, fiber: 30, carbs: 240, fat: 70 };

/** The nutrients shown at a glance. Everything else sits behind the "Carbs, fat and more" toggle. */
export const KEY_NUTRIENTS = ['calories', 'protein', 'fiber'] as const;

/** The nutrients behind the "Carbs, fat and more" toggle, in display order. */
export const MORE_NUTRIENTS = ['carbs', 'fat', 'sugar', 'sodium'] as const;

/** DeepSeek models. Only deepseek-flash reads images, so photos always use it. */
export type ModelId = 'deepseek-flash' | 'deepseek-v4-pro';

export const MODELS: { id: ModelId; label: string; detail: string }[] = [
  { id: 'deepseek-flash', label: 'DeepSeek Flash', detail: 'Fast, reads photos' },
  { id: 'deepseek-v4-pro', label: 'DeepSeek V4 Pro', detail: 'Stronger on typed meals; photos still use Flash' },
];

export const DEFAULT_MODEL: ModelId = 'deepseek-flash';

/** The one model that accepts image input. */
export const VISION_MODEL: ModelId = 'deepseek-flash';

/** What the user hands to the analyzer. At least one of text or image is set. */
export type MealInput = {
  text?: string;
  /** Base64 JPEG (no data: prefix), already downscaled to <= 1280px long edge. */
  imageBase64?: string;
  /** Data URI thumbnail to keep on the entry. */
  thumbnail?: string;
};

export type AnalysisResult = {
  title: string;
  items: FoodItem[];
  /** One short sentence from the model when something is uncertain, or null. */
  caveat: string | null;
};

/** Errors the analyzer surfaces, already phrased for people. */
export type AnalysisErrorKind =
  | 'no-key'
  | 'bad-key'
  | 'no-balance'
  | 'rate-limit'
  | 'offline'
  | 'no-food'
  | 'unknown';

export class AnalysisError extends Error {
  kind: AnalysisErrorKind;
  constructor(kind: AnalysisErrorKind, message: string) {
    super(message);
    this.kind = kind;
    this.name = 'AnalysisError';
  }
}
