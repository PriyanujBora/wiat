import { useColorScheme } from 'react-native';
import { dark, light, type Palette } from './tokens';

export type ThemeScheme = 'light' | 'dark';

export type Theme = {
  colors: Palette;
  scheme: ThemeScheme;
  isDark: boolean;
};

/** The active palette for the system appearance. Every color in the UI comes from here. */
export function useTheme(): Theme {
  const scheme: ThemeScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const colors = scheme === 'dark' ? dark : light;
  return { colors, scheme, isDark: scheme === 'dark' };
}
