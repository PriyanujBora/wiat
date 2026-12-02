import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { motion } from '@/theme/tokens';

export type CollapsibleProps = {
  expanded: boolean;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * Reveals its children by animating the height and opacity on the UI thread, so the content
 * below moves every frame instead of jumping. The children stay mounted; the inner view is
 * absolute so its measured height is the natural content height, not the clipped one.
 */
export function Collapsible({ expanded, children, style }: CollapsibleProps) {
  const progress = useSharedValue(expanded ? 1 : 0);
  const contentHeight = useSharedValue(0);

  useEffect(() => {
    progress.set(withTiming(expanded ? 1 : 0, { duration: motion.base, easing: Easing.out(Easing.cubic) }));
  }, [expanded, progress]);

  const animatedStyle = useAnimatedStyle(() => ({
    height: contentHeight.get() * progress.get(),
    opacity: progress.get(),
  }));

  return (
    <Animated.View
      pointerEvents={expanded ? 'auto' : 'none'}
      accessibilityElementsHidden={!expanded}
      importantForAccessibility={expanded ? 'auto' : 'no-hide-descendants'}
      aria-hidden={!expanded}
      style={[styles.outer, animatedStyle, style]}
    >
      <View
        onLayout={(event) => contentHeight.set(event.nativeEvent.layout.height)}
        style={styles.inner}
      >
        {children}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  outer: {
    overflow: 'hidden',
  },
  inner: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
});
