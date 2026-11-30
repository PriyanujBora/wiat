import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { motion, radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { AppText } from './AppText';

export type MacroBarProps = {
  label: string;
  value: number;
  goal: number;
  /** One of the key-nutrient colors: protein or fiber. */
  color: string;
  unit?: string;
};

export function MacroBar({ label, value, goal, color, unit = 'g' }: MacroBarProps) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();

  const ratio = goal > 0 ? Math.min(Math.max(value / goal, 0), 1) : 0;
  const fill = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      fill.set(ratio);
      return;
    }
    fill.set(withTiming(ratio, { duration: motion.slow }));
  }, [ratio, reduceMotion, fill]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${fill.get() * 100}%`,
  }));

  const shown = Math.round(value);
  const target = Math.round(goal);
  const unitWord = unit === 'g' ? 'grams' : unit;

  return (
    <View accessible accessibilityLabel={`${label} ${shown} of ${target} ${unitWord}`}>
      <View style={styles.header}>
        <AppText variant="subhead" numberOfLines={1} style={styles.label}>
          {label}
        </AppText>
        <AppText variant="subhead" numeric numberOfLines={1}>
          <AppText variant="subhead" numeric weight="semibold">
            {shown}
          </AppText>
          <AppText variant="subhead" numeric tone="secondary">
            {` / ${target} ${unit}`}
          </AppText>
        </AppText>
      </View>
      <View style={[styles.track, { backgroundColor: colors.track }]}>
        <Animated.View style={[styles.fill, { backgroundColor: color }, fillStyle]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: space.xs,
  },
  label: {
    flexShrink: 1,
  },
  track: {
    height: 6,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  fill: {
    height: 6,
    borderRadius: radius.pill,
  },
});
