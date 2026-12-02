import { INDIAN_PROTEIN_FOODS, suitsDiet } from '@/lib/indianFoods';
import type { CatalogFood, Diet } from '@/lib/types';

const MAX_SUGGESTIONS = 3;
/** Small gaps are not worth a suggestion. */
const MIN_PROTEIN_GAP = 5;
/** A meal under this budget still gets suggestions even when calories are nearly gone. */
const MIN_BUDGET_KCAL = 250;

/** Foods that do the same job; the list never holds two from one group. */
const GROUP_OF: Record<string, string> = {
  paneer: 'dairy',
  'hung-curd': 'dairy',
  curd: 'dairy',
  milk: 'dairy',
  'soya-chunks': 'soy',
  tofu: 'soy',
  whey: 'supplement',
  'roasted-chana': 'legume',
  'moong-chilla': 'legume',
  'besan-chilla': 'legume',
  rajma: 'legume',
  chole: 'legume',
  'toor-dal': 'legume',
  peanuts: 'nuts',
  'peanut-butter': 'nuts',
  'boiled-eggs': 'egg',
  'egg-whites': 'egg',
  'egg-bhurji': 'egg',
  'chicken-breast': 'chicken',
  'tandoori-chicken': 'chicken',
  'chicken-curry': 'chicken',
  'fish-curry': 'fish',
  'grilled-fish': 'fish',
  tuna: 'fish',
  'mutton-curry': 'mutton',
};

function proteinPerKcal(food: CatalogFood): number {
  return food.nutrients.protein / food.nutrients.calories;
}

/**
 * Up to three foods that close the protein gap for this diet. Foods that fit the calorie
 * budget rank first; the rest ranks by protein density (60%) and how much of the gap one
 * portion closes (40%). Whey never leads the list: when picked, it goes last.
 */
export function suggestProtein({
  proteinLeft,
  caloriesLeft,
  diet,
}: {
  proteinLeft: number;
  caloriesLeft: number;
  diet: Diet;
}): CatalogFood[] {
  if (proteinLeft <= MIN_PROTEIN_GAP) return [];

  const candidates = INDIAN_PROTEIN_FOODS.filter((food) => suitsDiet(food, diet));
  const budget = Math.max(caloriesLeft, MIN_BUDGET_KCAL);
  const bestDensity = Math.max(...candidates.map(proteinPerKcal));
  const score = (food: CatalogFood) =>
    0.6 * (proteinPerKcal(food) / bestDensity) + 0.4 * (Math.min(food.nutrients.protein, proteinLeft) / proteinLeft);

  const ranked = [...candidates].sort((a, b) => score(b) - score(a));
  const ordered = [
    ...ranked.filter((food) => food.nutrients.calories <= budget),
    ...ranked.filter((food) => food.nutrients.calories > budget),
  ];

  const picked: CatalogFood[] = [];
  const usedGroups = new Set<string>();
  for (const food of ordered) {
    if (picked.length >= MAX_SUGGESTIONS) break;
    const group = GROUP_OF[food.id] ?? food.id;
    if (usedGroups.has(group)) continue;
    usedGroups.add(group);
    picked.push(food);
  }

  return [...picked.filter((food) => food.id !== 'whey'), ...picked.filter((food) => food.id === 'whey')];
}

export function proteinLine(proteinLeft: number): string {
  return `${Math.round(proteinLeft)} g protein to go`;
}
