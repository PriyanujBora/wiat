import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';
import { AppText, Card, Chip, Collapsible, IconButton, NutrientGrid, Stepper } from '@/components/ui';
import { useDraft } from '@/store/draft';
import { formatGrams, formatKcal, itemNutrients, moreNutrientCells } from '@/lib/nutrition';
import type { FoodItem } from '@/lib/types';
import { motion, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

export type FoodItemCardProps = {
  item: FoodItem;
  /** Position in the list; sets the stagger of the entrance. */
  index: number;
  /** Carbs, fat, sugar and sodium, opened for every card at once by the one toggle on Review. */
  showMore: boolean;
  /**
   * Fade out when removed. Turn off while the Review screen is closing: on web, Reanimated
   * re-attaches exiting views during unmount and the nested animationend events remove them twice.
   */
  animateExit?: boolean;
};

/** One analyzed food: name, kcal, portion, macros and servings. */
export function FoodItemCard({ item, index, showMore, animateExit = true }: FoodItemCardProps) {
  const { colors } = useTheme();
  const setServings = useDraft((s) => s.setServings);
  const removeItem = useDraft((s) => s.removeItem);
  const answerQuantity = useDraft((s) => s.answerQuantity);

  const nutrients = itemNutrients(item);
  const grams = item.grams !== null ? Math.round(item.grams * item.servings) : null;
  const portionLine = `${item.portion}${grams !== null ? ` · ~${grams} g` : ''}`;
  const question = item.quantityQuestion ?? null;

  return (
    <Animated.View
      entering={FadeInDown.delay(index * motion.stagger).springify().damping(18)}
      layout={LinearTransition}
      exiting={animateExit ? FadeOut.duration(motion.fast) : undefined}
    >
      <Card>
        <View style={styles.titleRow}>
          <AppText variant="serifHeadline" style={styles.name}>
            {item.name}
          </AppText>
          <AppText variant="headline" numeric>
            {formatKcal(nutrients.calories)}
            <AppText variant="subhead" tone="secondary">
              {' kcal'}
            </AppText>
          </AppText>
          <IconButton
            icon={{ ios: 'xmark', android: 'close' }}
            size={28}
            iconSize={14}
            color={colors.inkTertiary}
            accessibilityLabel={`Remove ${item.name}`}
            onPress={() => removeItem(item.id)}
          />
        </View>

        <AppText variant="subhead" tone="secondary" style={styles.portion}>
          {portionLine}
          {item.confidence === 'low' ? (
            <AppText variant="caption" tone="secondary">
              {' · Estimate'}
            </AppText>
          ) : null}
        </AppText>

        {question ? (
          <View style={styles.question}>
            <AppText variant="subhead" weight="semibold">
              {question.text}
            </AppText>
            <View style={styles.options}>
              {/* Nothing is selected until tapped: answering removes the question. */}
              {question.options.map((option, optionIndex) => (
                <Chip
                  key={`${option.label}-${optionIndex}`}
                  label={option.label}
                  accessibilityLabel={`${option.label}, ${item.name}`}
                  onPress={() => answerQuantity(item.id, optionIndex)}
                />
              ))}
            </View>
          </View>
        ) : null}

        <View style={styles.macros}>
          <MacroValue color={colors.protein} grams={nutrients.protein} name="protein" />
          <MacroValue color={colors.fiber} grams={nutrients.fiber} name="fiber" />
        </View>

        <Collapsible expanded={showMore}>
          <View style={styles.moreGrid}>
            <NutrientGrid cells={moreNutrientCells(nutrients)} animated={false} />
          </View>
        </Collapsible>

        {question ? null : (
          <Animated.View entering={FadeIn.duration(motion.fast)} style={styles.servingsRow}>
            <AppText variant="subhead" tone="secondary">
              Servings
            </AppText>
            <Stepper
              value={item.servings}
              onChange={(value) => setServings(item.id, value)}
              accessibilityLabel={`Servings of ${item.name}`}
            />
          </Animated.View>
        )}
      </Card>
    </Animated.View>
  );
}

function MacroValue({ color, grams, name }: { color: string; grams: number; name: string }) {
  return (
    <View style={styles.macro}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <AppText variant="footnote" numeric>
        <AppText variant="footnote" numeric weight="semibold">
          {`${formatGrams(grams)} g`}
        </AppText>
        <AppText variant="footnote" tone="secondary">
          {` ${name}`}
        </AppText>
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  name: {
    flex: 1,
  },
  portion: {
    marginTop: space.xs,
  },
  question: {
    marginTop: space.md,
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
    marginTop: space.sm,
  },
  macros: {
    marginTop: space.md,
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: space.lg,
    rowGap: space.xs,
  },
  moreGrid: {
    paddingTop: space.md,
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
  servingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: space.md,
  },
});
