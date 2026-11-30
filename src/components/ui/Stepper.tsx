import type { AccessibilityActionEvent } from 'react-native';
import { StyleSheet, View } from 'react-native';
import { select } from '@/lib/haptics';
import { space } from '@/theme/tokens';
import { AppText } from './AppText';
import { IconButton } from './IconButton';

export type StepperProps = {
  value: number;
  onChange: (value: number) => void;
  step?: number;
  min?: number;
  max?: number;
  format?: (value: number) => string;
  /** Read by screen readers, e.g. "Servings". */
  accessibilityLabel?: string;
};

const defaultFormat = (value: number) => `${value}×`;

function roundToHalf(value: number): number {
  return Math.round(value * 100) / 100;
}

/** [minus] value [plus], for servings. */
export function Stepper({
  value,
  onChange,
  step = 0.5,
  min = 0.5,
  max = 10,
  format = defaultFormat,
  accessibilityLabel = 'Servings',
}: StepperProps) {
  const canDecrement = value > min;
  const canIncrement = value < max;

  const change = (next: number) => {
    const clamped = Math.min(max, Math.max(min, roundToHalf(next)));
    if (clamped === value) return;
    select();
    onChange(clamped);
  };

  const handleAction = (event: AccessibilityActionEvent) => {
    if (event.nativeEvent.actionName === 'increment') {
      change(value + step);
    } else if (event.nativeEvent.actionName === 'decrement') {
      change(value - step);
    }
  };

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ text: format(value) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={handleAction}
      style={styles.row}
    >
      <IconButton
        icon={{ ios: 'minus', android: 'remove' }}
        variant="tinted"
        size={32}
        accessibilityLabel="Decrease"
        disabled={!canDecrement}
        onPress={() => change(value - step)}
      />
      <AppText variant="headline" numeric style={styles.value}>
        {format(value)}
      </AppText>
      <IconButton
        icon={{ ios: 'plus', android: 'add' }}
        variant="tinted"
        size={32}
        accessibilityLabel="Increase"
        disabled={!canIncrement}
        onPress={() => change(value + step)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  value: {
    minWidth: 40,
    textAlign: 'center',
  },
});
