import { Platform, StyleSheet, TextInput, View } from 'react-native';
import * as tokens from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { AppText } from './AppText';

export type NumberFieldProps = {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  /** Shown beside the number, e.g. "kg". */
  unit: string;
  accessibilityLabel: string;
  maxLength?: number;
  placeholder?: string;
};

/** A numeric entry: the label above, the number in the serif beside its unit. */
export function NumberField({
  label,
  value,
  onChangeText,
  unit,
  accessibilityLabel,
  maxLength,
  placeholder,
}: NumberFieldProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.wrap}>
      <AppText variant="footnote" tone="secondary">
        {label}
      </AppText>
      <View style={[styles.field, { backgroundColor: colors.raised }]}>
        <TextInput
          accessibilityLabel={accessibilityLabel}
          value={value}
          onChangeText={onChangeText}
          keyboardType="number-pad"
          inputMode="numeric"
          maxLength={maxLength}
          placeholder={placeholder}
          placeholderTextColor={colors.inkTertiary}
          selectionColor={colors.accent}
          cursorColor={colors.accent}
          style={[styles.input, { color: colors.ink }, Platform.OS === 'web' ? styles.webNoOutline : null]}
        />
        <AppText variant="body" tone="secondary" style={styles.unit}>
          {unit}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: tokens.space.xs,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.space.sm,
    minHeight: 64,
    paddingHorizontal: tokens.space.lg,
    paddingVertical: tokens.space.md,
    borderRadius: tokens.radius.control,
    borderCurve: 'continuous',
  },
  input: {
    flex: 1,
    // On web a TextInput keeps its intrinsic width unless it may shrink below it.
    minWidth: 0,
    flexBasis: 0,
    paddingVertical: 0,
    fontVariant: ['tabular-nums'],
    ...tokens.type.serifTitle2,
  },
  unit: {
    flexShrink: 0,
  },
  webNoOutline: {
    outlineWidth: 0,
    outlineColor: 'transparent',
  },
});
