import { z } from 'zod';
import { capQuestions, newId, withFatQuestion } from '@/lib/nutrition';
import { AnalysisError, VISION_MODEL } from '@/lib/types';
import type { AnalysisResult, FoodItem, MealInput, ModelId, Nutrients, QuantityQuestion } from '@/lib/types';

const ENDPOINT = 'https://api.deepseek.com/chat/completions';
const TIMEOUT_MS = 90_000;
const MAX_TOKENS = 8000;
const MAX_ATTEMPTS = 2;
const MAX_OPTIONS = 4;
const MAX_QUESTIONS = 2;
const MIN_FACTOR = 0;
const MAX_FACTOR = 10;

const QUANTITY_RULE =
  'Ask about quantity only when it really cannot be inferred: for a typed meal with no amount for that food ("dal, rice, roti"), or a photo where the amount is hidden or ambiguous. When you ask, still estimate a typical portion for that food, and give 2 to 4 answer options in everyday household measures for that food (katori or bowl for dal, sabzi and curd; number of rotis or chapatis; cups or plates for rice; pieces; tablespoons for ghee and chutney), each with the factor that multiplies your estimated portion. The option equal to your estimate has factor 1. Never ask about a food whose quantity the user stated or that is clear in the photo. Write the question in plain words, like "How much dal did you have?".';

const FAT_RULE =
  'Log cooking fat as its own item, separate from the dish: when a dish is normally cooked with ghee, oil or butter (dal tadka, sabzi, curries, parathas, fried snacks, eggs fried in oil), add an item such as "Ghee in the dal tadka" or "Oil in the sabzi" with your estimate for a home-cooked portion, and do not also count that fat inside the dish. The dish item\'s fat_g and calories then cover only the fat in its own ingredients, for example about 1 g for a katori of plain dal or a vegetable sabzi, so the fat is never counted twice. If the user said how much fat was used, use that and don\'t ask. Otherwise the fat item always gets a quantity_question like "How much ghee went into the dal?" with options such as {"label": "None", "factor": 0}, {"label": "1 tsp", "factor": 0.33}, {"label": "1 tbsp", "factor": 1}, {"label": "2 tbsp", "factor": 2} when your estimate is 1 tbsp. That fat question always counts as one of the two questions. Ask at most two questions per meal: the cooking fat question first, when the user has not stated the fat, and then the food with the largest portion whose amount the user has not stated.';

const JSON_INSTRUCTION =
  'Reply with json only, exactly in this shape: {"title": "Rice and dal", "caveat": null, "items": [{"name": "Steamed rice", "portion": "1 cup", "grams": 160, "calories": 205, "protein_g": 4, "carbs_g": 45, "fat_g": 0.4, "fiber_g": 0.6, "sugar_g": 0, "sodium_mg": 2, "confidence": "high", "quantity_question": null}, {"name": "Toor dal", "portion": "1 katori", "grams": 150, "calories": 120, "protein_g": 7, "carbs_g": 20, "fat_g": 1, "fiber_g": 5, "sugar_g": 1, "sodium_mg": 300, "confidence": "low", "quantity_question": {"text": "How much dal did you have?", "options": [{"label": "½ katori", "factor": 0.5}, {"label": "1 katori", "factor": 1}, {"label": "2 katori", "factor": 2}]}}, {"name": "Ghee in the dal tadka", "portion": "1 tbsp", "grams": 13, "calories": 115, "protein_g": 0, "carbs_g": 0, "fat_g": 13, "fiber_g": 0, "sugar_g": 0, "sodium_mg": 0, "confidence": "low", "quantity_question": {"text": "How much ghee went into the dal?", "options": [{"label": "None", "factor": 0}, {"label": "1 tsp", "factor": 0.33}, {"label": "1 tbsp", "factor": 1}, {"label": "2 tbsp", "factor": 2}]}}]}';

