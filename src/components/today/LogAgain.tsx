import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { AppText, Button, Card } from '@/components/ui';
import { success } from '@/lib/haptics';
import { formatKcal } from '@/lib/nutrition';
import { showToast } from '@/lib/toast';
import { useUsuals, type Usual } from '@/lib/usuals';
import { useDayEntries, useLedger } from '@/store/ledger';
import type { Entry } from '@/lib/types';
import { motion, space, type } from '@/theme/tokens';
import { SectionLabel } from './SectionLabel';

const CARD_WIDTH = 196;
const TITLE_LINES = 2;
const MAX_CARDS = 8;

/** Same normalization as the usual key in src/lib/usuals.ts, so the two always match. */
function normalizeText(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, ' ');
}

function mealKeyOf(entry: Entry): string {
  const names = entry.items.map((item) => normalizeText(item.name)).sort();
  return `${normalizeText(entry.title)}|${names.join(', ')}`;
}

/**
 * Meals the person logs again and again, one tap to copy onto the selected day. A meal already
 * logged on that day is left out, so a fresh log does not show up as a suggestion. Hidden when none are left.
 */
export function LogAgain({ date }: { date: string }) {
  const usuals = useUsuals(MAX_CARDS * 2);
  const dayEntries = useDayEntries(date);
  const loggedKeys = new Set(dayEntries.map(mealKeyOf));
  const shown = usuals.filter((usual) => !loggedKeys.has(usual.key)).slice(0, MAX_CARDS);
  if (shown.length === 0) return null;

  return (
    <View>
      <SectionLabel>Log again</SectionLabel>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        // Bleeds to the screen edges; the row's own padding keeps the first card in line.
        style={styles.scroll}
        contentContainerStyle={styles.row}
      >
        {shown.map((usual) => (
          <UsualCard key={usual.key} usual={usual} date={date} />
        ))}
      </ScrollView>
    </View>
  );
}

function UsualCard({ usual, date }: { usual: Usual; date: string }) {
  const logAgain = useLedger((s) => s.logAgain);
  const removeEntry = useLedger((s) => s.removeEntry);

  const log = () => {
    const id = logAgain(usual.sourceId, date);
    if (!id) return;
    success();
    showToast({
      message: `Added ${usual.title}`,
      actionLabel: 'Undo',
      onAction: () => removeEntry(id),
    });
  };

  return (
    <Animated.View entering={FadeIn.duration(motion.base)} style={styles.card}>
      <Card padded={false}>
        <View style={styles.body}>
          <AppText variant="serifHeadline" numberOfLines={TITLE_LINES} style={styles.title}>
            {usual.title}
          </AppText>
          <AppText variant="footnote" tone="secondary" numeric>
            {`${formatKcal(usual.calories)} kcal · ${Math.round(usual.protein)} g protein`}
          </AppText>
          <Button
            variant="secondary"
            size="medium"
            block
            icon={{ ios: 'plus', android: 'add' }}
            title="Log"
            accessibilityLabel={`Log ${usual.title} again`}
            onPress={log}
          />
        </View>
      </Card>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  scroll: {
    marginHorizontal: -space.xl,
  },
  row: {
    paddingHorizontal: space.xl,
    gap: space.md,
  },
  card: {
    width: CARD_WIDTH,
  },
  body: {
    padding: space.lg,
    gap: space.md,
  },
  title: {
    minHeight: type.serifHeadline.lineHeight * TITLE_LINES,
  },
});
