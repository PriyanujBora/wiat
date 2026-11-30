import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui';
import { space } from '@/theme/tokens';

/** Shown when the selected day has no meals. Two quiet lines, nothing else. */
export function EmptyDay() {
  return (
    <View style={styles.wrap}>
      <AppText variant="headline" tone="secondary" style={styles.center}>
        Nothing logged yet
      </AppText>
      <AppText variant="subhead" tone="secondary" style={styles.center}>
        Type what you ate, or snap your plate.
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: space.huge,
    gap: space.xs,
    alignItems: 'center',
  },
  center: {
    textAlign: 'center',
  },
});
