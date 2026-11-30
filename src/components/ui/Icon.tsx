import type { StyleProp, ViewStyle } from 'react-native';
import { SymbolView, type AndroidSymbol, type SFSymbol, type SymbolWeight } from 'expo-symbols';
import { useTheme } from '@/theme/useTheme';

export type IconName = { ios: SFSymbol; android: AndroidSymbol };

export type IconProps = IconName & {
  /** 20 in buttons, 17 inline, 24 in the toolbar. */
  size?: number;
  color?: string;
  /** iOS only. */
  weight?: SymbolWeight;
  style?: StyleProp<ViewStyle>;
};

export function Icon({ ios, android, size = 20, color, weight, style }: IconProps) {
  const { colors } = useTheme();
  return (
    <SymbolView
      name={{ ios, android, web: android }}
      tintColor={color ?? colors.ink}
      size={size}
      weight={weight}
      style={style}
    />
  );
}
