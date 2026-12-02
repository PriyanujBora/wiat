import type { CatalogFood, Diet, Nutrients } from '@/lib/types';

/**
 * Protein-forward foods an Indian gym-goer actually eats, with fixed numbers per
 * household portion. Used for "protein to go" suggestions, which log without an AI call.
 * Values are rounded from IFCT 2017 and USDA FoodData Central for home-style portions
 * (cooked dishes include about 1 tsp oil per katori). Keep each entry's macros
 * consistent: calories ≈ 4·protein + 4·carbs + 9·fat.
 */

function n(calories: number, protein: number, carbs: number, fat: number, fiber: number, sugar: number, sodium: number): Nutrients {
  return { calories, protein, carbs, fat, fiber, sugar, sodium };
}

function food(id: string, name: string, portion: string, grams: number, diet: Diet, nutrients: Nutrients): CatalogFood {
  return { id, name, portion, grams, diet, nutrients };
}

export const INDIAN_PROTEIN_FOODS: CatalogFood[] = [
  // Vegetarian (dairy, soy, dals, nuts)
  food('paneer', 'Paneer', '100 g (about ½ cup cubes)', 100, 'veg', n(265, 18, 1, 21, 0, 1, 20)),
  food('hung-curd', 'Hung curd', '1 cup (200 g)', 200, 'veg', n(145, 20, 8, 4, 0, 7, 70)),
  food('curd', 'Curd (dahi)', '1 katori (150 g)', 150, 'veg', n(90, 5, 7, 4.5, 0, 7, 55)),
  food('soya-chunks', 'Soya chunks', '50 g dry, cooked', 50, 'veg', n(175, 26, 16, 0.5, 6.5, 3, 10)),
  food('tofu', 'Tofu', '100 g', 100, 'veg', n(145, 17, 3, 8.5, 2, 1, 15)),
  food('whey', 'Whey protein', '1 scoop (30 g) in water', 30, 'veg', n(120, 24, 3, 1.5, 0, 2, 50)),
  food('milk', 'Milk (toned)', '1 glass (250 ml)', 250, 'veg', n(145, 8, 12, 7.5, 0, 12, 110)),
  food('roasted-chana', 'Roasted chana', '1 handful (50 g)', 50, 'veg', n(185, 11, 29, 2.5, 4, 1, 10)),
  food('moong-chilla', 'Moong dal chilla', '2 chillas', 140, 'veg', n(230, 14, 32, 5, 5, 1, 300)),
  food('besan-chilla', 'Besan chilla', '2 chillas', 140, 'veg', n(270, 13, 35, 8, 6, 2, 320)),
  food('rajma', 'Rajma', '1 katori (150 g)', 150, 'veg', n(190, 11, 30, 3, 9, 1, 350)),
  food('chole', 'Chole', '1 katori (150 g)', 150, 'veg', n(210, 10, 30, 6, 9, 2, 380)),
  food('toor-dal', 'Toor dal', '1 katori (150 g)', 150, 'veg', n(120, 7, 20, 1, 5, 1, 300)),
  food('peanuts', 'Roasted peanuts', '1 handful (30 g)', 30, 'veg', n(170, 7.5, 5, 14.5, 2.5, 1, 5)),
  food('peanut-butter', 'Peanut butter', '2 tbsp (32 g)', 32, 'veg', n(190, 8, 6, 16, 2, 3, 140)),
  // Eggs
  food('boiled-eggs', 'Boiled eggs', '2 eggs', 100, 'egg', n(155, 12.5, 1, 10.5, 0, 1, 125)),
  food('egg-whites', 'Egg whites', '4 whites', 130, 'egg', n(70, 14, 1, 0.5, 0, 1, 215)),
  food('egg-bhurji', 'Egg bhurji', '2 eggs, 1 tsp oil', 120, 'egg', n(200, 13, 2, 15.5, 0.5, 1, 300)),
  // Meat and fish
  food('chicken-breast', 'Grilled chicken breast', '150 g cooked', 150, 'non-veg', n(250, 46, 0, 5.5, 0, 0, 110)),
  food('tandoori-chicken', 'Tandoori chicken', '2 pieces (about 150 g meat)', 150, 'non-veg', n(260, 38, 4, 10, 0.5, 2, 600)),
  food('chicken-curry', 'Chicken curry', '1 katori (150 g)', 150, 'non-veg', n(240, 22, 6, 14, 1, 2, 450)),
  food('fish-curry', 'Fish curry', '1 katori (150 g)', 150, 'non-veg', n(200, 22, 5, 10, 1, 2, 450)),
  food('grilled-fish', 'Grilled fish', '150 g cooked', 150, 'non-veg', n(190, 33, 0, 6, 0, 0, 120)),
  food('tuna', 'Tuna in water', '1 can drained (100 g)', 100, 'non-veg', n(115, 26, 0, 1, 0, 0, 300)),
  food('mutton-curry', 'Mutton curry', '1 katori (150 g)', 150, 'non-veg', n(300, 22, 5, 21, 1, 2, 450)),
];

/** veg ⊂ egg ⊂ non-veg: what each diet may be offered. */
export function suitsDiet(food: CatalogFood, diet: Diet): boolean {
  if (diet === 'non-veg') return true;
  if (diet === 'egg') return food.diet !== 'non-veg';
  return food.diet === 'veg';
}
