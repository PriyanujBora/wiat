import { useEffect, useRef, useState } from 'react';
import { AppState, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton, ScreenHeader } from '@/components/ui';
import { dayTitle, todayKey } from '@/lib/dates';
import { useDayEntries, useLedger } from '@/store/ledger';
import { Composer, type ComposerPrefill } from '@/components/today/Composer';
import { DaySummary } from '@/components/today/DaySummary';
import { EmptyDay } from '@/components/today/EmptyDay';
import { EntryRow } from '@/components/today/EntryRow';
import { greeting } from '@/components/today/greeting';
import { InstallBanner } from '@/components/today/InstallBanner';
import { LogAgain } from '@/components/today/LogAgain';
import { ProteinCoach } from '@/components/today/ProteinCoach';
import { SectionLabel } from '@/components/today/SectionLabel';
import { ShareDay } from '@/components/today/ShareDay';
import { StreakPill } from '@/components/today/StreakPill';
import { WaitlistCard } from '@/components/today/WaitlistCard';
import { WeekStrip } from '@/components/today/WeekStrip';
import { space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

export default function Today() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const selectedDate = useLedger((s) => s.selectedDate);
  const name = useLedger((s) => s.profile?.name ?? '');
  const entries = useDayEntries(selectedDate);
  const [composerHeight, setComposerHeight] = useState(0);
  const [prefill, setPrefill] = useState<ComposerPrefill | undefined>(undefined);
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

  const fillComposer = (text: string) => {
    setPrefill((previous) => ({ text, nonce: (previous?.nonce ?? 0) + 1 }));
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView
        style={styles.scroll}
        // The screen has no native header, so the safe area is padded by hand.
        contentInsetAdjustmentBehavior="never"
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          // Web reports no top inset, so keep at least 16 above the greeting there.
          { paddingTop: Math.max(insets.top, space.md) + space.sm, paddingBottom: composerHeight + space.lg },
        ]}
      >
        <ScreenHeader
          eyebrow={greeting(new Date().getHours(), name)}
          title={dayTitle(selectedDate)}
          right={
            <View style={styles.actions}>
              <StreakPill />
              <IconButton
                icon={{ ios: 'gearshape', android: 'settings' }}
                accessibilityLabel="Settings"
                onPress={() => router.push('/settings')}
                size={36}
                iconSize={20}
              />
            </View>
          }
        />
        <WeekStrip />
        <DaySummary />
        {selectedDate === todayKey() ? <ProteinCoach date={selectedDate} /> : null}
        <LogAgain date={selectedDate} />
        {entries.length > 0 ? (
          <View>
            <SectionLabel>Meals</SectionLabel>
            <View style={styles.meals}>
              {entries.map((entry) => (
                <EntryRow key={entry.id} entry={entry} />
              ))}
            </View>
          </View>
        ) : (
          <EmptyDay onPick={fillComposer} />
        )}
        {entries.length > 0 ? <ShareDay date={selectedDate} /> : null}
        <InstallBanner />
        <WaitlistCard />
      </ScrollView>
      <Composer onHeightChange={setComposerHeight} prefill={prefill} />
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
    paddingHorizontal: space.xl,
    gap: space.xxl,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  meals: {
    gap: space.md,
  },
});
