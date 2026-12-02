import { Platform, Text, type TextProps, type TextStyle } from 'react-native';
import * as tokens from '@/theme/tokens';
import type { Palette, TypeVariant } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

export type TextTone = 'ink' | 'secondary' | 'tertiary' | 'accent' | 'danger' | 'success' | 'onPrimary' | 'onAccent';

export type AppTextProps = TextProps & {
  variant?: TypeVariant;
  tone?: TextTone;
  /** Overrides `tone`, for macro colors. */
  color?: string;
  /** Tabular figures. Use on every number. */
  numeric?: boolean;
  /** Ignored for the serif variants: their weight is in the family name. */
  weight?: 'regular' | 'semibold' | 'bold';
};

const TONE_TO_COLOR: Record<TextTone, keyof Palette> = {
  ink: 'ink',
  secondary: 'inkSecondary',
  tertiary: 'inkTertiary',
  accent: 'accent',
  danger: 'danger',
  success: 'success',
  onPrimary: 'onPrimary',
  onAccent: 'onAccent',
};

const WEIGHT: Record<NonNullable<AppTextProps['weight']>, TextStyle['fontWeight']> = {
  regular: '400',
  semibold: Platform.OS === 'ios' ? '600' : '500',
  bold: '700',
};

const TABULAR: TextStyle = { fontVariant: ['tabular-nums'] };

export function AppText({ variant = 'body', tone = 'ink', color, numeric = false, weight, style, ...rest }: AppTextProps) {
  const { colors } = useTheme();
  const base: TextStyle = {
    ...tokens.type[variant],
    color: color ?? colors[TONE_TO_COLOR[tone]],
  };
  const isSerif = tokens.SERIF_VARIANTS.includes(variant);
  // A fontWeight on a serif style would make Android fake-bold it.
  const weightStyle: TextStyle | undefined = weight && !isSerif ? { fontWeight: WEIGHT[weight] } : undefined;
  return <Text {...rest} style={[base, numeric ? TABULAR : undefined, weightStyle, style]} />;
}
