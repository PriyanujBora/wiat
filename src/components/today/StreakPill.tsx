import { StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { AppText, Icon, Touchable } from '@/components/ui';
import { useStreak } from '@/lib/streak';
import { radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

const HEIGHT = 32;

/** The day streak in the Today header. Hidden at zero; opens the week. */
export function StreakPill() {
  const { colors } = useTheme();
  const { current } = useStreak();
  if (current === 0) return null;

  return (
    <Touchable
      accessibilityLabel={`${current}-day streak. Opens your week.`}
      hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
      onPress={() => router.push('/week')}
      style={[styles.pill, { backgroundColor: colors.raised }]}
    >
      <Icon ios="flame.fill" android="local_fire_department" size={16} color={colors.accent} />
      <AppText variant="headline" numeric>
        {String(current)}
      </AppText>
    </Touchable>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    height: HEIGHT,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    borderCurve: 'continuous',
  },
});
