import { StyleSheet } from 'react-native';
import { radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';
import { Touchable } from './Touchable';

export type ChipProps = {
  label: string;
  selected?: boolean;
  onPress: () => void;
  icon?: IconName;
  accessibilityLabel?: string;
};

/** A selectable pill. Selection is ink, not color. */
export function Chip({ label, selected = false, onPress, icon, accessibilityLabel }: ChipProps) {
  const { colors } = useTheme();
  const textColor = selected ? colors.onPrimary : colors.ink;

  return (
    <Touchable
      role="radio"
      aria-checked={selected}
      accessibilityRole="radio"
      accessibilityLabel={accessibilityLabel ?? label}
      haptic="select"
      hitSlop={{ top: 2, bottom: 2 }}
      onPress={onPress}
      style={[styles.chip, { backgroundColor: selected ? colors.primary : colors.raised }]}
    >
      {icon ? <Icon ios={icon.ios} android={icon.android} size={16} color={textColor} /> : null}
      <AppText variant="subhead" weight="semibold" color={textColor}>
        {label}
      </AppText>
    </Touchable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    minHeight: 40,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    borderCurve: 'continuous',
  },
});
