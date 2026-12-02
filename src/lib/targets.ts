import type { Goals, Profile, TrainingDays, TrainingGoal } from '@/lib/types';

/** Activity factor per training bucket, applied to the basal metabolic rate. */
const ACTIVITY: Record<TrainingDays, number> = { '0-2': 1.375, '3-4': 1.55, '5+': 1.725 };

const PROTEIN_PER_KG: Record<TrainingGoal, number> = { 'build-muscle': 1.8, 'lose-fat': 2.0, 'stay-fit': 1.6 };

/** Calorie clamps keep the targets in a range a body can sustain. */
const CALORIE_RANGE = { female: [1200, 4000], male: [1500, 4500] } as const;

const TRAINING_TEXT: Record<TrainingDays, string> = { '0-2': '0–2', '3-4': '3–4', '5+': '5 or more' };

const FIBER_PER_1000_KCAL = 14;
const FIBER_MIN = 25;
const FIBER_MAX = 45;

export type Targets = {
  goals: Goals;
  maintenance: number;
  explain: { calories: string; protein: string; fiber: string };
};

function roundTo(value: number, step: number): number {
  return Math.round(value / step) * step;
}

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}

/** Mifflin–St Jeor basal metabolic rate, in kcal per day. */
function basalRate(profile: Profile): number {
  const sexOffset = profile.sex === 'male' ? 5 : -161;
  return 10 * profile.weightKg + 6.25 * profile.heightCm - 5 * profile.age + sexOffset;
}

/** Daily targets and the one-line reasons shown on the onboarding targets screen. */
export function computeTargets(profile: Profile): Targets {
  const maintenance = roundTo(basalRate(profile) * ACTIVITY[profile.trainingDays], 10);
  const rawCalories =
    profile.goal === 'build-muscle' ? maintenance + 250 : profile.goal === 'lose-fat' ? maintenance * 0.8 : maintenance;
  const [low, high] = CALORIE_RANGE[profile.sex];
  const calories = clamp(roundTo(rawCalories, 50), low, high);

  const proteinPerKg = PROTEIN_PER_KG[profile.goal];
  const protein = roundTo(profile.weightKg * proteinPerKg, 5);
  const fiberRaw = Math.round((FIBER_PER_1000_KCAL * calories) / 1000);
  const fiber = clamp(fiberRaw, FIBER_MIN, FIBER_MAX);
  const fiberReason =
    fiberRaw < FIBER_MIN
      ? `At least ${FIBER_MIN} g a day, for steady energy and digestion.`
      : fiberRaw > FIBER_MAX
        ? `${FIBER_MAX} g a day is plenty, even at your calories.`
        : `${FIBER_PER_1000_KCAL} g for every 1,000 kcal, for steady energy and digestion.`;
  const fat = roundTo((calories * 0.25) / 9, 5);
  // Carbs take the energy left after protein and fat, never below 50 g.
  const carbs = Math.max(50, roundTo((calories - 4 * protein - 9 * fat) / 4, 5));

  const calorieReason =
    profile.goal === 'build-muscle'
      ? '+250 to build muscle without much fat.'
      : profile.goal === 'lose-fat'
        ? '20% less to lose fat steadily.'
        : 'Kept at maintenance to hold your shape.';
  const proteinReason =
    profile.goal === 'build-muscle'
      ? 'the amount research supports for building muscle.'
      : profile.goal === 'lose-fat'
        ? 'to keep muscle while you lose fat.'
        : 'for staying strong.';

  return {
    goals: { calories, protein, fiber, carbs, fat },
    maintenance,
    explain: {
      calories: `Your maintenance is about ${maintenance.toLocaleString('en-IN')} kcal with ${TRAINING_TEXT[profile.trainingDays]} training days a week. ${calorieReason}`,
      protein: `${proteinPerKg.toFixed(1)} g per kg of your ${profile.weightKg.toLocaleString('en-IN')} kg, ${proteinReason}`,
      fiber: fiberReason,
    },
  };
}
