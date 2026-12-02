import { Children, isValidElement, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { AppText } from './AppText';
import { Divider } from './Divider';
import type { IconName } from './Icon';
import { lift } from './lift';

export type ListSectionProps = {
  title?: string;
  footer?: string;
  children: ReactNode;
};

const ICON_SIZE = 20;

/** Separators start where the row text starts: after the icon when a row has one. */
function dividerInset(child: { props: unknown }): number {
  const props = child.props as { icon?: IconName };
  return props.icon ? space.lg + ICON_SIZE + space.md : space.lg;
}

/**
 * Grouped list: an inset card (radius 24) on every platform, with a sentence-case label
 * above. Rows are ListRow; dividers are inserted between them.
 */
export function ListSection({ title, footer, children }: ListSectionProps) {
  const { colors, isDark } = useTheme();

  const rows = Children.toArray(children).filter(isValidElement);
  const items: ReactNode[] = [];
  rows.forEach((row, index) => {
    if (index > 0) {
      // The separator follows the text start of the row above it.
      items.push(<Divider key={`divider-${index}`} inset={dividerInset(rows[index - 1])} />);
    }
    items.push(row);
  });

  return (
    <View style={styles.section}>
      {title ? (
        <AppText variant="label" tone="secondary" style={styles.title}>
          {title}
        </AppText>
      ) : null}
      <View style={[styles.group, { backgroundColor: colors.surface }, lift(colors, isDark)]}>{items}</View>
      {footer ? (
        <AppText variant="footnote" tone="secondary" style={styles.footer}>
          {footer}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: space.xxl,
    marginHorizontal: space.xl,
  },
  title: {
    marginBottom: space.sm,
  },
  group: {
    borderRadius: radius.card,
    borderCurve: 'continuous',
  },
  footer: {
    marginTop: space.sm,
    marginHorizontal: space.xs,
  },
});
