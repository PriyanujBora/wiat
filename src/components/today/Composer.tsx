import { useEffect, useRef, useState } from 'react';
import {
  ActionSheetIOS,
  Dimensions,
  Keyboard,
  Platform,
  StyleSheet,
  TextInput,
  View,
  type KeyboardEvent,
  type LayoutChangeEvent,
  type TextInputInstance,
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
import { showSheet } from '@/lib/sheet';
import { showToast } from '@/lib/toast';
import type { MealInput } from '@/lib/types';
import { useDraft } from '@/store/draft';
import { motion, radius, space, type } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

/** Fills the field with `text` and focuses it. A new `nonce` fills it again, even with the same text. */
export type ComposerPrefill = { text: string; nonce: number };

type ComposerProps = {
  /** Reports the bar's height so the list can leave room for it. */
  onHeightChange?: (height: number) => void;
  prefill?: ComposerPrefill;
};

const MAX_INPUT_HEIGHT = 110; // four lines of body text plus padding
const SEND_SIZE = 32;
const FIELD_HEIGHT = 48;
const CAMERA_SIZE = 48;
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
export function Composer({ onHeightChange, prefill }: ComposerProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const lift = useSharedValue(0);
  const inputRef = useRef<TextInputInstance>(null);
  // The last prefill applied. A new nonce fills the field during render, so the text is
  // right on the first paint and the effect below only moves focus.
  const [appliedNonce, setAppliedNonce] = useState<number | undefined>(undefined);
  if (prefill && prefill.nonce !== appliedNonce) {
    setAppliedNonce(prefill.nonce);
    setText(prefill.text);
  }
  const prefillNonce = prefill?.nonce;

  const useGlass = Platform.OS === 'ios' && isLiquidGlassAvailable();
  const trimmed = text.trim();
  const hasText = trimmed.length > 0;

  useEffect(() => {
    if (prefillNonce !== undefined) inputRef.current?.focus();
  }, [prefillNonce]);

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
      showToast({
        message: error instanceof PermissionDeniedError ? error.message : "Couldn't open that photo.",
      });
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
    showSheet({
      title: 'Add a photo',
      message: 'A clear, top-down shot of the whole plate works best.',
      actions: [
        {
          label: 'Take photo',
          icon: { ios: 'camera', android: 'photo_camera' },
          onPress: () => void runPhoto(captureFromCamera),
        },
        {
          label: 'Choose from library',
          icon: { ios: 'photo.on.rectangle', android: 'photo_library' },
          onPress: () => void runPhoto(pickFromLibrary),
        },
        { label: 'Cancel', style: 'cancel' },
      ],
    });
  };

  const bottomPadding = keyboardOpen ? space.sm : insets.bottom + space.xs;

  const row = (
    <View style={styles.row}>
      <View style={[styles.field, { backgroundColor: colors.raised }]}>
        <TextInput
          ref={inputRef}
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
      <IconButton
        icon={{ ios: 'camera', android: 'photo_camera' }}
        accessibilityLabel="Add a photo"
        onPress={addPhoto}
        variant="tinted"
        size={CAMERA_SIZE}
        iconSize={20}
      />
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
    minHeight: FIELD_HEIGHT,
    paddingLeft: space.lg,
    paddingRight: space.sm,
    borderRadius: radius.pill,
    borderCurve: 'continuous',
  },
  input: {
    flex: 1,
    ...type.body,
    paddingTop: 13,
    paddingBottom: 13,
    maxHeight: MAX_INPUT_HEIGHT,
    paddingHorizontal: 0,
  },
  // Chrome's focus ring is outline-style auto, which ignores width 0, so the color goes transparent too.
  inputWeb: {
    outlineWidth: 0,
    outlineColor: 'transparent',
  },
  // Bottom-aligned 8pt inset centers the 32pt disc in the 48pt field on one line.
  sendSlot: {
    marginBottom: space.sm,
  },
});
