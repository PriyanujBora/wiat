import { StyleSheet } from 'react-native';
import { hitTarget } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { Icon, type IconName } from './Icon';
import { Touchable } from './Touchable';

export type IconButtonProps = {
  icon: IconName;
  onPress: () => void;
  /** Required: the icon alone has no text for screen readers. */
  accessibilityLabel: string;
  /** plain: no fill. tinted: raised circle. filled: primary circle. */
  variant?: 'plain' | 'tinted' | 'filled';
  /** Visual diameter. */
  size?: number;
  iconSize?: number;
  color?: string;
  disabled?: boolean;
};

export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  variant = 'plain',
  size = 36,
  iconSize = 20,
  color,
  disabled = false,
}: IconButtonProps) {
  const { colors } = useTheme();
  const background =
    variant === 'tinted' ? colors.raised : variant === 'filled' ? colors.primary : 'transparent';
  const iconColor = color ?? (variant === 'filled' ? colors.onPrimary : colors.ink);
  // The visible circle can be smaller than the touch target; grow the hit area to hitTarget.
  const slop = Math.max(0, (hitTarget - size) / 2);

  return (
    <Touchable
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      hitSlop={slop}
      style={[
        styles.base,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: background },
      ]}
    >
      <Icon ios={icon.ios} android={icon.android} size={iconSize} color={iconColor} />
    </Touchable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    borderCurve: 'continuous',
  },
});
