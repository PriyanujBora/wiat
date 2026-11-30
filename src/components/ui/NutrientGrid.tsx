import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { motion, space } from '@/theme/tokens';
import { AppText } from './AppText';

export type NutrientCell = { label: string; value: string };

export type NutrientGridProps = {
  cells: NutrientCell[];
  style?: StyleProp<ViewStyle>;
  /** Fade the grid in. Default true. */
  animated?: boolean;
};

/**
 * Two-column grid of the hidden nutrients (carbs, fat, sugar, sodium).
 * Plain text only: no colors, no bars. The whole grid is one accessible group.
 */
export function NutrientGrid({ cells, style, animated = true }: NutrientGridProps) {
  const groupLabel = cells.map((cell) => `${cell.label} ${cell.value}`).join(', ');

  const group = (
    <View accessible accessibilityLabel={groupLabel} style={styles.grid}>
      {cells.map((cell) => (
        <View key={cell.label} style={styles.cell}>
          <AppText variant="footnote" tone="secondary">
            {cell.label}
          </AppText>
          <AppText variant="subhead" weight="semibold" numeric>
            {cell.value}
          </AppText>
        </View>
      ))}
    </View>
  );

  if (animated) {
    return (
      <Animated.View entering={FadeIn.duration(motion.fast)} style={style}>
        {group}
      </Animated.View>
    );
  }

  return <View style={style}>{group}</View>;
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: space.md,
  },
  cell: {
    width: '50%',
    gap: space.xxs,
  },
});
