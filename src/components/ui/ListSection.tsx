import { Children, isValidElement, type ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { AppText } from './AppText';
import { Divider } from './Divider';
import type { IconName } from './Icon';

export type ListSectionProps = {
  title?: string;
  footer?: string;
  children: ReactNode;
};

const ICON_SIZE = 20;
const isAndroid = Platform.OS === 'android';

/** Separators start where the row text starts: after the icon when a row has one. */
function dividerInset(child: { props: unknown }): number {
  const props = child.props as { icon?: IconName };
  return props.icon ? space.lg + ICON_SIZE + space.md : space.lg;
}

/**
 * Grouped list. iOS: uppercase title, rounded inset card. Android: sentence-case
 * title, full-bleed surface. Rows are ListRow; dividers are inserted between them.
 */
export function ListSection({ title, footer, children }: ListSectionProps) {
  const { colors } = useTheme();

  const rows = Children.toArray(children).filter(isValidElement);
  const items: ReactNode[] = [];
  rows.forEach((row, index) => {
    if (index > 0) {
      // iOS: the separator follows the text start of the row above it.
      items.push(<Divider key={`divider-${index}`} inset={dividerInset(rows[index - 1])} />);
    }
    items.push(row);
  });

  const edge = isAndroid ? space.lg : space.xl + space.lg;

  return (
    <View style={styles.section}>
      {title ? (
        <AppText
          variant="footnote"
          tone="secondary"
          weight={isAndroid ? 'semibold' : undefined}
          style={[styles.title, { marginHorizontal: edge }]}
        >
          {isAndroid ? title : title.toUpperCase()}
        </AppText>
      ) : null}
      <View
        style={[
          styles.group,
          { backgroundColor: colors.surface },
          isAndroid ? null : styles.grouped,
        ]}
      >
        {items}
      </View>
      {footer ? (
        <AppText variant="footnote" tone="secondary" style={[styles.footer, { marginHorizontal: edge }]}>
          {footer}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: space.xxl,
  },
  title: {
    marginBottom: space.sm,
  },
  group: {
    overflow: 'hidden',
  },
  grouped: {
    marginHorizontal: space.xl,
    borderRadius: radius.control + space.xs,
    borderCurve: 'continuous',
  },
  footer: {
    marginTop: space.sm,
  },
});
