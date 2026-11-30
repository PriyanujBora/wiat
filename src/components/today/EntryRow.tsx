import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Divider, AppText, Icon, Touchable, type IconName } from '@/components/ui';
import { warning } from '@/lib/haptics';
import { mealPeriod } from '@/lib/dates';
import { entryTotals, formatKcal } from '@/lib/nutrition';
import { useLedger } from '@/store/ledger';
import { motion, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import type { Entry } from '@/lib/types';
import { confirmDelete } from './confirmDelete';

const LEADING = 44;
const TRAILING_WIDTH = 64;

const PERIOD_ICON: Record<ReturnType<typeof mealPeriod>, IconName> = {
  morning: { ios: 'sunrise', android: 'wb_twilight' },
  midday: { ios: 'sun.max', android: 'sunny' },
  evening: { ios: 'moon', android: 'dark_mode' },
};

function grams(n: number): string {
  return String(Math.round(n));
}

type EntryRowProps = {
  entry: Entry;
  first: boolean;
};

/** One logged meal. Tap opens it; long press offers Delete. */
export function EntryRow({ entry, first }: EntryRowProps) {
  const { colors } = useTheme();
  const router = useRouter();
  const removeEntry = useLedger((s) => s.removeEntry);

  const totals = entryTotals(entry);
  const kcal = formatKcal(totals.calories);
  const meta = `${grams(totals.protein)} g protein · ${grams(totals.fiber)} g fiber`;

  const leading = entry.thumbnail ? (
    <Image source={{ uri: entry.thumbnail }} style={styles.thumb} contentFit="cover" />
  ) : (
    <View style={[styles.glyph, { backgroundColor: colors.raised }]}>
      <Icon {...PERIOD_ICON[mealPeriod(entry.createdAt)]} size={20} color={colors.inkSecondary} />
    </View>
  );

  return (
    <Animated.View entering={FadeIn.duration(motion.base)} layout={LinearTransition} exiting={FadeOut.duration(motion.fast)}>
      {first ? null : <Divider inset={space.lg + LEADING + space.md} />}
      <Touchable
        feedback="opacity"
        accessibilityLabel={`${entry.title}, ${kcal} kcal`}
        accessibilityHint="Opens the meal"
        onPress={() => router.push({ pathname: '/entry/[id]', params: { id: entry.id } })}
        onLongPress={() =>
          confirmDelete({
            sheet: true,
            onConfirm: () => {
              warning();
              removeEntry(entry.id);
            },
          })
        }
        style={styles.row}
      >
        {leading}
        <View style={styles.middle}>
          <AppText variant="headline" numberOfLines={1} ellipsizeMode="tail">
            {entry.title}
          </AppText>
          <AppText variant="footnote" tone="secondary" numeric numberOfLines={1}>
            {meta}
          </AppText>
        </View>
        <View style={styles.trailing}>
          <AppText variant="headline" numeric>
            {kcal}
          </AppText>
          <AppText variant="caption" tone="secondary">
            kcal
          </AppText>
        </View>
      </Touchable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 68,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
  },
  thumb: {
    width: LEADING,
    height: LEADING,
    borderRadius: 10,
    borderCurve: 'continuous',
  },
  glyph: {
    width: LEADING,
    height: LEADING,
    borderRadius: LEADING / 2,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  middle: {
    flex: 1,
    gap: space.xs,
  },
  trailing: {
    width: TRAILING_WIDTH,
    alignItems: 'flex-end',
  },
});
