import { useEffect, useState } from 'react';
import {
  ActionSheetIOS,
  Alert,
  Dimensions,
  Keyboard,
  Platform,
  StyleSheet,
  TextInput,
  View,
  type KeyboardEvent,
  type LayoutChangeEvent,
} from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton } from '@/components/ui';
import { tap } from '@/lib/haptics';
import { captureFromCamera, PermissionDeniedError, pickFromLibrary, type PickedImage } from '@/lib/image';
import type { MealInput } from '@/lib/types';
import { useDraft } from '@/store/draft';
import { motion, radius, space, type } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

type ComposerProps = {
  /** Reports the bar's height so the list can leave room for it. */
  onHeightChange?: (height: number) => void;
};

const MAX_INPUT_HEIGHT = 110; // four lines of body text plus padding
const SEND_SIZE = 32;
/** Web: the visible area shrinking by more than this means an on-screen keyboard, not the address bar. */
const WEB_KEYBOARD_MIN = 120;

/** How far the keyboard covers the screen bottom, from a keyboard frame event. */
function overlapOf(event: KeyboardEvent): number {
  return Math.max(0, Dimensions.get('window').height - event.endCoordinates.screenY);
}

/**
 * Docked at the bottom, above the keyboard and the home indicator. The bar
 * moves with the keyboard on iOS, where the keyboard frame events are reliable.
 * On Android the window resizes for the keyboard (adjustResize, edge to edge),
 * so the bar is already above it and only the bottom padding changes.
 */
