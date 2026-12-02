import { StyleSheet, View, type ViewProps } from 'react-native';
import { radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { lift } from './lift';

export type CardProps = ViewProps & {
  /** Inner padding of space.xl. Turn off for edge-to-edge content. */
  padded?: boolean;
};

export function Card({ padded = true, style, children, ...rest }: CardProps) {
  const { colors, isDark } = useTheme();

  return (
    <View
      {...rest}
      style={[
        styles.card,
        { backgroundColor: colors.surface },
        lift(colors, isDark),
        padded ? styles.padded : null,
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
    padding: space.xl,
  },
});
