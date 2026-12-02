import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { AppText, Button, Card, Divider } from '@/components/ui';
import { success } from '@/lib/haptics';
import { formatGrams, formatKcal, dayTotals } from '@/lib/nutrition';
import { suggestProtein } from '@/lib/coach';
import { showToast } from '@/lib/toast';
import type { CatalogFood } from '@/lib/types';
import { useDayEntries, useLedger } from '@/store/ledger';
import { grid, motion, radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

/** Gaps at or under this many grams are not worth a suggestion. Matches suggestProtein. */
const MIN_GAP = 5;

/**
 * Protein left on the day, and up to three foods that close the gap. Renders nothing when
 * nothing is logged yet or the goal is (nearly) reached.
 */
export function ProteinCoach({ date }: { date: string }) {
  const { colors } = useTheme();
  const entries = useDayEntries(date);
  const goals = useLedger((s) => s.goals);
  const profile = useLedger((s) => s.profile);
  const logCatalogFood = useLedger((s) => s.logCatalogFood);
  const removeEntry = useLedger((s) => s.removeEntry);

  const totals = useMemo(() => dayTotals(entries), [entries]);
  const proteinLeft = goals.protein - totals.protein;
  const caloriesLeft = goals.calories - totals.calories;
  const diet = profile?.diet ?? 'veg';

  const suggestions = useMemo(
    () => (proteinLeft > MIN_GAP ? suggestProtein({ proteinLeft, caloriesLeft, diet }) : []),
    [proteinLeft, caloriesLeft, diet],
  );

  if (entries.length === 0 || proteinLeft <= MIN_GAP) return null;

  const add = (food: CatalogFood) => {
    const id = logCatalogFood(food, date);
    success();
    showToast({
      message: `Added ${food.name}`,
      actionLabel: 'Undo',
      onAction: () => removeEntry(id),
    });
  };

  return (
    <Animated.View entering={FadeIn.duration(motion.base)}>
      <Card style={styles.card}>
        <AppText variant="serifTitle2">
          <AppText variant="serifTitle2" color={colors.protein}>
            {`${formatGrams(Math.round(proteinLeft))} g`}
          </AppText>
          {' protein to go'}
        </AppText>
        <AppText variant="subhead" tone="secondary">
          Close the gap with one of these:
        </AppText>

        <View>
          {suggestions.map((food, index) => (
            <View key={food.id}>
              {index > 0 ? <Divider /> : null}
              <View style={styles.row}>
                {/* Leading slot: the protein this food adds, where meals show their picture. */}
                <View
                  style={[styles.disc, { backgroundColor: colors.raised }]}
                  accessible
                  accessibilityLabel={`${formatGrams(food.nutrients.protein)} grams of protein`}
                >
                  <AppText variant="headline" color={colors.protein} numeric>
                    {formatGrams(food.nutrients.protein)}
                  </AppText>
                  <AppText variant="caption" tone="secondary">
                    g
                  </AppText>
                </View>
                <View style={styles.text}>
                  <AppText variant="headline">{food.name}</AppText>
                  <AppText variant="footnote" tone="secondary" numeric>
                    {`${food.portion} · ${formatKcal(food.nutrients.calories)} kcal`}
                  </AppText>
                </View>
                <View style={styles.trailing}>
                  <Button
                    variant="secondary"
                    size="medium"
                    block
                    title="Add"
                    accessibilityLabel={`Add ${food.name}`}
                    onPress={() => add(food)}
                  />
                </View>
              </View>
            </View>
          ))}
        </View>
      </Card>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: space.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: grid.gap,
    paddingVertical: space.md,
  },
  disc: {
    width: grid.leading,
    height: grid.leading,
    borderRadius: radius.pill,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    gap: space.xxs,
  },
  trailing: {
    width: grid.trailing,
  },
});
