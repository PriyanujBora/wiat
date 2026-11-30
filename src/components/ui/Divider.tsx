import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/theme/useTheme';

export type DividerProps = {
  /** Left inset in points, usually the row text start. */
  inset?: number;
};

export function Divider({ inset = 0 }: DividerProps) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.line,
        { backgroundColor: colors.separator, marginLeft: inset },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  line: {
    height: StyleSheet.hairlineWidth,
  },
});
