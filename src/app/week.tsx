import { useMemo } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { AppText, Card, ScreenHeader } from '@/components/ui';
import { AveragesCard, type WeekAverages } from '@/components/week/AveragesCard';
import { ProteinChart, type ProteinBar } from '@/components/week/ProteinChart';
import { StreakCard, type StreakDay } from '@/components/week/StreakCard';
import { addDays, fromDayKey, todayKey, weekdayInitial } from '@/lib/dates';
import { dayTotals } from '@/lib/nutrition';
import { useStreak } from '@/lib/streak';
import { useLedger } from '@/store/ledger';
import { space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

const WINDOW_DAYS = 7;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** "24–30 Nov" within one month, "28 Nov – 4 Dec" across two. */
function rangeLabel(first: string, last: string): string {
  const a = fromDayKey(first);
  const b = fromDayKey(last);
  if (a.getMonth() === b.getMonth()) {
    return `${a.getDate()}–${b.getDate()} ${MONTHS[b.getMonth()]}`;
  }
  return `${a.getDate()} ${MONTHS[a.getMonth()]} – ${b.getDate()} ${MONTHS[b.getMonth()]}`;
}

export default function WeekScreen() {
  const { colors } = useTheme();
  const headerHeight = useHeaderHeight();
  const entries = useLedger((s) => s.entries);
  const goals = useLedger((s) => s.goals);
  const streak = useStreak();

  // The seven days ending today, oldest first.
  const today = todayKey();
  const week = useMemo(() => {
    return Array.from({ length: WINDOW_DAYS }, (_, i) => addDays(today, i - (WINDOW_DAYS - 1))).map((key) => {
      const dayEntries = entries.filter((entry) => entry.date === key);
      return {
        key,
        logged: dayEntries.length > 0,
        isToday: key === today,
        initial: weekdayInitial(key),
        label: WEEKDAY_SHORT[fromDayKey(key).getDay()],
        totals: dayTotals(dayEntries),
      };
    });
  }, [entries, today]);

  const streakDays: StreakDay[] = week.map(({ key, logged, isToday, initial }) => ({ key, logged, isToday, initial }));
  const bars: ProteinBar[] = week.map(({ key, isToday, initial, label, totals }) => ({
    key,
    isToday,
    initial,
    label,
    grams: totals.protein,
  }));

  const loggedDays = week.filter((day) => day.logged);
  const averages: WeekAverages | null =
    loggedDays.length === 0
      ? null
      : {
          days: loggedDays.length,
          calories: loggedDays.reduce((sum, day) => sum + day.totals.calories, 0) / loggedDays.length,
          fiber: loggedDays.reduce((sum, day) => sum + day.totals.fiber, 0) / loggedDays.length,
        };
  const proteinHits = week.filter((day) => day.logged && day.totals.protein >= goals.protein).length;

  // iOS: the automatic inset clears the transparent header. Elsewhere, start below the real header.
  const headerTop = Platform.OS === 'ios' ? space.md : headerHeight + space.md;
  const first = week[0].key;
  const last = week[week.length - 1].key;

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: headerTop }]}
      contentInsetAdjustmentBehavior="automatic"
    >
      <View style={styles.header}>
        <ScreenHeader eyebrow={rangeLabel(first, last)} title="Your week" />
      </View>

      <StreakCard current={streak.current} best={streak.best} days={streakDays} />

      <Card style={styles.proteinCard}>
        <AppText variant="headline">Protein</AppText>
        <ProteinChart bars={bars} goal={goals.protein} />
        <AppText variant="body">{`Hit your goal on ${proteinHits} of ${WINDOW_DAYS} days`}</AppText>
      </Card>

      <AveragesCard
        averages={averages}
        calorieGoal={goals.calories}
        fiberGoal={goals.fiber}
        windowDays={WINDOW_DAYS}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    paddingHorizontal: space.xl,
    paddingBottom: space.huge,
    gap: space.lg,
  },
  header: {
    marginBottom: space.sm,
  },
  proteinCard: {
    gap: space.md,
  },
});
