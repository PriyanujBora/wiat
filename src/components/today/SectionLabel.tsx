import { StyleSheet } from 'react-native';
import { AppText } from '@/components/ui';
import { space } from '@/theme/tokens';

/** A section label in sentence case, sitting 8 above its content. */
export function SectionLabel({ children }: { children: string }) {
  return (
    <AppText variant="label" tone="secondary" accessibilityRole="header" style={styles.label}>
      {children}
    </AppText>
  );
}

const styles = StyleSheet.create({
  label: {
    marginBottom: space.sm,
  },
});
