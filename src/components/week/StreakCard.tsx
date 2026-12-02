import { StyleSheet, View } from 'react-native';
import { AppText, Card, Icon } from '@/components/ui';
import { space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

export type StreakDay = { key: string; initial: string; logged: boolean; isToday: boolean };

export type StreakCardProps = {
  current: number;
  best: number;
  /** Oldest first, ending today. */
  days: StreakDay[];
};

const DOT_SIZE = 28;

function dayWord(n: number): string {
  return n === 1 ? 'day' : 'days';
}

export function StreakCard({ current, best, days }: StreakCardProps) {
  const { colors } = useTheme();
  const loggedCount = days.filter((day) => day.logged).length;

  const title = current > 0 ? `${current}-day streak` : 'No streak yet';
  const subtitle =
    best > 0 ? `Best: ${best} ${dayWord(best)}` : current === 0 ? 'Log a meal today to start one.' : null;

  return (
    <Card>
      <View style={styles.heading}>
        {current > 0 ? (
          <Icon ios="flame.fill" android="local_fire_department" size={24} color={colors.accent} />
        ) : null}
        <AppText variant="serifTitle2" accessibilityRole="header" style={styles.title}>
          {title}
        </AppText>
      </View>
      {subtitle ? (
        <AppText variant="subhead" tone="secondary">
          {subtitle}
        </AppText>
      ) : null}

      <View style={styles.days} accessible accessibilityLabel={`Logged on ${loggedCount} of the last ${days.length} days`}>
        {days.map((day) => (
          <View key={day.key} style={styles.day}>
            <View
              style={[
                styles.dot,
                day.logged ? { backgroundColor: colors.ink } : { borderWidth: 1, borderColor: colors.border },
              ]}
            />
            <AppText
              variant="footnote"
              tone={day.isToday ? 'ink' : 'secondary'}
              weight={day.isToday ? 'semibold' : undefined}
            >
              {day.initial}
            </AppText>
          </View>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  title: {
    flexShrink: 1,
  },
  days: {
    flexDirection: 'row',
    marginTop: space.lg,
  },
  day: {
    flex: 1,
    alignItems: 'center',
    gap: space.xs,
  },
  dot: {
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
  },
});
