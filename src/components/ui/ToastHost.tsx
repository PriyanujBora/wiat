import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useToast } from '@/lib/toast';
import { motion, radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { AppText } from './AppText';

/** Distance of the toast above the bottom safe-area inset. */
const TOAST_BOTTOM = 104;

/**
 * Renders the current toast from `showToast`. Mount once, in the root layout, so it
 * overlays every screen. Slides up and fades in; hides after its duration or on tap.
 */
export function ToastHost() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast((state) => state.current);
  const dismiss = useToast((state) => state.dismiss);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => dismiss(toast.id), toast.durationMs);
    return () => clearTimeout(timer);
  }, [toast, dismiss]);

  // The layer stays mounted so the exit animation of the toast can play when it unmounts.
  return (
    <View
      pointerEvents="box-none"
      accessibilityLiveRegion="polite"
      style={[styles.layer, { bottom: insets.bottom + TOAST_BOTTOM }]}
    >
      {toast ? (
        <Animated.View
          key={toast.id}
          entering={FadeInUp.duration(motion.base)}
          exiting={FadeOutDown.duration(motion.fast)}
          style={styles.anchor}
        >
          {/* Plain View, not a Pressable: the message and the action are sibling buttons. */}
          <View style={[styles.pill, { backgroundColor: colors.primary }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={toast.message}
              onPress={() => dismiss(toast.id)}
              style={styles.message}
            >
              <AppText variant="body" tone="onPrimary">
                {toast.message}
              </AppText>
            </Pressable>
            {toast.actionLabel ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={toast.actionLabel}
                hitSlop={12}
                onPress={() => {
                  toast.onAction?.();
                  dismiss(toast.id);
                }}
              >
                <AppText variant="headline" weight="bold" tone="onPrimary">
                  {toast.actionLabel}
                </AppText>
              </Pressable>
            ) : null}
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    position: 'absolute',
    left: space.xl,
    right: space.xl,
    alignItems: 'center',
    zIndex: 100,
    elevation: 6,
  },
  anchor: {
    maxWidth: '100%',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
    paddingVertical: space.md,
    paddingHorizontal: space.xl,
    borderRadius: radius.pill,
    borderCurve: 'continuous',
  },
  message: {
    flexShrink: 1,
  },
});
