import { router } from 'expo-router';
import { ListRow } from '@/components/ui';
import type { Diet, Profile, TrainingDays, TrainingGoal } from '@/lib/types';

const GOAL_LABEL: Record<TrainingGoal, string> = {
  'build-muscle': 'Build muscle',
  'lose-fat': 'Lose fat',
  'stay-fit': 'Stay fit',
};

const TRAINING_LABEL: Record<TrainingDays, string> = {
  '0-2': '0–2 days',
  '3-4': '3–4 days',
  '5+': '5+ days',
};

const DIET_LABEL: Record<Diet, string> = {
  veg: 'Veg',
  egg: 'Veg + eggs',
  'non-veg': 'Non-veg',
};

/** "Build muscle · 3–4 days · Veg" */
export function planSummary(profile: Profile): string {
  return [GOAL_LABEL[profile.goal], TRAINING_LABEL[profile.trainingDays], DIET_LABEL[profile.diet]].join(' · ');
}

/** Opens the plan editor (the onboarding steps in edit mode). */
export function PlanRow({ profile }: { profile: Profile | null }) {
  return (
    <ListRow
      title={profile ? planSummary(profile) : 'Set up your plan'}
      accessory="chevron"
      onPress={() => router.push('/profile')}
    />
  );
}
