import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { buttonHeight, hitTarget, radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';
import { Touchable } from './Touchable';

/** destructive: red text, no fill. danger: filled red, for the confirming action of a delete. */
export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'plain' | 'destructive' | 'danger';
export type ButtonSize = 'large' | 'medium';

export type ButtonProps = {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Full width. */
  block?: boolean;
  icon?: IconName;
  /** Shows a spinner in the text color and keeps the button width. */
  loading?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
};

/** Fully rounded pills. Large is the full-width action at the foot of a screen. */
export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'large',
  block = false,
  icon,
  loading = false,
  disabled = false,
  accessibilityLabel,
}: ButtonProps) {
  const { colors } = useTheme();

  const look: { background: string; text: string; border?: string } = (() => {
    switch (variant) {
      case 'primary':
        return { background: colors.primary, text: colors.onPrimary };
      case 'secondary':
        return { background: colors.raised, text: colors.ink };
      case 'outline':
        return { background: 'transparent', text: colors.ink, border: colors.border };
      case 'plain':
        return { background: 'transparent', text: colors.ink };
      case 'destructive':
        return { background: 'transparent', text: colors.danger };
      case 'danger':
        return { background: colors.danger, text: colors.onAccent };
    }
  })();

  const height = buttonHeight[size];
  // Pad the touch area up to the platform minimum (44pt iOS, 48dp Android).
  const slop = Math.max(0, (hitTarget - height) / 2);

  return (
    <Touchable
      disabled={disabled}
      onPress={() => {
        if (!loading) onPress();
      }}
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled, busy: loading }}
      hitSlop={{ top: slop, bottom: slop }}
      style={[
        styles.base,
        {
          minHeight: height,
          backgroundColor: look.background,
          borderColor: look.border,
          borderWidth: look.border ? 1 : 0,
          alignSelf: block ? 'stretch' : 'flex-start',
        },
      ]}
    >
      <View style={[styles.content, loading ? styles.hidden : null]}>
        {icon ? <Icon ios={icon.ios} android={icon.android} size={17} color={look.text} /> : null}
        <AppText variant="headline" color={look.text}>
          {title}
        </AppText>
      </View>
      {loading ? (
        <View pointerEvents="none" style={styles.overlay}>
          <ActivityIndicator color={look.text} />
        </View>
      ) : null}
    </Touchable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.xl,
    borderRadius: radius.pill,
    borderCurve: 'continuous',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  hidden: {
    opacity: 0,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
