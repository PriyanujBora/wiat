import { useEffect } from 'react';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { motion } from '@/theme/tokens';
import { Icon } from './Icon';

export type ChevronProps = {
  /** Down when collapsed, turned to point up when expanded. */
  expanded: boolean;
  color: string;
  size?: number;
};

/** A single disclosure chevron that rotates with the expanded state instead of swapping icons. */
export function Chevron({ expanded, color, size = 13 }: ChevronProps) {
  const rotation = useSharedValue(expanded ? 180 : 0);

  useEffect(() => {
    rotation.set(withTiming(expanded ? 180 : 0, { duration: motion.base, easing: Easing.out(Easing.cubic) }));
  }, [expanded, rotation]);

  const rotationStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.get()}deg` }],
  }));

  return (
    <Animated.View style={rotationStyle}>
      <Icon ios="chevron.down" android="expand_more" size={size} color={color} />
    </Animated.View>
  );
}
