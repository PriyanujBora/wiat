import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Card, Collapsible, Disclosure, MacroBar, NutrientGrid, ProgressRing } from '@/components/ui';
import { dayTotals, formatKcal, moreNutrientCells } from '@/lib/nutrition';
import { useDayEntries, useLedger } from '@/store/ledger';
import { space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

const RING_SIZE = 84;
const RING_STROKE = 8;

/**
 * Calories eaten on the selected day, against goal, with the key two bars (protein and fiber).
 * Carbs, fat, sugar and sodium sit behind the "Carbs, fat and more" toggle.
 */
export function DaySummary() {
  const { colors } = useTheme();
  const selectedDate = useLedger((s) => s.selectedDate);
  const goals = useLedger((s) => s.goals);
  const totals = dayTotals(useDayEntries(selectedDate));
  const [expanded, setExpanded] = useState(false);

  const eaten = Math.round(totals.calories);
  const goal = Math.round(goals.calories);
  const remaining = goal - eaten;
  const over = remaining < 0;
  const ratio = goal > 0 ? totals.calories / goal : 0;
  const proteinGoalHit = goals.protein > 0 && totals.protein >= goals.protein;

  const ringLabel = over
    ? `${formatKcal(eaten)} of ${formatKcal(goal)} kcal eaten, ${formatKcal(-remaining)} over`
    : `${formatKcal(eaten)} of ${formatKcal(goal)} kcal eaten, ${formatKcal(remaining)} left`;

  return (
    <Card>
      <View style={styles.top}>
        <View style={styles.summary}>
          <AppText variant="display" numeric>
            {formatKcal(eaten)}
          </AppText>
          <AppText variant="subhead" tone="secondary" numeric>
            {`of ${formatKcal(goal)} kcal · `}
            {over ? (
              <AppText variant="subhead" weight="semibold" numeric color={colors.danger}>
                {`${formatKcal(-remaining)} over`}
              </AppText>
            ) : (
              `${formatKcal(remaining)} left`
            )}
          </AppText>
        </View>
        <ProgressRing
          size={RING_SIZE}
          strokeWidth={RING_STROKE}
          progress={ratio}
          color={colors.accent}
          accessibilityLabel={ringLabel}
        />
      </View>
      <View style={styles.lower}>
        <View style={styles.bars}>
          <MacroBar label="Protein" value={totals.protein} goal={goals.protein} color={colors.protein} />
          <MacroBar label="Fiber" value={totals.fiber} goal={goals.fiber} color={colors.fiber} />
          {proteinGoalHit ? (
            <AppText variant="subhead" tone="success">
              Protein goal hit. Nice work!
            </AppText>
          ) : null}
        </View>
        <Disclosure
          expanded={expanded}
          onToggle={() => setExpanded((open) => !open)}
          style={styles.disclosure}
        />
        <Collapsible expanded={expanded}>
          <View style={styles.grid}>
            <NutrientGrid cells={moreNutrientCells(totals, goals)} animated={false} />
          </View>
        </Collapsible>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
  },
  summary: {
    flexShrink: 1,
  },
  lower: {
    marginTop: space.lg,
  },
  bars: {
    gap: space.md,
  },
  disclosure: {
    marginTop: space.xs,
    marginBottom: -space.md,
  },
  grid: {
    paddingTop: space.xs,
  },
});
