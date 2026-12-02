import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { space } from '@/theme/tokens';
import { AppText } from './AppText';

export type ScreenHeaderProps = {
  eyebrow?: string;
  title: string;
  /** Top right, centered on the title line. */
  right?: ReactNode;
};

/** The serif title of a screen, with an optional small label above and an action at the right. */
export function ScreenHeader({ eyebrow, title, right }: ScreenHeaderProps) {
  return (
    <View>
      {eyebrow ? (
        <AppText variant="label" tone="secondary" style={styles.eyebrow}>
          {eyebrow}
        </AppText>
      ) : null}
      <View style={styles.row}>
        <AppText variant="serifTitle" accessibilityRole="header" style={styles.title}>
          {title}
        </AppText>
        {right ? <View style={styles.right}>{right}</View> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  eyebrow: {
    marginBottom: space.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  title: {
    flex: 1,
  },
  right: {
    flexShrink: 0,
  },
});
