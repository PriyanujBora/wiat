import { StyleSheet, View } from 'react-native';
import { AppText, Chip } from '@/components/ui';
import { fromDayKey, todayKey } from '@/lib/dates';
import { useLedger } from '@/store/ledger';
import { space } from '@/theme/tokens';

const EXAMPLES = ['2 roti + dal', 'Poha', 'Chicken biryani'];

type EmptyDayProps = {
  /** Fills the composer with the example, ready to send. Today only. */
  onPick: (text: string) => void;
};

/**
 * Shown when the selected day has no meals. Today gets a warm prompt and three ways to start.
 * A past day gets a plain note: the composer always logs to today, so the examples are left out.
 */
export function EmptyDay({ onPick }: EmptyDayProps) {
  const selectedDate = useLedger((s) => s.selectedDate);
  const isToday = selectedDate === todayKey();

  if (!isToday) {
    const weekday = fromDayKey(selectedDate).toLocaleDateString('en-US', { weekday: 'long' });
    return (
      <View style={styles.wrap}>
        <AppText variant="serifTitle2">Nothing logged</AppText>
        <AppText variant="body" tone="secondary">
          {`Add what you ate on ${weekday}, or pick another day.`}
        </AppText>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <AppText variant="serifTitle2">What did you eat today?</AppText>
      <AppText variant="body" tone="secondary">
        Type it the way you’d say it: 2 rotis, dal and aloo gobhi. Or snap your plate.
      </AppText>
      <View style={styles.chips}>
        {EXAMPLES.map((example) => (
          <Chip key={example} label={example} onPress={() => onPick(example)} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: space.md,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
    marginTop: space.xs,
  },
});
