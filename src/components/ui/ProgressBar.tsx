import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { motion, radius } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

export type ProgressBarProps = {
  /** 0..1. Values outside the range are clamped. */
  progress: number;
};

/** A thin 4pt bar. The fill animates to the new value. */
export function ProgressBar({ progress }: ProgressBarProps) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();

  const fraction = Number.isFinite(progress) ? Math.min(Math.max(progress, 0), 1) : 0;
  const fill = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      fill.set(fraction);
      return;
    }
    fill.set(withTiming(fraction, { duration: motion.base }));
  }, [fraction, reduceMotion, fill]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${fill.get() * 100}%`,
  }));

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(fraction * 100) }}
      style={[styles.track, { backgroundColor: colors.track }]}
    >
      <Animated.View style={[styles.fill, { backgroundColor: colors.primary }, fillStyle]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 4,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  fill: {
    height: 4,
    borderRadius: radius.pill,
  },
});
