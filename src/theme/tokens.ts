/**
 * Design tokens. The only place colors, type sizes, spacing and radii are defined.
 * Components read them through `useTheme()` (src/theme/useTheme.ts); never hard-code a hex.
 */
import { Platform } from 'react-native';

export type Palette = {
  /** Screen ground. */
  background: string;
  /** Cards and grouped surfaces sitting on the ground. */
  surface: string;
  /** A step above surface: sheets over dark, pressed rows, the composer field. */
  raised: string;
  /** Primary text. */
  ink: string;
  /** Secondary text: metadata, units, captions. */
  inkSecondary: string;
  /** Tertiary: disabled items and decorative marks only. Below text contrast; never use it for words people need to read. */
  inkTertiary: string;
  /** Hairline separators. */
  separator: string;
  /** Ring and bar tracks. */
  track: string;
  /** The one accent: the calorie arc, the selected day, links. Persimmon, never purple. */
  accent: string;
  /** Text and icons drawn on the accent. */
  onAccent: string;
  /** The primary button is ink-on-ground, not accent. */
  primary: string;
  onPrimary: string;
  /**
   * Key-nutrient colors. Only protein and fiber get a color; the nutrients behind the
   * "Carbs, fat and more" toggle are plain text. Protein is blue so it never reads as the accent.
   */
  protein: string;
  fiber: string;
  danger: string;
  success: string;
  /** Skeleton shimmer base. */
  skeleton: string;
};

export const light: Palette = {
  background: '#F5F4F0',
  surface: '#FFFFFF',
  raised: '#EEEDE8',
  ink: '#191916',
  inkSecondary: '#66655E',
  inkTertiary: '#A8A79F',
  separator: 'rgba(25,25,22,0.08)',
  track: '#ECEBE6',
  accent: '#E4572E',
  onAccent: '#FFFFFF',
  primary: '#191916',
  onPrimary: '#FFFFFF',
  protein: '#2F6DB5',
  fiber: '#5E8F6E',
  danger: '#C0302A',
  success: '#2F8F5B',
  skeleton: '#ECEBE6',
};

export const dark: Palette = {
  background: '#0D0D0C',
  surface: '#1A1A18',
  raised: '#262623',
  ink: '#F4F3EF',
  inkSecondary: '#A09F98',
  inkTertiary: '#6A6964',
  separator: 'rgba(244,243,239,0.09)',
  track: '#2A2A27',
  accent: '#F0673D',
  onAccent: '#FFFFFF',
  primary: '#F4F3EF',
  onPrimary: '#121211',
  protein: '#86AAE0',
  fiber: '#78A887',
  danger: '#FF5A4F',
  success: '#4CB07A',
  skeleton: '#232320',
};

/** 4pt grid. */
export const space = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32, huge: 48 } as const;

/** Outer radius = inner radius + padding. Cards 22, controls 14, chips 8. */
export const radius = { chip: 8, control: 14, card: 22, sheet: 28, pill: 999 } as const;

/** Minimum touch target: 44pt (Apple HIG) / 48dp (Material). */
export const hitTarget = Platform.select({ ios: 44, default: 48 });

/**
 * Type scale after Apple's Dynamic Type defaults; Android maps onto the same
 * sizes with Roboto weights. One family: the system font on each platform.
 */
const bold = Platform.select({ ios: '700', default: '700' }) as '700';
const semibold = Platform.select({ ios: '600', default: '500' }) as '600' | '500';

export const type = {
  largeTitle: { fontSize: 34, lineHeight: 41, fontWeight: bold, letterSpacing: Platform.OS === 'ios' ? 0.37 : 0 },
  title1: { fontSize: 28, lineHeight: 34, fontWeight: bold, letterSpacing: Platform.OS === 'ios' ? 0.36 : 0 },
  title2: { fontSize: 22, lineHeight: 28, fontWeight: bold, letterSpacing: Platform.OS === 'ios' ? 0.35 : 0 },
  title3: { fontSize: 20, lineHeight: 25, fontWeight: semibold, letterSpacing: Platform.OS === 'ios' ? 0.38 : 0 },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: semibold, letterSpacing: Platform.OS === 'ios' ? -0.41 : 0.1 },
  body: { fontSize: 17, lineHeight: 22, fontWeight: '400', letterSpacing: Platform.OS === 'ios' ? -0.41 : 0.15 },
  callout: { fontSize: 16, lineHeight: 21, fontWeight: '400', letterSpacing: Platform.OS === 'ios' ? -0.32 : 0.15 },
  subhead: { fontSize: 15, lineHeight: 20, fontWeight: '400', letterSpacing: Platform.OS === 'ios' ? -0.24 : 0.1 },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400', letterSpacing: Platform.OS === 'ios' ? -0.08 : 0.2 },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400', letterSpacing: 0 },
  /** The one big number on screen (calories). Tabular figures. */
  display: { fontSize: 48, lineHeight: 52, fontWeight: bold, letterSpacing: Platform.OS === 'ios' ? -1 : -0.5 },
} as const;

export type TypeVariant = keyof typeof type;

/** Durations in ms. Short, purposeful; no motion without a cause. */
export const motion = { fast: 160, base: 240, slow: 360, stagger: 45 } as const;
