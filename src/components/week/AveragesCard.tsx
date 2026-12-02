import { StyleSheet, View } from 'react-native';
import { AppText, Card } from '@/components/ui';
import { formatKcal } from '@/lib/nutrition';
import { space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

export type WeekAverages = {
  /** Logged days in the last seven. */
  days: number;
  /** Mean over the logged days. */
  calories: number;
  fiber: number;
};

export type AveragesCardProps = {
  averages: WeekAverages | null;
  calorieGoal: number;
  fiberGoal: number;
  windowDays: number;
};

export function AveragesCard({ averages, calorieGoal, fiberGoal, windowDays }: AveragesCardProps) {
  const { colors } = useTheme();

  return (
    <Card>
      <AppText variant="headline">Averages</AppText>
      {averages ? (
        <>
          <View style={styles.stat}>
            <AppText variant="serifTitle2" numeric>
              {`${formatKcal(Math.round(averages.calories))} kcal`}
            </AppText>
            <AppText variant="footnote" tone="secondary">
              {`a day · goal ${formatKcal(calorieGoal)} kcal`}
            </AppText>
          </View>
          <View style={styles.stat}>
            <AppText variant="serifTitle2" color={colors.fiber} numeric>
              {`${Math.round(averages.fiber)} g fiber`}
            </AppText>
            <AppText variant="footnote" tone="secondary">
              {`a day · goal ${fiberGoal} g`}
            </AppText>
          </View>
          <AppText variant="footnote" tone="secondary">
            {`Based on ${averages.days} logged ${averages.days === 1 ? 'day' : 'days'} in the last ${windowDays}.`}
          </AppText>
        </>
      ) : (
        <AppText variant="body" tone="secondary">
          Log a meal to see your week.
        </AppText>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  stat: {
    marginTop: space.md,
    gap: space.xs,
  },
});
