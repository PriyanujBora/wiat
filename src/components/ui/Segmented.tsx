import { Pressable, StyleSheet, View } from 'react-native';
import { select } from '@/lib/haptics';
import { radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { AppText } from './AppText';
import { lift } from './lift';

export type SegmentedOption = { value: string; label: string };

export type SegmentedProps = {
  options: SegmentedOption[];
  value: string;
  onChange: (value: string) => void;
};

/** A raised pill track with one selected segment. Height 44 overall. */
export function Segmented({ options, value, onChange }: SegmentedProps) {
  const { colors, isDark } = useTheme();

  return (
    <View role="radiogroup" style={[styles.track, { backgroundColor: colors.raised }]}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            role="radio"
            aria-checked={selected}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={option.label}
            hitSlop={{ top: 4, bottom: 4 }}
            onPress={() => {
              if (selected) return;
              select();
              onChange(option.value);
            }}
            style={[styles.segment, selected ? [{ backgroundColor: colors.surface }, lift(colors, isDark)] : null]}
          >
            <AppText variant="subhead" weight="semibold" tone={selected ? 'ink' : 'secondary'}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    alignItems: 'stretch',
    minHeight: 44,
    padding: space.xs,
    borderRadius: radius.pill,
    borderCurve: 'continuous',
  },
  segment: {
    flex: 1,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    borderCurve: 'continuous',
  },
});
