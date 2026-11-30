import { postApi } from '@/lib/api';
import { ANALYZE_PATH, AnalyzeResponseSchema, type WireFood } from '@/lib/contract';
import { capQuestions, newId, withFatQuestion } from '@/lib/nutrition';
import { AnalysisError } from '@/lib/types';
import type { AnalysisResult, FoodItem, MealInput } from '@/lib/types';

/** Longer than the server's own two DeepSeek attempts, so the server answers first. */
const TIMEOUT_MS = 100_000;
const MAX_QUESTIONS = 2;

function toFoodItem(food: WireFood): FoodItem {
  return { ...food, id: newId(), servings: 1 };
}

/** Sends a typed meal, a photo or both to the wiat API and returns the foods to review. */
export async function analyzeMeal(input: MealInput, opts: { signal?: AbortSignal } = {}): Promise<AnalysisResult> {
  const text = input.text?.trim();
  const result = await postApi(
    ANALYZE_PATH,
    { text: text || undefined, imageBase64: input.imageBase64 },
    AnalyzeResponseSchema,
    { signal: opts.signal, timeoutMs: TIMEOUT_MS },
  );

  const items = capQuestions(result.items.map(toFoodItem).map(withFatQuestion), MAX_QUESTIONS);
  if (items.length === 0) {
    throw new AnalysisError(
      'no-food',
      input.imageBase64 ? "I couldn't find food in this photo." : "I couldn't recognise any food in that.",
    );
  }
  return { title: result.title, items, caveat: result.caveat };
}
