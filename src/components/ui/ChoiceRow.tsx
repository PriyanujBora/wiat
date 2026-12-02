import { StyleSheet, View } from 'react-native';
import { radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { AppText } from './AppText';
import { Icon } from './Icon';
import { Touchable } from './Touchable';

export type ChoiceRowProps = {
  title: string;
  detail?: string;
  selected: boolean;
  onPress: () => void;
};

/** A full-width option for onboarding: one choice per row, with a check disc when chosen. */
export function ChoiceRow({ title, detail, selected, onPress }: ChoiceRowProps) {
  const { colors } = useTheme();

  return (
    <Touchable
      role="radio"
      aria-checked={selected}
      accessibilityRole="radio"
      accessibilityLabel={detail ? `${title}, ${detail}` : title}
      haptic="select"
      onPress={onPress}
      style={[
        styles.row,
        {
          backgroundColor: colors.surface,
          borderColor: selected ? colors.primary : colors.border,
          // Outer size stays fixed: a 2pt border takes 1pt from the padding.
          borderWidth: selected ? 2 : 1,
          padding: selected ? space.lg - 1 : space.lg,
        },
      ]}
    >
      <View style={styles.text}>
        <AppText variant="headline">{title}</AppText>
        {detail ? (
          <AppText variant="subhead" tone="secondary">
            {detail}
          </AppText>
        ) : null}
      </View>
      <View
        style={[
          styles.disc,
          selected ? { backgroundColor: colors.primary } : { borderWidth: 1, borderColor: colors.border },
        ]}
      >
        {selected ? <Icon ios="checkmark" android="check" size={14} color={colors.onPrimary} /> : null}
      </View>
    </Touchable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 64,
    padding: space.lg,
    borderRadius: radius.control,
    borderCurve: 'continuous',
  },
  text: {
    flex: 1,
    gap: space.xxs,
  },
  disc: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
