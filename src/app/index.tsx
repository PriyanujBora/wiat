import { useEffect, useRef, useState } from 'react';
import { AppState, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Stack, router } from 'expo-router';
import { AppText, Card, IconButton } from '@/components/ui';
import { dayTitle, todayKey } from '@/lib/dates';
import { useDayEntries, useLedger } from '@/store/ledger';
import { EmptyDay } from '@/components/today/EmptyDay';
import { Composer } from '@/components/today/Composer';
import { DaySummary } from '@/components/today/DaySummary';
import { EntryRow } from '@/components/today/EntryRow';
import { InstallBanner } from '@/components/today/InstallBanner';
import { WaitlistCard } from '@/components/today/WaitlistCard';
import { WeekStrip } from '@/components/today/WeekStrip';
import { space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

const isIOS = Platform.OS === 'ios';

export default function Today() {
  const { colors } = useTheme();
  const selectedDate = useLedger((s) => s.selectedDate);
  const entries = useDayEntries(selectedDate);
  const [composerHeight, setComposerHeight] = useState(0);
  const lastToday = useRef(todayKey());

  // If the app comes back on a new day, move the selection with it, but only
  // when the user was looking at the previous "today".
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      const now = todayKey();
      if (now === lastToday.current) return;
      const store = useLedger.getState();
      if (store.selectedDate === lastToday.current) store.selectDate(now);
      lastToday.current = now;
    });
    return () => subscription.remove();
  }, []);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          title: dayTitle(selectedDate),
          headerRight: () => (
            <IconButton
              icon={{ ios: 'gearshape', android: 'settings' }}
              accessibilityLabel="Settings"
              onPress={() => router.push('/settings')}
              size={36}
              iconSize={20}
            />
          ),
        }}
      />
      <ScrollView
        style={styles.scroll}
        contentInsetAdjustmentBehavior="automatic"
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom: composerHeight + space.lg }]}
      >
        <WeekStrip />
        <DaySummary />
        {entries.length > 0 ? (
          <View style={styles.ledger}>
            <AppText
              variant={isIOS ? 'footnote' : 'title3'}
              tone={isIOS ? 'secondary' : 'ink'}
              style={styles.sectionLabel}
            >
              {isIOS ? 'MEALS' : 'Meals'}
            </AppText>
            <Card padded={false} style={Platform.OS === 'android' ? styles.mealsAndroid : null}>
              {entries.map((entry, index) => (
                <EntryRow key={entry.id} entry={entry} first={index === 0} />
              ))}
            </Card>
          </View>
        ) : (
          <EmptyDay />
        )}
        <InstallBanner />
        <WaitlistCard />
      </ScrollView>
      <Composer onHeightChange={setComposerHeight} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingTop: space.lg,
    paddingHorizontal: space.xl,
    gap: space.xxl,
  },
  ledger: {
    gap: space.sm,
  },
  sectionLabel: {
    paddingLeft: space.lg,
  },
  // Android only: clips the ripple of the first and last rows to the card's corners.
  // Android cards have no shadow (hairline border), so nothing else is lost.
  mealsAndroid: {
    overflow: 'hidden',
  },
});
