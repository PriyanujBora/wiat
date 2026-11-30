import { useEffect, useState } from 'react';
import {
  Alert,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  useWindowDimensions,
  type TextStyle,
} from 'react-native';
import { AppText, Button, Icon, ListRow, ListSection, TextField, Touchable } from '@/components/ui';
import { select, tap, warning } from '@/lib/haptics';
import { getApiKey, removeApiKey, setApiKey } from '@/lib/secrets';
import { MODELS, type Goals } from '@/lib/types';
import { useLedger } from '@/store/ledger';
import * as tokens from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

const KEY_PAGE = 'https://platform.deepseek.com/api_keys';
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

function notice(title: string) {
  if (Platform.OS === 'web') {
    window.alert(title);
    return;
  }
  Alert.alert(title);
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
  const model = useLedger((s) => s.model);
  const setGoals = useLedger((s) => s.setGoals);
  const setModel = useLedger((s) => s.setModel);
  const clearAll = useLedger((s) => s.clearAll);

  /** undefined until the stored key has been read. */
  const [storedKey, setStoredKey] = useState<string | null | undefined>(undefined);
  const [keyDraft, setKeyDraft] = useState('');
  const [moreTargetsOpen, setMoreTargetsOpen] = useState(false);

  useEffect(() => {
    let active = true;
    void getApiKey().then((key) => {
      if (active) setStoredKey(key);
    });
    return () => {
      active = false;
    };
  }, []);

  const saveKey = async () => {
    const trimmed = keyDraft.trim();
    if (!trimmed) return;
    try {
      await setApiKey(trimmed);
      setStoredKey(trimmed);
      setKeyDraft('');
      tap();
    } catch {
      notice("Couldn't save the key.");
    }
  };

  const removeKey = () => {
    confirmDestructive(
      'Remove API key?',
      'Meals can’t be analyzed until you add a key again.',
      'Remove',
      () => {
        void removeApiKey().then(() => setStoredKey(null));
      },
    );
  };

  const eraseAll = () => {
    confirmDestructive(
      'Erase all meals?',
      'Every logged meal on this device will be deleted. Your targets and key stay.',
      'Erase',
      () => {
        clearAll();
        warning();
      },
    );
  };

  const openKeyPage = () => {
    void Linking.openURL(KEY_PAGE);
  };

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
    >
      <ListSection
        title="DeepSeek API key"
        footer="Your key is stored on this device only and sent only to DeepSeek."
      >
        {storedKey === undefined
          ? null
          : storedKey
            ? [
                <ListRow key="key" title="API key" value={`•••• ${storedKey.slice(-4)}`} />,
                <ListRow key="remove" title="Remove key" destructive onPress={removeKey} />,
              ]
            : [
                <View key="enter" style={styles.keyBlock}>
                  <TextField
                    value={keyDraft}
                    onChangeText={setKeyDraft}
                    placeholder="sk-…"
                    secureTextEntry
                    autoCapitalize="none"
                    autoCorrect={false}
                    textContentType="password"
                    returnKeyType="done"
                    accessibilityLabel="DeepSeek API key"
                    onSubmitEditing={() => void saveKey()}
                  />
                  <Button
                    size="medium"
                    block
                    title="Save key"
                    disabled={keyDraft.trim() === ''}
                    onPress={() => void saveKey()}
                  />
                </View>,
                <ListRow
                  key="get"
                  title="Get a key"
                  value="platform.deepseek.com"
                  accessory="chevron"
                  onPress={openKeyPage}
                />,
              ]}
      </ListSection>

      <ListSection title="Model" footer="Photos always use DeepSeek Flash, the model that reads images.">
        {MODELS.map((m) => (
          <ListRow
            key={m.id}
            title={m.label}
            detail={m.detail}
            accessory={m.id === model ? 'check' : 'none'}
            onPress={() => {
              setModel(m.id);
              select();
            }}
          />
        ))}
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
  keyBlock: {
    gap: tokens.space.md,
    padding: tokens.space.lg,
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
