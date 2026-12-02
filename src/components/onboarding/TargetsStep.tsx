import { StyleSheet, View } from 'react-native';
import { AppText, Button, Card } from '@/components/ui';
import { computeTargets } from '@/lib/targets';
import type { Goals, Profile } from '@/lib/types';
import { space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { StepLayout } from './StepLayout';

export type TargetsStepProps = {
  /** Null only while an answer is missing, which the flow prevents. */
  profile: Profile | null;
  isEdit: boolean;
  onFinish: (profile: Profile, goals: Goals) => void;
};

const fmt = (value: number) => value.toLocaleString('en-IN');

export function TargetsStep({ profile, isEdit, onFinish }: TargetsStepProps) {
  const { colors } = useTheme();
  const targets = profile ? computeTargets(profile) : null;
  const title = profile?.name ? `${profile.name}, here are your daily targets` : 'Your daily targets';

  const rows = targets
    ? [
        { label: 'Calories', value: targets.goals.calories, unit: 'kcal', color: colors.ink, explain: targets.explain.calories },
        { label: 'Protein', value: targets.goals.protein, unit: 'g', color: colors.protein, explain: targets.explain.protein },
        { label: 'Fiber', value: targets.goals.fiber, unit: 'g', color: colors.fiber, explain: targets.explain.fiber },
      ]
    : [];

  return (
    <StepLayout
      title={title}
      helper="Worked out from your goal, training and body."
      footer={
        <Button
          title={isEdit ? 'Save targets' : 'Start logging'}
          size="large"
          block
          disabled={!profile || !targets}
          onPress={() => {
            if (profile && targets) onFinish(profile, targets.goals);
          }}
        />
      }
    >
      <Card>
        {rows.map((row, index) => (
          <View key={row.label} style={[styles.row, index > 0 ? [styles.divider, { borderTopColor: colors.separator }] : null]}>
            <AppText variant="label" tone="secondary">
              {row.label}
            </AppText>
            <AppText variant="serifTitle2" color={row.color} numeric>
              {fmt(row.value)}
              <AppText variant="body" tone="secondary">
                {` ${row.unit}`}
              </AppText>
            </AppText>
            <AppText variant="footnote" tone="secondary">
              {row.explain}
            </AppText>
          </View>
        ))}
      </Card>
      <AppText variant="footnote" tone="secondary">
        You can change these anytime in Settings.
      </AppText>
    </StepLayout>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: space.xs,
    paddingVertical: space.md,
  },
  divider: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
