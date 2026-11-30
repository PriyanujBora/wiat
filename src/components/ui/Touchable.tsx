import {
  Platform,
  Pressable,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { select, tap } from '@/lib/haptics';
import { motion } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

export type TouchableProps = Omit<PressableProps, 'style'> & {
  /** Android always uses the ripple; `opacity` is ignored there. */
  feedback?: 'opacity' | 'scale' | 'none';
  /** Fired on press, before the user's onPress. */
  haptic?: 'tap' | 'select';
  style?: StyleProp<ViewStyle>;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const PRESSED_OPACITY = 0.55;
const PRESSED_SCALE = 0.97;
const DISABLED_OPACITY = 0.4;
const SCALE_SPRING = { damping: 22, stiffness: 320, mass: 0.6 };

export function Touchable({
  feedback = 'opacity',
  haptic,
  onPress,
  onPressIn,
  onPressOut,
  disabled,
  accessibilityRole = 'button',
  style,
  children,
  ...rest
}: TouchableProps) {
  const { colors } = useTheme();
  const isAndroid = Platform.OS === 'android';
  const opacity = useSharedValue(1);
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.get() * (disabled ? DISABLED_OPACITY : 1),
    transform: [{ scale: scale.get() }],
  }));

  const handlePressIn = (event: GestureResponderEvent) => {
    if (feedback === 'opacity' && !isAndroid) {
      opacity.set(withTiming(PRESSED_OPACITY, { duration: motion.fast }));
    }
    if (feedback === 'scale') {
      scale.set(withSpring(PRESSED_SCALE, SCALE_SPRING));
    }
    onPressIn?.(event);
  };

  const handlePressOut = (event: GestureResponderEvent) => {
    opacity.set(withTiming(1, { duration: motion.fast }));
    scale.set(withSpring(1, SCALE_SPRING));
    onPressOut?.(event);
  };

  const handlePress = (event: GestureResponderEvent) => {
    if (haptic === 'select') {
      select();
    } else if (haptic === 'tap') {
      tap();
    }
    onPress?.(event);
  };

  return (
    <AnimatedPressable
      {...rest}
      accessibilityRole={accessibilityRole}
      disabled={disabled}
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      android_ripple={feedback === 'none' ? undefined : { color: colors.separator, borderless: false, foreground: true }}
      style={[style, animatedStyle]}
    >
      {children}
    </AnimatedPressable>
  );
}
