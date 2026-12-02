import type { Diet, Profile, Sex, TrainingDays, TrainingGoal } from '@/lib/types';

/** What the flow has collected so far. Starts empty, or from the saved profile when editing. */
export type Draft = Partial<Profile>;

export type StepId = 'welcome' | 'name' | 'goal' | 'training' | 'body' | 'diet' | 'targets' | 'restore';

/** First run: Welcome through Targets. Restore is reached from Welcome, off this list. */
export const FIRST_RUN_STEPS: StepId[] = ['welcome', 'name', 'goal', 'training', 'body', 'diet', 'targets'];

/** Edit mode (/profile) skips Welcome and Name. */
export const EDIT_STEPS: StepId[] = ['goal', 'training', 'body', 'diet', 'targets'];

export type ChoiceOption<T extends string> = { value: T; title: string; detail?: string };

export const GOAL_OPTIONS: ChoiceOption<TrainingGoal>[] = [
  { value: 'build-muscle', title: 'Build muscle', detail: 'Gain size and strength' },
  { value: 'lose-fat', title: 'Lose fat', detail: 'Get leaner, keep your muscle' },
  { value: 'stay-fit', title: 'Stay fit', detail: 'Hold your shape, feel good' },
];

export const TRAINING_OPTIONS: ChoiceOption<TrainingDays>[] = [
  { value: '0-2', title: '0–2 days a week', detail: 'Just starting out' },
  { value: '3-4', title: '3–4 days a week', detail: 'Most gym-goers' },
  { value: '5+', title: '5 or more', detail: 'Training hard' },
];

export const DIET_OPTIONS: ChoiceOption<Diet>[] = [
  { value: 'veg', title: 'Vegetarian', detail: 'No eggs, no meat' },
  { value: 'egg', title: 'Vegetarian + eggs', detail: 'Eggs, no meat' },
  { value: 'non-veg', title: 'Non-veg', detail: 'Chicken, fish, mutton' },
];

export const SEX_OPTIONS: { value: Sex; label: string }[] = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
];

export const AGE_RANGE = { min: 13, max: 90 };
export const HEIGHT_RANGE = { min: 120, max: 230 };
export const WEIGHT_RANGE = { min: 30, max: 250 };

type Range = { min: number; max: number };

function inRange(value: number | undefined, range: Range): value is number {
  return value !== undefined && Number.isInteger(value) && value >= range.min && value <= range.max;
}

/** True when a value has been typed and is outside its range. Blank is not an error yet. */
export function outOfRange(value: number | undefined, range: Range): boolean {
  return value !== undefined && !inRange(value, range);
}

/** Sex and the three numbers are all present and in range. */
export function bodyIsValid(draft: Draft): boolean {
  return (
    draft.sex !== undefined &&
    inRange(draft.age, AGE_RANGE) &&
    inRange(draft.heightCm, HEIGHT_RANGE) &&
    inRange(draft.weightKg, WEIGHT_RANGE)
  );
}

/** A complete, valid profile, or null while any answer is still missing. */
export function toProfile(draft: Draft): Profile | null {
  const { goal, trainingDays, diet, sex, age, heightCm, weightKg } = draft;
  if (!goal || !trainingDays || !diet || !sex) return null;
  if (!inRange(age, AGE_RANGE) || !inRange(heightCm, HEIGHT_RANGE) || !inRange(weightKg, WEIGHT_RANGE)) return null;
  return { name: (draft.name ?? '').trim(), goal, trainingDays, diet, sex, age, heightCm, weightKg };
}