export function Composer({ onHeightChange }: ComposerProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const lift = useSharedValue(0);

  const useGlass = Platform.OS === 'ios' && isLiquidGlassAvailable();
  const trimmed = text.trim();
  const hasText = trimmed.length > 0;

  useEffect(() => {
    // Web: the page itself is sized to the area above the keyboard (public/index.html),
    // so the bar needs no lift. Only the home-indicator padding goes while the keyboard is up.
    if (Platform.OS === 'web') {
      const viewport = typeof window === 'undefined' ? undefined : window.visualViewport;
      if (!viewport) return;
      const onResize = () => setKeyboardOpen(window.innerHeight - viewport.height > WEB_KEYBOARD_MIN);
      viewport.addEventListener('resize', onResize);
      return () => viewport.removeEventListener('resize', onResize);
    }
    // Edge-to-edge on both platforms: the window does not resize, so the bar is
    // lifted by the keyboard height on each platform.
    const subscriptions =
      Platform.OS === 'ios'
        ? [
            Keyboard.addListener('keyboardWillChangeFrame', (event: KeyboardEvent) => {
              const overlap = overlapOf(event);
              setKeyboardOpen(overlap > 0);
              lift.set(withTiming(overlap, { duration: event.duration || motion.base }));
            }),
          ]
        : [
            Keyboard.addListener('keyboardDidShow', (event: KeyboardEvent) => {
              setKeyboardOpen(true);
              lift.set(withTiming(event.endCoordinates.height, { duration: motion.base }));
            }),
            Keyboard.addListener('keyboardDidHide', () => {
              setKeyboardOpen(false);
              lift.set(withTiming(0, { duration: motion.base }));
            }),
          ];
    return () => {
      subscriptions.forEach((subscription) => subscription.remove());
    };
  }, [lift]);

  const liftStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -lift.get() }] }));

  const submit = (input: MealInput) => {
    void useDraft.getState().start(input);
    setText('');
    router.push('/review');
  };

  const sendText = () => {
    if (!hasText) return;
    Keyboard.dismiss();
    submit({ text: trimmed });
  };

  const runPhoto = async (source: () => Promise<PickedImage | null>) => {
    let image: PickedImage | null;
    try {
      image = await source();
    } catch (error) {
      if (error instanceof PermissionDeniedError) {
        Alert.alert(error.message);
      } else {
        Alert.alert("Couldn't open that photo.");
      }
      return;
    }
    if (!image) return;
    Keyboard.dismiss();
    submit({
      imageBase64: image.base64,
      thumbnail: image.thumbnail,
      text: trimmed || undefined,
    });
  };

  const addPhoto = () => {
    tap();
    if (Platform.OS === 'web') {
      void runPhoto(pickFromLibrary);
      return;
    }
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: ['Take photo', 'Choose from library', 'Cancel'], cancelButtonIndex: 2 },
        (index) => {
          if (index === 0) void runPhoto(captureFromCamera);
          if (index === 1) void runPhoto(pickFromLibrary);
        },
      );
      return;
    }
    Alert.alert('Add a photo', undefined, [
      { text: 'Take photo', onPress: () => void runPhoto(captureFromCamera) },
      { text: 'Choose from library', onPress: () => void runPhoto(pickFromLibrary) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const bottomPadding = keyboardOpen ? space.sm : insets.bottom + space.xs;

  const row = (
    <View style={styles.row}>
      <IconButton
        icon={{ ios: 'camera', android: 'photo_camera' }}
        accessibilityLabel="Add a photo"
        onPress={addPhoto}
        size={44}
        iconSize={20}
      />
      <View style={[styles.field, { backgroundColor: colors.raised }]}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="What did you eat?"
          placeholderTextColor={colors.inkSecondary}
          selectionColor={colors.accent}
          multiline
          // Web renders multiline as a textarea that starts two rows tall; one row
          // is the right start, and the field still grows as the text wraps.
          {...(Platform.OS === 'web' ? { numberOfLines: 1, blurOnSubmit: true } : null)}
          submitBehavior="submit"
          returnKeyType="send"
          onSubmitEditing={sendText}
          accessibilityLabel="What did you eat?"
          style={[styles.input, { color: colors.ink }, Platform.OS === 'web' ? styles.inputWeb : null]}
        />
        {hasText ? (
          <Animated.View entering={FadeIn.duration(motion.fast)} exiting={FadeOut.duration(motion.fast)} style={styles.sendSlot}>
            <IconButton
              icon={{ ios: 'arrow.up', android: 'arrow_upward' }}
              variant="filled"
              size={SEND_SIZE}
              iconSize={17}
              accessibilityLabel="Analyze meal"
              onPress={sendText}
            />
          </Animated.View>
        ) : null}
      </View>
    </View>
  );

  return (
    <Animated.View
      onLayout={(event: LayoutChangeEvent) => onHeightChange?.(event.nativeEvent.layout.height)}
      style={[styles.wrap, liftStyle]}
    >
      {useGlass ? (
        <GlassView glassEffectStyle="regular" style={[styles.bar, { paddingBottom: bottomPadding }]}>
          {row}
        </GlassView>
      ) : (
        <View
          style={[
            styles.bar,
            {
              paddingBottom: bottomPadding,
              backgroundColor: colors.background,
              borderTopWidth: StyleSheet.hairlineWidth,
              borderTopColor: colors.separator,
            },
          ]}
        >
          {row}
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  bar: {
    paddingTop: space.sm,
    paddingHorizontal: space.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: space.sm,
  },
  field: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    minHeight: 44,
    paddingLeft: space.lg,
    paddingRight: 6,
    borderRadius: radius.card,
    borderCurve: 'continuous',
  },
  input: {
    flex: 1,
    ...type.body,
    paddingTop: 11,
    paddingBottom: 11,
    maxHeight: MAX_INPUT_HEIGHT,
    paddingHorizontal: 0,
  },
  // Chrome's focus ring is outline-style auto, which ignores width 0, so the color goes transparent too.
  inputWeb: {
    outlineWidth: 0,
    outlineColor: 'transparent',
  },
  // Bottom-aligned 6pt inset centers the 32pt disc in the 44pt field on one line.
  sendSlot: {
    marginBottom: 6,
  },
});
