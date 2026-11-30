import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { hitTarget, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';
import { Touchable } from './Touchable';

export type ListRowProps = {
  title: string;
  /** Secondary text under the title. */
  detail?: string;
  /** Right-side value, secondary. */
  value?: string;
  /** Leading icon, 20pt. */
  icon?: IconName;
  accessory?: 'chevron' | 'check' | 'none';
  destructive?: boolean;
  onPress?: () => void;
  /** Custom trailing content, e.g. a TextField. */
  right?: ReactNode;
};

export function ListRow({
  title,
  detail,
  value,
  icon,
  accessory = 'none',
  destructive = false,
  onPress,
  right,
}: ListRowProps) {
  const { colors } = useTheme();
  const titleColor = destructive ? colors.danger : colors.ink;
  const iconColor = destructive ? colors.danger : colors.inkSecondary;

  const content = (
    <>
      {icon ? <Icon ios={icon.ios} android={icon.android} size={20} color={iconColor} /> : null}
      <View style={styles.text}>
        <AppText variant="body" color={titleColor}>
          {title}
        </AppText>
        {detail ? (
          <AppText variant="footnote" tone="secondary">
            {detail}
          </AppText>
        ) : null}
      </View>
      {value ? (
        <AppText variant="body" tone="secondary" numeric>
          {value}
        </AppText>
      ) : null}
      {right}
      {accessory === 'chevron' ? (
        <Icon ios="chevron.right" android="chevron_right" size={14} color={colors.inkTertiary} />
      ) : null}
      {accessory === 'check' ? (
        <Icon ios="checkmark" android="check" size={17} color={colors.accent} />
      ) : null}
    </>
  );

  if (!onPress) {
    return <View style={styles.row}>{content}</View>;
  }

  return (
    <Touchable onPress={onPress} style={styles.row}>
      {content}
    </Touchable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: hitTarget,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
  },
  text: {
    flex: 1,
    gap: space.xs,
  },
});
