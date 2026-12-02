import { useEffect, useRef } from 'react';
import { Modal, Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { clearSheet, useSheet, type SheetAction } from '@/lib/sheet';
import { motion, radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { AppText } from './AppText';
import { Button } from './Button';

const MAX_WIDTH = 560;
const GRABBER_WIDTH = 36;

/**
 * Renders the sheet from `showSheet`: a themed bottom sheet over a dimmed screen, in place
 * of the system alert on Android and web. Mount once, in the root layout. The scrim and the
 * Back button pick the cancel action. An action runs once the sheet has slid away.
 */
export function SheetHost() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const current = useSheet((state) => state.current);
  const progress = useSharedValue(0);
  const sheetHeight = useSharedValue(480);
  const closing = useRef(false);
  const chosen = useRef<SheetAction | undefined>(undefined);

  useEffect(() => {
    if (!current) return;
    closing.current = false;
    chosen.current = undefined;
    progress.set(0);
    progress.set(withTiming(1, { duration: motion.base, easing: Easing.out(Easing.cubic) }));
  }, [current, progress]);

  const finish = (id: number) => {
    const action = chosen.current;
    chosen.current = undefined;
    clearSheet(id);
    action?.onPress?.();
  };

  const close = (action: SheetAction | undefined) => {
    if (!current || closing.current) return;
    closing.current = true;
    chosen.current = action;
    const id = current.id;
    progress.set(
      withTiming(0, { duration: motion.fast, easing: Easing.in(Easing.cubic) }, () => {
        scheduleOnRN(finish, id);
      }),
    );
  };

  const scrimStyle = useAnimatedStyle(() => ({ opacity: progress.get() }));
  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - progress.get()) * (sheetHeight.get() + space.xl) }],
  }));

  const actions = current?.actions ?? [];
  const cancel = actions.find((action) => action.style === 'cancel');
  const main = actions.filter((action) => action.style !== 'cancel');

  return (
    <Modal
      visible={current !== null}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => close(cancel)}
    >
      <View style={styles.fill}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }, scrimStyle]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={cancel?.label ?? 'Close'}
            onPress={() => close(cancel)}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
        {current ? (
          <Animated.View
            accessibilityViewIsModal
            onLayout={(event: LayoutChangeEvent) => sheetHeight.set(event.nativeEvent.layout.height)}
            style={[
              styles.sheet,
              { backgroundColor: colors.surface, paddingBottom: insets.bottom + space.lg },
              sheetStyle,
            ]}
          >
            <View style={[styles.grabber, { backgroundColor: colors.border }]} />
            <View style={styles.text}>
              <AppText variant="serifTitle2" accessibilityRole="header">
                {current.title}
              </AppText>
              {current.message ? (
                <AppText variant="subhead" tone="secondary">
                  {current.message}
                </AppText>
              ) : null}
            </View>
            <View style={styles.actions}>
              {main.map((action) => (
                <Button
                  key={action.label}
                  block
                  variant={action.style === 'destructive' ? 'danger' : 'secondary'}
                  icon={action.icon}
                  title={action.label}
                  onPress={() => close(action)}
                />
              ))}
              {cancel ? (
                <Button block variant="plain" size="medium" title={cancel.label} onPress={() => close(cancel)} />
              ) : null}
            </View>
          </Animated.View>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    width: '100%',
    maxWidth: MAX_WIDTH,
    alignSelf: 'center',
    paddingTop: space.md,
    paddingHorizontal: space.xl,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    borderCurve: 'continuous',
    gap: space.xl,
  },
  grabber: {
    alignSelf: 'center',
    width: GRABBER_WIDTH,
    height: 5,
    borderRadius: radius.pill,
  },
  text: {
    gap: space.sm,
  },
  actions: {
    gap: space.sm,
  },
});
