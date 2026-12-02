import { useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { Image } from 'expo-image';
import { AppText, Button, Card, Collapsible, Disclosure, Divider, NutrientGrid } from '@/components/ui';
import { FlagMeal } from '@/components/entry/FlagMeal';
import { confirmDelete } from '@/components/today/confirmDelete';
import { formatTime, fromDayKey, todayKey } from '@/lib/dates';
import { success, warning } from '@/lib/haptics';
import { entryTotals, formatGrams, formatKcal, itemNutrients, moreNutrientCells } from '@/lib/nutrition';
import { showToast } from '@/lib/toast';
import type { FoodItem } from '@/lib/types';
import { useEntry, useLedger } from '@/store/ledger';
import { radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const THUMB = 72;
const isIOS = Platform.OS === 'ios';

function formatDay(key: string): string {
  const d = fromDayKey(key);
  return `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

function portionLine(item: FoodItem): string {
  const grams = item.grams ? ` · ~${Math.round(item.grams)} g` : '';
  const servings = item.servings !== 1 ? ` · ${item.servings}×` : '';
  return `${item.portion}${grams}${servings}`;
}

export default function EntryDetail() {
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const entry = useEntry(id);
  const removeEntry = useLedger((s) => s.removeEntry);
  const logAgain = useLedger((s) => s.logAgain);
  const headerHeight = useHeaderHeight();
  const leaving = useRef(false);
  const [expanded, setExpanded] = useState(false);

  // The entry vanished without us leaving (removed elsewhere): step back.
  useEffect(() => {
    if (!entry && !leaving.current) router.back();
  }, [entry]);

  if (!entry) return null;

  const totals = entryTotals(entry);
  // The header is transparent and only has a back button, so content starts under it. iOS
  // insets the scroll view itself; elsewhere the measured header height is added here.
  const headerInset = Platform.OS === 'ios' ? 0 : headerHeight;

  // Copies the meal onto today (no AI call). Undo removes the copy again.
  const onLogAgain = () => {
    const id = logAgain(entry.id, todayKey());
    if (!id) return;
    success();
    showToast({
      message: 'Added to today',
      actionLabel: 'Undo',
      onAction: () => removeEntry(id),
    });
    router.back();
  };

  const onDelete = () => {
    confirmDelete({
      onConfirm: () => {
        warning();
        leaving.current = true;
        removeEntry(entry.id);
        router.back();
      },
    });
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.content, { paddingTop: space.lg + headerInset }]}
      >
        <View style={styles.header}>
          {entry.thumbnail ? (
            <Image source={{ uri: entry.thumbnail }} style={styles.thumb} contentFit="cover" />
          ) : null}
          <View style={styles.headerText}>
            <AppText variant="serifTitle2">{entry.title}</AppText>
            <AppText variant="subhead" tone="secondary">
              {`Logged ${formatTime(entry.createdAt)} · ${formatDay(entry.date)}`}
            </AppText>
          </View>
        </View>

        <Card padded={false}>
          {entry.items.map((item, index) => {
            const n = itemNutrients(item);
            return (
              <View key={item.id}>
                {index > 0 ? <Divider inset={space.lg} /> : null}
                <View style={styles.item}>
                  <View style={styles.itemHead}>
                    <View style={styles.itemText}>
                      <AppText variant="serifHeadline">{item.name}</AppText>
                      <AppText variant="subhead" tone="secondary" numeric>
                        {portionLine(item)}
                      </AppText>
                    </View>
                    <View style={styles.kcal}>
                      <AppText variant="headline" numeric>
                        {formatKcal(n.calories)}
                      </AppText>
                      <AppText variant="caption" tone="secondary">
                        kcal
                      </AppText>
                    </View>
                  </View>
                  <View style={styles.macros}>
                    <MacroDot color={colors.protein} text={`${formatGrams(n.protein)} g protein`} />
                    <MacroDot color={colors.fiber} text={`${formatGrams(n.fiber)} g fiber`} />
                  </View>
                </View>
              </View>
            );
          })}
        </Card>

        <View style={styles.totals}>
          <AppText
            variant={isIOS ? 'footnote' : 'title3'}
            tone={isIOS ? 'secondary' : 'ink'}
            style={styles.sectionLabel}
          >
            {isIOS ? 'TOTALS' : 'Totals'}
          </AppText>
          <Card>
            <View>
              <View
                accessible
                accessibilityLabel={`Calories ${formatKcal(totals.calories)} kcal, protein ${formatGrams(totals.protein)} grams, fiber ${formatGrams(totals.fiber)} grams`}
                style={styles.keyRow}
              >
                <KeyCell label="Calories" value={formatKcal(totals.calories)} unit=" kcal" />
                <KeyCell label="Protein" value={formatGrams(totals.protein)} unit=" g" />
                <KeyCell label="Fiber" value={formatGrams(totals.fiber)} unit=" g" />
              </View>
              <Disclosure
                expanded={expanded}
                onToggle={() => setExpanded((open) => !open)}
                style={styles.disclosure}
              />
              <Collapsible expanded={expanded}>
                <View style={styles.grid}>
                  <NutrientGrid cells={moreNutrientCells(totals)} animated={false} />
                </View>
              </Collapsible>
            </View>
          </Card>
        </View>

        <Button title="Log again today" block onPress={onLogAgain} />

        <FlagMeal entry={entry} />

        <Button title="Delete meal" variant="destructive" size="medium" block onPress={onDelete} />
      </ScrollView>
    </View>
  );
}

type KeyCellProps = { label: string; value: string; unit: string };

function KeyCell({ label, value, unit }: KeyCellProps) {
  return (
    <View style={styles.keyCell}>
      <AppText variant="title3" weight="semibold" numeric>
        {value}
        <AppText variant="subhead" tone="secondary" numeric>
          {unit}
        </AppText>
      </AppText>
      <AppText variant="footnote" tone="secondary">
        {label}
      </AppText>
    </View>
  );
}

type MacroDotProps = { color: string; text: string };

function MacroDot({ color, text }: MacroDotProps) {
  return (
    <View style={styles.macro}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <AppText variant="footnote" tone="secondary" numeric>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    paddingHorizontal: space.xl,
    paddingBottom: space.huge,
    gap: space.xxl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
  },
  thumb: {
    width: THUMB,
    height: THUMB,
    borderRadius: radius.control,
    borderCurve: 'continuous',
  },
  headerText: {
    flex: 1,
    gap: space.xs,
  },
  item: {
    paddingVertical: space.md + space.xs,
    paddingHorizontal: space.lg,
    gap: space.sm,
  },
  itemHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.md,
  },
  itemText: {
    flex: 1,
    gap: space.xs,
  },
  kcal: {
    alignItems: 'flex-end',
  },
  macros: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: space.lg,
    rowGap: space.xs,
  },
  macro: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  totals: {
    gap: space.sm,
  },
  sectionLabel: {
    paddingLeft: space.lg,
  },
  keyRow: {
    flexDirection: 'row',
    gap: space.md,
  },
  keyCell: {
    flex: 1,
    gap: space.xxs,
  },
  disclosure: {
    marginTop: space.md,
  },
  grid: {
    paddingTop: space.xs,
  },
});
