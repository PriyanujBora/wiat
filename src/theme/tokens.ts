/**
 * Design tokens (v2, "warm paper"). The only place colors, type, spacing and radii are
 * defined. Components read them through `useTheme()` (src/theme/useTheme.ts); never
 * hard-code a hex. See docs/V2.md for how they are used.
 */
import { Platform } from 'react-native';

export type Palette = {
  /** Screen ground: warm paper, never pure white. */
  background: string;
  /** Cards sitting on the ground. */
  surface: string;
  /** A step above surface: fields, chips, the composer, pressed rows. */
  raised: string;
  /** Primary text. */
  ink: string;
  /** Secondary text: metadata, units, captions. Meets 4.5:1 on background and surface. */
  inkSecondary: string;
  /** Tertiary: disabled items and decorative marks only. Never for words people need to read. */
  inkTertiary: string;
  /** Hairline separators. */
  separator: string;
  /** 1pt outlines of unselected options and outlined buttons. */
  border: string;
  /** Ring and bar tracks. */
  track: string;
  /** The one accent: the calorie arc and nothing else that competes with it. Persimmon. */
  accent: string;
  /** Text and icons drawn on the accent. */
  onAccent: string;
  /** Primary buttons, the selected day, selected options: ink on paper. */
  primary: string;
  onPrimary: string;
  /** Key-nutrient colors. Protein is blue so it never reads as the accent. */
  protein: string;
  fiber: string;
  danger: string;
  success: string;
  /** Skeleton shimmer base. */
  skeleton: string;
  /** Dims content behind sheets and toasts. */
  scrim: string;
};

export const light: Palette = {
  background: '#FAF7F2',
  surface: '#FFFFFF',
  raised: '#F2EEE7',
  ink: '#1B1A18',
  inkSecondary: '#66625B',
  inkTertiary: '#AEA9A0',
  separator: 'rgba(27,26,24,0.08)',
  border: 'rgba(27,26,24,0.14)',
  track: '#EEE9E1',
  accent: '#E4572E',
  onAccent: '#FFFFFF',
  primary: '#1B1A18',
  onPrimary: '#FFFFFF',
  protein: '#2F6DB5',
  fiber: '#5E8F6E',
  danger: '#C0302A',
  success: '#2F8F5B',
  skeleton: '#EEE9E1',
  scrim: 'rgba(27,26,24,0.32)',
};

export const dark: Palette = {
  background: '#121110',
  surface: '#1C1B19',
  raised: '#282623',
  ink: '#F6F3EE',
  inkSecondary: '#A8A39B',
  inkTertiary: '#6C6862',
  separator: 'rgba(246,243,238,0.09)',
  border: 'rgba(246,243,238,0.18)',
  track: '#2C2A27',
  accent: '#F0673D',
  onAccent: '#FFFFFF',
  primary: '#F6F3EE',
  onPrimary: '#121110',
  protein: '#86AAE0',
  fiber: '#78A887',
  danger: '#FF5A4F',
  success: '#4CB07A',
  skeleton: '#262421',
  scrim: 'rgba(0,0,0,0.5)',
};

/** 4pt grid. */
export const space = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32, huge: 48 } as const;

/**
 * The list-row grid. Every row inside a card uses the same columns: a leading slot,
 * the text, and a trailing slot, so artwork, titles, numbers and Add buttons line up
 * from card to card. Centered trailing content shares one vertical axis.
 */
export const grid = { inset: space.xl, leading: 56, gap: space.md, trailing: 72 } as const;

/** Soft, generous corners. Cards 24, controls 16, chips 12, pills fully round. */
export const radius = { chip: 12, control: 16, card: 24, sheet: 32, pill: 999 } as const;

/** Minimum touch target: 44pt (Apple HIG) / 48dp (Material). */
export const hitTarget = Platform.select({ ios: 44, default: 48 });

/** Heights of the two button sizes. Primary actions are large, full-width pills. */
export const buttonHeight = { large: 56, medium: 44 } as const;

/** The round "next" button in onboarding. */
export const fabSize = 56;

/**
 * Font families. The serif (Newsreader) is loaded with `useFonts` in the root layout,
 * so its family names are the same on iOS, Android and web. Never set fontWeight on a
 * serif style: the weight is in the family name, and Android would fake-bold it.
 */
export const fonts = {
  serif: 'Newsreader_500Medium',
  serifSemibold: 'Newsreader_600SemiBold',
} as const;

const bold = '700' as const;
const semibold = Platform.select({ ios: '600', default: '500' }) as '600' | '500';
const ios = Platform.OS === 'ios';

/**
 * Two voices. Serif for moments: screen titles, onboarding questions, the meal name,
 * the big numbers. System sans for everything you read or tap. Sizes follow Apple's
 * Dynamic Type defaults.
 */
export const type = {
  /** Onboarding welcome and the one hero line per screen. */
  hero: { fontFamily: fonts.serif, fontSize: 40, lineHeight: 46, letterSpacing: -0.6 },
  /** Screen titles ("Today", "Your week") and onboarding questions. */
  serifTitle: { fontFamily: fonts.serif, fontSize: 32, lineHeight: 38, letterSpacing: -0.4 },
  /** Card titles and the meal name on Review and meal detail. */
  serifTitle2: { fontFamily: fonts.serif, fontSize: 24, lineHeight: 30, letterSpacing: -0.2 },
  /** Meal names in lists, usual meals, suggestion names. */
  serifHeadline: { fontFamily: fonts.serifSemibold, fontSize: 19, lineHeight: 24, letterSpacing: -0.1 },
  /** The one big number on screen (calories). Tabular figures. */
  display: { fontFamily: fonts.serif, fontSize: 52, lineHeight: 56, letterSpacing: -1 },

  largeTitle: { fontSize: 34, lineHeight: 41, fontWeight: bold, letterSpacing: ios ? 0.37 : 0 },
  title1: { fontSize: 28, lineHeight: 34, fontWeight: bold, letterSpacing: ios ? 0.36 : 0 },
  title2: { fontSize: 22, lineHeight: 28, fontWeight: bold, letterSpacing: ios ? 0.35 : 0 },
  title3: { fontSize: 20, lineHeight: 25, fontWeight: semibold, letterSpacing: ios ? 0.38 : 0 },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: semibold, letterSpacing: ios ? -0.41 : 0.1 },
  body: { fontSize: 17, lineHeight: 22, fontWeight: '400', letterSpacing: ios ? -0.41 : 0.15 },
  callout: { fontSize: 16, lineHeight: 21, fontWeight: '400', letterSpacing: ios ? -0.32 : 0.15 },
  subhead: { fontSize: 15, lineHeight: 20, fontWeight: '400', letterSpacing: ios ? -0.24 : 0.1 },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400', letterSpacing: ios ? -0.08 : 0.2 },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400', letterSpacing: 0 },
  /** Small capitals-free section labels ("Your usuals", "Meals"). */
  label: { fontSize: 13, lineHeight: 18, fontWeight: semibold, letterSpacing: ios ? 0.2 : 0.4 },
} as const;

export type TypeVariant = keyof typeof type;

/** Variants drawn in the serif. AppText ignores `weight` for these. */
export const SERIF_VARIANTS: readonly TypeVariant[] = ['hero', 'serifTitle', 'serifTitle2', 'serifHeadline', 'display'];

/** Durations in ms. Short, purposeful; no motion without a cause. */
export const motion = { fast: 160, base: 240, slow: 360, stagger: 45 } as const;
