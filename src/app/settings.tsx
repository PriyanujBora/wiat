import { useState } from 'react';
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  useWindowDimensions,
  type TextStyle,
} from 'react-native';
import { AppText, Icon, ListRow, ListSection, Touchable } from '@/components/ui';
import { warning } from '@/lib/haptics';
import type { Goals } from '@/lib/types';
import { useLedger } from '@/store/ledger';
import * as tokens from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

/** Web only: no browser focus outline on the raw TextInput. */
const NO_OUTLINE: TextStyle = Platform.OS === 'web' ? { outlineWidth: 0, outlineColor: 'transparent' } : {};
const GOAL_MIN = 1;
const GOAL_MAX = 10000;

/** Destructive confirm: window.confirm on web (Alert buttons do not work there), Alert elsewhere. */
function confirmDestructive(title: string, message: string, actionLabel: string, onConfirm: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: actionLabel, style: 'destructive', onPress: onConfirm },
  ]);
}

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

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
    >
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
        <MoreTargetsRow expanded={moreTargetsOpen} onToggle={() => setMoreTargetsOpen((open) => !open)} />
        {moreTargetsOpen
          ? MORE_GOAL_ROWS.map((row) => (
              <GoalRow
                key={row.key}
                title={row.title}
                unit={row.unit}
                value={goals[row.key]}
                onCommit={(value) => setGoals({ [row.key]: value })}
              />
            ))
          : null}
      </ListSection>

      <ListSection title="Data">
        <ListRow title="Erase all meals" destructive onPress={eraseAll} />
      </ListSection>
    </ScrollView>
  );
}

/** A ListRow-shaped toggle that reveals the secondary targets. Carries the expanded state for VoiceOver and TalkBack. */
function MoreTargetsRow({ expanded, onToggle }: { expanded: boolean; onToggle: () => void }) {
  const { colors } = useTheme();
  return (
    <Touchable
      onPress={onToggle}
      haptic="select"
      accessibilityRole="button"
      accessibilityState={{ expanded }}
      style={styles.moreRow}
    >
      <AppText variant="body" style={styles.moreTitle}>
        More targets
      </AppText>
      <Icon
        ios={expanded ? 'chevron.up' : 'chevron.down'}
        android={expanded ? 'expand_less' : 'expand_more'}
        size={13}
        color={colors.inkSecondary}
      />
    </Touchable>
  );
}

type GoalRowProps = {
  title: string;
  unit: string;
  value: number;
  onCommit: (value: number) => void;
};

const GOAL_FIELD_WIDTH = 88;

/** A target with a compact number field. Invalid input reverts to the stored value. */
function GoalRow({ title, unit, value, onCommit }: GoalRowProps) {
  const { colors } = useTheme();
  // The field fits five digits at the current text size, so large text never clips it.
  const { fontScale } = useWindowDimensions();
  const fieldWidth = Math.ceil(GOAL_FIELD_WIDTH * Math.max(1, fontScale));
  const [text, setText] = useState(String(value));
  const [lastValue, setLastValue] = useState(value);

  // Follow the stored value when it changes elsewhere (adjusting during render, not in an effect).
  if (lastValue !== value) {
    setLastValue(value);
    setText(String(value));
  }

  const commit = () => {
    const trimmed = text.trim();
    const parsed = /^\d{1,5}$/.test(trimmed) ? Number(trimmed) : NaN;
    if (parsed >= GOAL_MIN && parsed <= GOAL_MAX) {
      onCommit(parsed);
      setText(String(parsed));
    } else {
      setText(String(value));
    }
  };

  return (
    <ListRow
      title={title}
      right={
        <View style={styles.goalTrailing}>
          <TextInput
            value={text}
            onChangeText={setText}
            onBlur={commit}
            onSubmitEditing={commit}
            keyboardType="number-pad"
            returnKeyType="done"
            maxLength={5}
            selectTextOnFocus
            accessibilityLabel={`${title} target`}
            style={[
              tokens.type.body,
              styles.goalInput,
              { width: fieldWidth, backgroundColor: colors.raised, color: colors.ink },
              NO_OUTLINE,
            ]}
          />
          <AppText variant="body" tone="secondary" style={styles.goalUnit}>
            {unit}
          </AppText>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    paddingTop: tokens.space.lg,
    paddingBottom: tokens.space.huge,
  },
  moreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.space.md,
    minHeight: tokens.hitTarget,
    paddingVertical: tokens.space.md,
    paddingHorizontal: tokens.space.lg,
  },
  moreTitle: {
    flex: 1,
  },
  goalTrailing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.space.sm,
  },
  goalUnit: {
    minWidth: 36,
    textAlign: 'left',
  },
  goalInput: {
    minHeight: 36,
    paddingHorizontal: tokens.space.sm,
    paddingVertical: tokens.space.xs,
    borderRadius: tokens.radius.chip,
    borderCurve: 'continuous',
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
});
