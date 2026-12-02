import { useState } from 'react';
import { Platform, StyleSheet, TextInput, View, useWindowDimensions, type TextStyle } from 'react-native';
import { AppText, Chevron, ListRow, Touchable } from '@/components/ui';
import * as tokens from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

/** Web only: no browser focus outline on the raw TextInput. */
const NO_OUTLINE: TextStyle = Platform.OS === 'web' ? { outlineWidth: 0, outlineColor: 'transparent' } : {};
const GOAL_MIN = 1;
const GOAL_MAX = 10000;
const GOAL_FIELD_WIDTH = 88;

/** A ListRow-shaped toggle that reveals the secondary targets. Carries the expanded state for VoiceOver and TalkBack. */
export function MoreTargetsRow({ expanded, onToggle }: { expanded: boolean; onToggle: () => void }) {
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
      <Chevron expanded={expanded} color={colors.inkSecondary} />
    </Touchable>
  );
}

type GoalRowProps = {
  title: string;
  unit: string;
  value: number;
  onCommit: (value: number) => void;
};

/** A target with a compact number field. Invalid input reverts to the stored value. */
export function GoalRow({ title, unit, value, onCommit }: GoalRowProps) {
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
