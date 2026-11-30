import { randomUUID } from 'expo-crypto';
import type { Entry, FoodItem, Goals, Nutrients, QuantityQuestion } from '@/lib/types';

export function emptyNutrients(): Nutrients {
  return { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0, sodium: 0 };
}

function mapNutrients(n: Nutrients, fn: (value: number) => number): Nutrients {
  return {
    calories: fn(n.calories),
    protein: fn(n.protein),
    carbs: fn(n.carbs),
    fat: fn(n.fat),
    fiber: fn(n.fiber),
    sugar: fn(n.sugar),
    sodium: fn(n.sodium),
  };
}

function addNutrients(a: Nutrients, b: Nutrients): Nutrients {
  return {
    calories: a.calories + b.calories,
    protein: a.protein + b.protein,
    carbs: a.carbs + b.carbs,
    fat: a.fat + b.fat,
    fiber: a.fiber + b.fiber,
    sugar: a.sugar + b.sugar,
    sodium: a.sodium + b.sodium,
  };
}

export function scaleNutrients(n: Nutrients, factor: number): Nutrients {
  return mapNutrients(n, (value) => value * factor);
}

export function itemNutrients(item: FoodItem): Nutrients {
  return scaleNutrients(item.nutrients, item.servings);
}

export function sumNutrients(list: Nutrients[]): Nutrients {
  return list.reduce(addNutrients, emptyNutrients());
}

export function entryTotals(entry: Pick<Entry, 'items'>): Nutrients {
  return sumNutrients(entry.items.map(itemNutrients));
}

export function dayTotals(entries: Entry[]): Nutrients {
  return sumNutrients(entries.map(entryTotals));
}

/** Thousands separator added by hand so output does not depend on the device locale. */
export function formatKcal(n: number): string {
  const whole = Math.round(n);
  const sign = whole < 0 ? '-' : '';
  const digits = String(Math.abs(whole));
  return sign + digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** One decimal under 10g when fractional, otherwise whole grams. String() renders -0 as "0". */
export function formatGrams(n: number): string {
  if (n < 10 && !Number.isInteger(n)) {
    return String(Math.round(n * 10) / 10);
  }
  return String(Math.round(n));
}

/**
 * The nutrients behind the "Carbs, fat and more" toggle (carbs, fat, sugar, sodium) as label/value cells
 * for the kit's NutrientGrid. With goals, carbs and fat read "147 / 240 g".
 */
export function moreNutrientCells(
  n: Nutrients,
  goals?: Pick<Goals, 'carbs' | 'fat'>,
): { label: string; value: string }[] {
  const ofGoal = (value: number, goal: number | undefined) =>
    goal === undefined ? `${formatGrams(value)} g` : `${formatGrams(value)} / ${Math.round(goal)} g`;
  return [
    { label: 'Carbs', value: ofGoal(n.carbs, goals?.carbs) },
    { label: 'Fat', value: ofGoal(n.fat, goals?.fat) },
    { label: 'Sugar', value: `${formatGrams(n.sugar)} g` },
    { label: 'Sodium', value: `${formatKcal(n.sodium)} mg` },
  ];
}

/** Items still waiting for the user to answer their quantity question. */
export function countUnanswered(items: FoodItem[]): number {
  return items.filter((item) => item.quantityQuestion).length;
}

/** Calorie range an item's answers could move: estimate × (highest factor − lowest factor). */
function calorieSwing(item: FoodItem): number {
  const factors = item.quantityQuestion?.options.map((option) => option.factor) ?? [];
  if (factors.length === 0) return 0;
  return item.nutrients.calories * (Math.max(...factors) - Math.min(...factors));
}

/** Cooking fat: at least 80% of the item's calories come from fat (9 kcal per gram). */
export function isCookingFat(item: FoodItem): boolean {
  const { calories, fat } = item.nutrients;
  return calories > 0 && fat * 9 >= 0.8 * calories;
}

const FAT_TARGETS: { label: string; grams: number }[] = [
  { label: 'None', grams: 0 },
  { label: '1 tsp', grams: 4.5 },
  { label: '1 tbsp', grams: 13.5 },
  { label: '2 tbsp', grams: 27 },
];
const MAX_FAT_OPTIONS = 4;

function fatWord(name: string): string {
  if (/ghee/i.test(name)) return 'ghee';
  if (/butter/i.test(name)) return 'butter';
  return 'oil';
}

function fatQuestionText(name: string): string {
  const match = /^\s*\S+\s+(in|on)\s+(.+?)\s*$/i.exec(name);
  const word = fatWord(name);
  if (!match) return `How much ${word} was used?`;
  const preposition = match[1].toLowerCase() === 'on' ? 'on' : 'into';
  const raw = match[2];
  const rest = /^The\b/.test(raw) ? raw.charAt(0).toLowerCase() + raw.slice(1) : raw;
  return `How much ${word} went ${preposition} ${rest}?`;
}

/** Options are the grams of fat each answer implies, as factors of the item's estimate. */
function fatQuestionOptions(fat: number): QuantityQuestion['options'] {
  const options: QuantityQuestion['options'] = [];
  for (const target of FAT_TARGETS) {
    const factor = Math.min(10, Math.max(0, Math.round((target.grams / fat) * 100) / 100));
    if (options.length > 0 && options[options.length - 1].factor === factor) continue;
    options.push({ label: target.label, factor });
  }
  return options.slice(0, MAX_FAT_OPTIONS);
}

/**
 * Safety net for cooking fat the model logged without a question. Adds one unless the user
 * stated the amount (confidence 'high'). Other items are returned unchanged.
 */
export function withFatQuestion(item: FoodItem): FoodItem {
  const { fat } = item.nutrients;
  if (!isCookingFat(item) || item.quantityQuestion || item.confidence === 'high' || fat <= 0) {
    return item;
  }
  const options = fatQuestionOptions(fat);
  if (options.length < 2) return item;
  return { ...item, quantityQuestion: { text: fatQuestionText(item.name), options } };
}

/**
 * Keeps the quantity question on the `max` items where the answer changes calories most.
 * The largest-swing cooking-fat question always goes first, since invisible fat is
 * where estimates drift most. The rest drop their question and keep their estimates.
 */
export function capQuestions(items: FoodItem[], max = 2): FoodItem[] {
  const ranked = items
    .map((item, index) => ({ index, swing: calorieSwing(item), fat: isCookingFat(item) }))
    .filter(({ index }) => items[index].quantityQuestion)
    .sort((a, b) => b.swing - a.swing);
  const fatFirst = ranked.find((candidate) => candidate.fat);
  const order = fatFirst ? [fatFirst, ...ranked.filter((candidate) => candidate !== fatFirst)] : ranked;
  const keep = new Set(order.slice(0, max).map(({ index }) => index));
  return items.map((item, index) =>
    item.quantityQuestion && !keep.has(index) ? { ...item, quantityQuestion: null } : item,
  );
}

export function newId(): string {
  return randomUUID();
}
