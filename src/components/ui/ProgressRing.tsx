import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Animated, { useAnimatedProps, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { motion } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export type ProgressRingProps = {
  size: number;
  strokeWidth: number;
  /** 0 to any value; the arc clamps at a full turn. */
  progress: number;
  color: string;
  trackColor?: string;
  /** Drawn centered over the ring. */
  children?: ReactNode;
  accessibilityLabel?: string;
};

export function ProgressRing({
  size,
  strokeWidth,
  progress,
  color,
  trackColor,
  children,
  accessibilityLabel,
}: ProgressRingProps) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();

  const safeProgress = Number.isFinite(progress) ? progress : 0;
  const fraction = Math.min(Math.max(safeProgress, 0), 1);
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const targetOffset = circumference * (1 - fraction);

  // Starts empty so the first render draws the arc growing into place.
  const offset = useSharedValue(circumference);

  useEffect(() => {
    if (reduceMotion) {
      offset.set(targetOffset);
      return;
    }
    offset.set(withTiming(targetOffset, { duration: motion.slow }));
  }, [targetOffset, reduceMotion, offset]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: offset.get(),
  }));

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(fraction * 100) }}
      style={{ width: size, height: size }}
    >
      <Svg width={size} height={size} style={styles.svg}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={trackColor ?? colors.track}
          strokeWidth={strokeWidth}
          fill="none"
        />
        {fraction > 0 ? (
          <AnimatedCircle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={color}
            strokeWidth={strokeWidth}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={[circumference, circumference]}
            animatedProps={animatedProps}
          />
        ) : null}
      </Svg>
      {children ? <View style={[StyleSheet.absoluteFill, styles.center]}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // Rotate -90 so the arc starts at 12 o'clock.
  svg: {
    transform: [{ rotate: '-90deg' }],
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
