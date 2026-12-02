import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View, useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import { AppText, Touchable } from '@/components/ui';
import { addDays, dayOfMonth, dayTitle, isFuture, todayKey, weekdayInitial, weekOf } from '@/lib/dates';
import { useLoggedDays, useLedger } from '@/store/ledger';
import { space, type } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

/** How many weeks before the current one the strip can page back to. */
const WEEKS_BACK = 26;
const DISC = 40;
const DOT = space.xs;
/** Today, when it is not the selected day: a hairline ring instead of a fill. */
const TODAY_RING = 1.5;
/**
 * Seven columns share the width, so the strip's text grows with the system text size up
 * to 1.5×; past that the circles would not fit a phone. The rest of the screen scales fully.
 */
const MAX_SCALE = 1.5;

type StripMetrics = { disc: number; cellHeight: number };

/** Circle and row height for the current text size: caption + gap + disc + gap + dot. */
function useStripMetrics(): StripMetrics {
  const { fontScale } = useWindowDimensions();
  const scale = Math.min(Math.max(fontScale, 1), MAX_SCALE);
  const disc = Math.max(DISC, Math.ceil(type.headline.lineHeight * scale) + space.md + space.xs);
  const cellHeight = Math.ceil(type.caption.lineHeight * scale) + space.xs + disc + space.xs + DOT;
  return { disc, cellHeight };
}

type DayCellProps = {
  day: string;
  today: string;
  selected: boolean;
  hasEntries: boolean;
  onSelect: (day: string) => void;
  metrics: StripMetrics;
};

function DayCell({ day, today, selected, hasEntries, onSelect, metrics }: DayCellProps) {
  const { colors } = useTheme();
  const future = isFuture(day);
  const isToday = day === today;

  // Selection is ink, not color: the accent is reserved for the calorie arc.
  const numberColor = selected ? colors.onPrimary : future ? colors.inkTertiary : colors.ink;

  const body = (
    <>
      <AppText variant="caption" tone={future ? 'tertiary' : 'secondary'} maxFontSizeMultiplier={MAX_SCALE}>
        {weekdayInitial(day)}
      </AppText>
      <View
        style={[
          styles.disc,
          { width: metrics.disc, height: metrics.disc, borderRadius: metrics.disc / 2 },
          selected ? { backgroundColor: colors.primary } : null,
          isToday && !selected ? { borderWidth: TODAY_RING, borderColor: colors.ink } : null,
        ]}
      >
        <AppText variant="headline" numeric color={numberColor} maxFontSizeMultiplier={MAX_SCALE}>
          {dayOfMonth(day)}
        </AppText>
      </View>
      <View style={[styles.dot, { backgroundColor: hasEntries ? colors.ink : 'transparent' }]} />
    </>
  );

  // dayTitle already reads "Today" and "Yesterday", so no separate "today" word is added.
  const label = `${dayTitle(day)}${hasEntries ? ', has meals' : ''}`;

  if (future) {
    return (
      <View accessible accessibilityLabel={label} accessibilityState={{ disabled: true }} style={[styles.cell, { height: metrics.cellHeight }]}>
        {body}
      </View>
    );
  }

  return (
    <Touchable
      haptic="select"
      onPress={() => onSelect(day)}
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      style={[styles.cell, { height: metrics.cellHeight }]}
    >
      {body}
    </Touchable>
  );
}

type WeekPageProps = {
  monday: string;
  width: number;
  today: string;
  selectedDate: string;
  logged: Set<string>;
  onSelect: (day: string) => void;
  metrics: StripMetrics;
};

function WeekPage({ monday, width, today, selectedDate, logged, onSelect, metrics }: WeekPageProps) {
  return (
    <View style={[styles.page, { width, height: metrics.cellHeight }]}>
      {weekOf(monday).map((day) => (
        <DayCell
          key={day}
          day={day}
          today={today}
          selected={day === selectedDate}
          hasEntries={logged.has(day)}
          onSelect={onSelect}
          metrics={metrics}
        />
      ))}
    </View>
  );
}

/** Seven days Mon to Sun per page. Swiping pages weeks; future days are not pressable. */
export function WeekStrip() {
  const selectedDate = useLedger((s) => s.selectedDate);
  const selectDate = useLedger((s) => s.selectDate);
  const logged = useLoggedDays();
  const [width, setWidth] = useState(0);
  const metrics = useStripMetrics();

  const today = todayKey();
  const currentMonday = weekOf(today)[0];
  const selectedMonday = weekOf(selectedDate)[0];

  // Mondays from the oldest reachable week up to the current week, oldest first.
  // Keys are zero-padded, so string comparison orders them by date.
  const weeks = useMemo(() => {
    const furthest = addDays(currentMonday, -7 * WEEKS_BACK);
    const earliest = selectedMonday < furthest ? selectedMonday : furthest;
    const list: string[] = [];
    for (let monday = earliest; monday <= currentMonday; monday = addDays(monday, 7)) {
      list.push(monday);
    }
    return list;
  }, [currentMonday, selectedMonday]);

  const initialIndex = Math.max(0, weeks.indexOf(selectedMonday));

  const onLayout = (event: LayoutChangeEvent) => {
    const next = Math.round(event.nativeEvent.layout.width);
    if (next !== width) setWidth(next);
  };

  return (
    <View onLayout={onLayout} style={{ height: metrics.cellHeight }}>
      {width > 0 ? (
        <FlatList
          data={weeks}
          keyExtractor={(monday) => monday}
          horizontal
          pagingEnabled
          initialScrollIndex={initialIndex}
          getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
          showsHorizontalScrollIndicator={false}
          extraData={{ selectedDate, today, logged, metrics }}
          renderItem={({ item }) => (
            <WeekPage
              monday={item}
              width={width}
              today={today}
              selectedDate={selectedDate}
              logged={logged}
              onSelect={selectDate}
              metrics={metrics}
            />
          )}
          style={{ height: metrics.cellHeight }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flexDirection: 'row',
  },
  cell: {
    flex: 1,
    alignItems: 'center',
    gap: space.xs,
  },
  disc: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
  },
});
