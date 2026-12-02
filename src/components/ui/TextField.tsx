import { forwardRef } from 'react';
import { Platform, StyleSheet, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';
import * as tokens from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { AppText } from './AppText';

export type TextFieldProps = TextInputProps & {
  label?: string;
  /** Unit shown at the right edge, e.g. "kcal". */
  suffix?: string;
};

export const TextField = forwardRef<TextInputInstance, TextFieldProps>(function TextField(
  { label, suffix, style, ...rest },
  ref,
) {
  const { colors } = useTheme();

  return (
    <View style={styles.wrap}>
      {label ? (
        <AppText variant="footnote" tone="secondary">
          {label}
        </AppText>
      ) : null}
      <View style={[styles.field, { backgroundColor: colors.raised }]}>
        <TextInput
          ref={ref}
          placeholderTextColor={colors.inkSecondary}
          selectionColor={colors.accent}
          cursorColor={colors.accent}
          {...rest}
          style={[styles.input, { color: colors.ink }, Platform.OS === 'web' ? styles.webNoOutline : null, style]}
        />
        {suffix ? (
          <AppText variant="body" tone="secondary" style={styles.suffix}>
            {suffix}
          </AppText>
        ) : null}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: {
    gap: tokens.space.xs,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    paddingHorizontal: tokens.space.lg,
    paddingVertical: tokens.space.md,
    borderRadius: tokens.radius.control,
    borderCurve: 'continuous',
  },
  input: {
    flex: 1,
    paddingVertical: 0,
    ...tokens.type.body,
  },
  suffix: {
    marginLeft: tokens.space.sm,
  },
  // The field draws its own focus state; hide the browser's focus ring on web.
  webNoOutline: {
    outlineWidth: 0,
    outlineColor: 'transparent',
  },
});