const SYSTEM_PROMPT =
  'You are a nutrition estimator inside a food diary app for someone training at the gym. The user tells you what they ate, shows you a photo of their plate, or both. Break the meal into its separate foods, one item per distinct food (for example rice, dal, a roti, salad, a sauce, a drink), the way a dietitian would log it. Use the quantities the user states; otherwise estimate a typical portion from the photo or from common serving sizes, and describe it in plain words ("1 cup", "2 rotis", "1 medium banana", "1 tbsp"). Give grams when you can estimate them. Report nutrients for that portion: calories in kcal; protein, carbs, fat, fiber and sugar in grams; sodium in milligrams. The user tracks calories, protein and fiber most closely, so estimate those three with the most care; fiber comes mainly from whole grains, dal and legumes, vegetables and fruit, and is close to zero in white rice, oil, ghee, meat, eggs and dairy. Recognise dishes from every cuisine, including regional Indian, East Asian, Middle Eastern and Western dishes, and include cooking oil, ghee or butter when a dish is normally cooked with it. Set confidence to low when the portion or the dish is a guess. The title is a short, natural name for the whole meal in sentence case, at most five words, such as "Dal, rice and salad". Use caveat for one short sentence only when something important is uncertain, otherwise null. If there is no food or drink at all, return an empty items list and a caveat saying so. ' +
  QUANTITY_RULE + ' ' + FAT_RULE + ' ' + JSON_INSTRUCTION;

const numeric = z.coerce.number();

const QuantityQuestionSchema = z.object({
  text: z.string(),
  options: z.array(z.object({ label: z.string(), factor: numeric })),
});

const FoodSchema = z.object({
  name: z.string(),
  portion: z.string(),
  grams: numeric.nullable(),
  calories: numeric,
  protein_g: numeric,
  carbs_g: numeric,
  fat_g: numeric,
  fiber_g: numeric,
  sugar_g: numeric,
  sodium_mg: numeric,
  confidence: z.enum(['high', 'medium', 'low']).catch('low'),
  quantity_question: QuantityQuestionSchema.nullish().catch(null).transform((value) => value ?? null),
});

const MealSchema = z.object({
  title: z.string(),
  caveat: z.string().nullish().transform((value) => value ?? null),
  items: z.array(FoodSchema),
});

type RawFood = z.infer<typeof FoodSchema>;
type Meal = z.infer<typeof MealSchema>;

type ContentPart = { type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } };

type ChatRequest = {
  model: string;
  messages: { role: 'system' | 'user'; content: string | ContentPart[] }[];
  response_format: { type: 'json_object' };
  max_tokens: number;
  thinking: { type: 'disabled' };
};

const CompletionSchema = z.object({
  choices: z.array(z.object({ message: z.object({ content: z.string().nullish() }) })).min(1),
});

function clampNonNegative(value: number): number {
  return Math.max(0, value);
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(clampNonNegative(value) * factor) / factor;
}

function toNutrients(raw: RawFood): Nutrients {
  return {
    calories: roundTo(raw.calories, 0),
    protein: roundTo(raw.protein_g, 1),
    carbs: roundTo(raw.carbs_g, 1),
    fat: roundTo(raw.fat_g, 1),
    fiber: roundTo(raw.fiber_g, 1),
    sugar: roundTo(raw.sugar_g, 1),
    sodium: roundTo(raw.sodium_mg, 0),
  };
}

function toFoodItem(raw: RawFood): FoodItem | null {
  const name = raw.name.trim();
  if (!name) return null;
  return {
    id: newId(),
    name,
    portion: raw.portion.trim(),
    grams: raw.grams === null ? null : roundTo(raw.grams, 0),
    nutrients: toNutrients(raw),
    servings: 1,
    confidence: raw.confidence,
    quantityQuestion: toQuantityQuestion(raw.quantity_question),
  };
}

/** Keeps only usable answers. Returns null unless at least two options survive. */
function toQuantityQuestion(raw: z.infer<typeof QuantityQuestionSchema> | null): QuantityQuestion | null {
  const text = raw?.text.trim();
  if (!raw || !text) return null;
  const options = raw.options
    .filter((option) => option.label.trim() !== '' && Number.isFinite(option.factor))
    .map((option) => ({
      label: option.label.trim(),
      factor: Math.min(MAX_FACTOR, Math.max(MIN_FACTOR, option.factor)),
    }))
    .slice(0, MAX_OPTIONS);
  return options.length >= 2 ? { text, options } : null;
}

