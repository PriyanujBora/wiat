import { useState } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { Collapsible, Divider, ListRow, ListSection, ScreenHeader } from '@/components/ui';
import { BackupSection } from '@/components/settings/BackupSection';
import { confirmDestructive } from '@/components/settings/confirmDestructive';
import { GoalRow, MoreTargetsRow } from '@/components/settings/TargetRows';
import { PlanRow } from '@/components/settings/PlanRow';
import { warning } from '@/lib/haptics';
import type { Goals } from '@/lib/types';
import { useLedger } from '@/store/ledger';
import * as tokens from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

type GoalKey = keyof Goals;

/** The key three, always shown. */
const KEY_GOAL_ROWS: { key: GoalKey; title: string; unit: string }[] = [
  { key: 'calories', title: 'Calories', unit: 'kcal' },
  { key: 'protein', title: 'Protein', unit: 'g' },
  { key: 'fiber', title: 'Fiber', unit: 'g' },
];

/** Behind "More targets". */
const MORE_GOAL_ROWS: { key: GoalKey; title: string; unit: string }[] = [
  { key: 'carbs', title: 'Carbs', unit: 'g' },
  { key: 'fat', title: 'Fat', unit: 'g' },
];

export default function SettingsScreen() {
  const { colors } = useTheme();
  const headerHeight = useHeaderHeight();
  const profile = useLedger((s) => s.profile);
  const goals = useLedger((s) => s.goals);
  const setGoals = useLedger((s) => s.setGoals);
  const clearAll = useLedger((s) => s.clearAll);

  const [moreTargetsOpen, setMoreTargetsOpen] = useState(false);

  const eraseAll = () => {
    confirmDestructive(
      'Erase all meals?',
      'Every logged meal on this device will be deleted. Your targets stay.',
      'Erase',
      () => {
        clearAll();
        warning();
      },
    );
  };

  // iOS: the automatic inset clears the transparent header. Elsewhere, start below the real header.
  const headerTop = Platform.OS === 'ios' ? tokens.space.md : headerHeight + tokens.space.md;

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: headerTop }]}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <ScreenHeader title="Settings" />
      </View>

      <ListSection title="Your plan">
        <PlanRow profile={profile} />
      </ListSection>

      <ListSection title="Daily targets" footer="Used for the rings and bars on Today.">
        {KEY_GOAL_ROWS.map((row) => (
          <GoalRow
            key={row.key}
            title={row.title}
            unit={row.unit}
            value={goals[row.key]}
            onCommit={(value) => setGoals({ [row.key]: value })}
          />
        ))}
        {/* One child for the toggle and its reveal, so the list draws no stray divider when collapsed. */}
        <View>
          <MoreTargetsRow expanded={moreTargetsOpen} onToggle={() => setMoreTargetsOpen((open) => !open)} />
          <Collapsible expanded={moreTargetsOpen}>
            {MORE_GOAL_ROWS.map((row) => (
              <View key={row.key}>
                <Divider inset={tokens.space.lg} />
                <GoalRow
                  title={row.title}
                  unit={row.unit}
                  value={goals[row.key]}
                  onCommit={(value) => setGoals({ [row.key]: value })}
                />
              </View>
            ))}
          </Collapsible>
        </View>
      </ListSection>

      <BackupSection />

      <ListSection title="Data">
        <ListRow title="Erase all meals" destructive onPress={eraseAll} />
      </ListSection>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    paddingBottom: tokens.space.huge,
  },
  header: {
    marginHorizontal: tokens.space.xl,
    marginBottom: tokens.space.xxl,
  },
});
