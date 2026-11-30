import { Platform, StyleSheet, View, type ViewProps } from 'react-native';
import { radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

export type CardProps = ViewProps & {
  /** Inner padding of space.lg. Turn off for edge-to-edge content. */
  padded?: boolean;
};

export function Card({ padded = true, style, children, ...rest }: CardProps) {
  const { colors, isDark } = useTheme();
  const isAndroid = Platform.OS === 'android';
  // Light mode: one soft shadow on iOS and web; hairline border on Android.
  // Dark mode: depth comes from the lighter surface, so neither.
  const shadow = !isDark && !isAndroid;
  const hairline = !isDark && isAndroid;

  return (
    <View
      {...rest}
      style={[
        styles.card,
        { backgroundColor: colors.surface },
        padded ? styles.padded : null,
        shadow
          ? {
              shadowColor: colors.ink,
              shadowOpacity: 0.04,
              shadowRadius: 12,
              shadowOffset: { width: 0, height: 2 },
            }
          : null,
        hairline ? { borderWidth: StyleSheet.hairlineWidth, borderColor: colors.separator } : null,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.card,
    borderCurve: 'continuous',
    elevation: 0,
  },
  padded: {
    padding: space.lg,
  },
});