function promptText(text: string | undefined, hasImage: boolean): string {
  if (text) {
    return hasImage ? `Here is what I ate: ${text}\nThe photo shows the plate.` : `Here is what I ate: ${text}`;
  }
  return 'Identify every food on this plate.';
}

function buildUserContent(input: MealInput): string | ContentPart[] {
  const text = promptText(input.text?.trim(), Boolean(input.imageBase64));
  if (!input.imageBase64) return text;
  return [
    { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${input.imageBase64}` } },
    { type: 'text', text },
  ];
}

function buildRequest(input: MealInput, model: ModelId): ChatRequest {
  return {
    model,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: buildUserContent(input) },
    ],
    response_format: { type: 'json_object' },
    max_tokens: MAX_TOKENS,
    thinking: { type: 'disabled' },
  };
}

function isAbortError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'name' in error && error.name === 'AbortError';
}

function statusError(status: number): AnalysisError {
  if (status === 401) return new AnalysisError('bad-key', 'DeepSeek rejected this API key. Check it in Settings.');
  if (status === 402) {
    return new AnalysisError('no-balance', 'Your DeepSeek balance has run out. Top up at platform.deepseek.com.');
  }
  if (status === 429) return new AnalysisError('rate-limit', 'Too many requests right now. Try again in a moment.');
  if (status >= 500) return new AnalysisError('unknown', 'DeepSeek is having trouble right now. Try again.');
  return new AnalysisError('unknown', `Something went wrong (${status}). Try again.`);
}

/**
 * One HTTP call with a 90s timeout. The caller's signal and the timeout share a
 * controller, because AbortSignal.any is not available everywhere (Hermes).
 */
async function postCompletion(body: ChatRequest, apiKey: string, signal?: AbortSignal): Promise<unknown> {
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
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!response.ok) throw statusError(response.status);
    return await response.json();
  } catch (error) {
    if (error instanceof AnalysisError) throw error;
    if (timedOut) throw new AnalysisError('offline', 'DeepSeek took too long to answer. Try again.');
    if (isAbortError(error)) throw error;
    if (error instanceof TypeError) {
      throw new AnalysisError('offline', "Couldn't reach DeepSeek. Check your connection.");
    }
    throw new AnalysisError('unknown', 'Something went wrong. Try again.');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', forwardAbort);
  }
}

function readContent(json: unknown): string | null {
  const parsed = CompletionSchema.safeParse(json);
  if (!parsed.success) return null;
  const content = parsed.data.choices[0].message.content ?? '';
  return content.trim() ? content : null;
}

function parseMeal(content: string): Meal | null {
  let raw: unknown;
  try {
    raw = JSON.parse(content);
  } catch {
    return null;
  }
  const result = MealSchema.safeParse(raw);
  return result.success ? result.data : null;
}

/** Blank or unreadable replies are retried once with the same request. */
async function requestMeal(body: ChatRequest, apiKey: string, signal?: AbortSignal): Promise<Meal> {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const content = readContent(await postCompletion(body, apiKey, signal));
    if (!content) continue;
    const meal = parseMeal(content);
    if (meal) return meal;
  }
  throw new AnalysisError('unknown', 'The response could not be read. Try again.');
}

export async function analyzeMeal(
  input: MealInput,
  opts: { apiKey: string; model: ModelId; signal?: AbortSignal },
): Promise<AnalysisResult> {
  const model = input.imageBase64 ? VISION_MODEL : opts.model;
  const meal = await requestMeal(buildRequest(input, model), opts.apiKey, opts.signal);

  const foods = meal.items
    .map(toFoodItem)
    .filter((item): item is FoodItem => item !== null)
    .map(withFatQuestion);
  const items = capQuestions(foods, MAX_QUESTIONS);
  if (items.length === 0) {
    throw new AnalysisError(
      'no-food',
      input.imageBase64 ? "I couldn't find food in this photo." : "I couldn't recognise any food in that.",
    );
  }
  return {
    title: meal.title.trim(),
    items,
    caveat: meal.caveat?.trim() || null,
  };
}
