import { Pressable, StyleSheet } from 'react-native';
import { fabSize } from '@/theme/tokens';
import { tap } from '@/lib/haptics';
import { useTheme } from '@/theme/useTheme';
import { Icon, type IconName } from './Icon';

export type RoundButtonProps = {
  icon: IconName;
  onPress: () => void;
  disabled?: boolean;
  accessibilityLabel: string;
};

/** The round "next" button in onboarding. Disabled: a track-colored circle that does nothing. */
export function RoundButton({ icon, onPress, disabled = false, accessibilityLabel }: RoundButtonProps) {
  const { colors } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: disabled ? colors.track : colors.primary,
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      <Icon
        ios={icon.ios}
        android={icon.android}
        size={22}
        color={disabled ? colors.inkTertiary : colors.onPrimary}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    width: fabSize,
    height: fabSize,
    borderRadius: fabSize / 2,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
