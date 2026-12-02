import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';
import ReanimatedSwipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { AppText, Card, Icon, Touchable } from '@/components/ui';
import { warning } from '@/lib/haptics';
import { formatTime } from '@/lib/dates';
import { entryTotals, formatKcal } from '@/lib/nutrition';
import { useLedger } from '@/store/ledger';
import { grid, motion, radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import type { Entry } from '@/lib/types';
import { confirmDelete } from './confirmDelete';

/** Width of the Delete button revealed by swiping left, including the gap before it. */
const ACTION_WIDTH = 96;

function grams(n: number): string {
  return String(Math.round(n));
}

type EntryRowProps = {
  entry: Entry;
};

/**
 * One logged meal, in its own card. Tap opens it. Swipe left reveals Delete; long press
 * also offers it. Either way the delete is confirmed first.
 */
export function EntryRow({ entry }: EntryRowProps) {
  const { colors } = useTheme();
  const router = useRouter();
  const removeEntry = useLedger((s) => s.removeEntry);
  const swipeRef = useRef<SwipeableMethods>(null);
  /** True from the start of a swipe until the row settles, so the drag is not read as a tap. */
  const dragged = useRef(false);
  const open = useRef(false);

  const totals = entryTotals(entry);
  const kcal = formatKcal(totals.calories);
  const meta = `${formatTime(entry.createdAt)} · ${grams(totals.protein)} g protein · ${grams(totals.fiber)} g fiber`;

  const askDelete = (onCancel?: () => void) =>
    confirmDelete({
      sheet: true,
      onConfirm: () => {
        warning();
        removeEntry(entry.id);
      },
      onCancel,
    });

  const leading = entry.thumbnail ? (
    <Image source={{ uri: entry.thumbnail }} style={styles.thumb} contentFit="cover" />
  ) : (
    <View style={[styles.disc, { backgroundColor: colors.raised }]}>
      <Icon ios="fork.knife" android="restaurant" size={22} color={colors.ink} />
    </View>
  );

  return (
    <Animated.View entering={FadeIn.duration(motion.base)} layout={LinearTransition} exiting={FadeOut.duration(motion.fast)}>
      <ReanimatedSwipeable
        ref={swipeRef}
        friction={1.6}
        rightThreshold={ACTION_WIDTH / 2}
        overshootRight={false}
        onSwipeableOpenStartDrag={() => {
          dragged.current = true;
        }}
        onSwipeableCloseStartDrag={() => {
          dragged.current = true;
        }}
        onSwipeableWillOpen={() => {
          open.current = true;
        }}
        onSwipeableWillClose={() => {
          open.current = false;
        }}
        onSwipeableOpen={() => {
          dragged.current = false;
        }}
        onSwipeableClose={() => {
          dragged.current = false;
        }}
        renderRightActions={(progress) => (
          <DeleteAction progress={progress} onPress={() => askDelete(() => swipeRef.current?.close())} />
        )}
      >
        <Card padded={false}>
          <Touchable
            feedback="opacity"
            accessibilityLabel={`${entry.title}, ${kcal} kcal`}
            accessibilityHint="Opens the meal"
            accessibilityActions={[{ name: 'delete', label: 'Delete meal' }]}
            onAccessibilityAction={(event) => {
              if (event.nativeEvent.actionName === 'delete') askDelete();
            }}
            onPress={() => {
              // A swipe ends with a click on web; and a tap on an open row just closes it.
              if (dragged.current || open.current) {
                swipeRef.current?.close();
                return;
              }
              router.push({ pathname: '/entry/[id]', params: { id: entry.id } });
            }}
            onLongPress={() => askDelete()}
            style={styles.row}
          >
            {leading}
            <View style={styles.middle}>
              <AppText variant="serifHeadline" numberOfLines={1} ellipsizeMode="tail">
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
        </Card>
      </ReanimatedSwipeable>
    </Animated.View>
  );
}

/** The red Delete revealed behind a swiped row; it grows in as the row slides. */
function DeleteAction({ progress, onPress }: { progress: SharedValue<number>; onPress: () => void }) {
  const { colors } = useTheme();
  const revealStyle = useAnimatedStyle(() => {
    const p = Math.min(1, Math.max(0, progress.get()));
    return { opacity: p, transform: [{ scale: 0.85 + 0.15 * p }] };
  });

  return (
    <View style={styles.actionSlot}>
      <Animated.View style={[styles.actionFill, revealStyle]}>
        <Touchable
          feedback="scale"
          haptic="tap"
          accessibilityLabel="Delete meal"
          onPress={onPress}
          style={[styles.deleteButton, { backgroundColor: colors.danger }]}
        >
          <Icon ios="trash" android="delete" size={22} color={colors.onAccent} />
          <AppText variant="footnote" color={colors.onAccent}>
            Delete
          </AppText>
        </Touchable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: grid.gap,
    minHeight: 96,
    padding: grid.inset,
  },
  thumb: {
    width: grid.leading,
    height: grid.leading,
    borderRadius: 14,
    borderCurve: 'continuous',
  },
  disc: {
    width: grid.leading,
    height: grid.leading,
    borderRadius: radius.pill,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  middle: {
    flex: 1,
    gap: space.xs,
  },
  // Centered in the shared trailing column, on the same axis as the Add buttons above.
  trailing: {
    width: grid.trailing,
    alignItems: 'center',
  },
  actionSlot: {
    width: ACTION_WIDTH,
    paddingLeft: space.sm,
  },
  actionFill: {
    flex: 1,
  },
  deleteButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xs,
    borderRadius: radius.card,
    borderCurve: 'continuous',
  },
});
