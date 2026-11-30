import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { hitTarget, radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';
import { Touchable } from './Touchable';

export type ButtonVariant = 'primary' | 'secondary' | 'plain' | 'destructive';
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

const HEIGHT: Record<ButtonSize, number> = { large: 52, medium: 44 };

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

  const look = (() => {
    switch (variant) {
      case 'primary':
        return { background: colors.primary, text: colors.onPrimary };
      case 'secondary':
        return { background: colors.raised, text: colors.ink };
      case 'plain':
        return { background: 'transparent', text: colors.accent };
      case 'destructive':
        return { background: 'transparent', text: colors.danger };
    }
  })();

  const height = HEIGHT[size];
  // Medium is 44pt; pad the touch area up to the platform minimum (48dp on Android).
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
          height,
          backgroundColor: look.background,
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
    borderRadius: radius.control,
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
