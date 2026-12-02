import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { hitTarget, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { AppText } from './AppText';
import { Chevron } from './Chevron';
import { Touchable } from './Touchable';

export type DisclosureProps = {
  expanded: boolean;
  onToggle: () => void;
  /** Closed label. Default "Carbs, fat and more": it names what opens. */
  label?: string;
  /** Open label. Default "Show less". */
  expandedLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * The one disclosure pattern for the nutrients behind the key three. At most one per screen. The component only renders the toggle; screens
 * reveal the hidden content with a Collapsible, driven by the same `expanded` flag.
 */
export function Disclosure({
  expanded,
  onToggle,
  label = 'Carbs, fat and more',
  expandedLabel = 'Show less',
  accessibilityHint,
  style,
}: DisclosureProps) {
  const { colors } = useTheme();
  const text = expanded ? expandedLabel : label;

  return (
    <Touchable
      haptic="select"
      feedback="opacity"
      onPress={onToggle}
      accessibilityRole="button"
      accessibilityState={{ expanded }}
      accessibilityLabel={text}
      accessibilityHint={accessibilityHint}
      style={[styles.base, styles.target, style]}
    >
      <View style={styles.row}>
        <AppText variant="footnote" weight="semibold" tone="secondary">
          {text}
        </AppText>
        <Chevron expanded={expanded} color={colors.inkSecondary} />
      </View>
    </Touchable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignSelf: 'flex-start',
  },
  target: {
    minHeight: hitTarget,
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
  },
});
