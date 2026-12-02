import { Platform, StyleSheet, type ViewStyle } from 'react-native';
import type { Palette } from '@/theme/tokens';

/**
 * The soft lift of a card or raised control. Light mode only: a very soft shadow on iOS
 * and web, a hairline on Android. Dark mode gets neither; depth comes from the surface tone.
 */
export function lift(colors: Palette, isDark: boolean): ViewStyle {
  if (isDark) return {};
  if (Platform.OS === 'android') {
    return { borderWidth: StyleSheet.hairlineWidth, borderColor: colors.separator };
  }
  if (Platform.OS === 'web') {
    return { boxShadow: '0px 2px 12px rgba(27, 26, 24, 0.05)' };
  }
  return {
    shadowColor: colors.ink,
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 2 },
  };
}
