import { StyleSheet, View } from 'react-native';
import { Card, Skeleton } from '@/components/ui';
import { space } from '@/theme/tokens';

const CHIP_WIDTH = 64;
const CHIP_COUNT = 2;

/** One placeholder card in the geometry of a FoodItemCard. */
export function ItemSkeleton() {
  return (
    <Card>
      <View style={styles.lines}>
        <Skeleton width="60%" height={17} />
        <Skeleton width="35%" height={13} />
      </View>
      <View style={styles.chips}>
        {Array.from({ length: CHIP_COUNT }, (_, i) => (
          <Skeleton key={i} width={CHIP_WIDTH} height={12} />
        ))}
      </View>
    </Card>
  );
}

/** Three skeleton item cards shown while the meal is being analyzed. */
export function AnalyzingState() {
  return (
    <View style={styles.stack}>
      {[0, 1, 2].map((i) => (
        <ItemSkeleton key={i} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: space.md,
  },
  lines: {
    gap: 6,
  },
  chips: {
    flexDirection: 'row',
    gap: space.sm,
    marginTop: space.md,
  },
});
