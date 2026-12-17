import type { TextStyle } from 'react-native';

/**
 * Font family names as registered with `useFonts` in the root layout.
 * Native platforms pick a weight by family name, not by `fontWeight`,
 * so every weight is its own family.
 */
export const fontFamily = {
  latin: {
    regular: 'Inter_400Regular',
    medium: 'Inter_500Medium',
    semibold: 'Inter_600SemiBold',
    bold: 'Inter_700Bold',
  },
  ethiopic: {
    regular: 'NotoSansEthiopic_400Regular',
    medium: 'NotoSansEthiopic_500Medium',
    semibold: 'NotoSansEthiopic_600SemiBold',
    bold: 'NotoSansEthiopic_700Bold',
  },
} as const;

/** Brush-like serif for Ge'ez headwords, the one expressive typeface in the app. */
export const headwordFont = 'NotoSerifEthiopic_600SemiBold';

export type Script = keyof typeof fontFamily;
export type FontWeight = keyof (typeof fontFamily)['latin'];

export type TextVariant =
  'display' | 'title' | 'feature' | 'featureLong' | 'headword' | 'body' | 'label' | 'caption';

type VariantStyle = Pick<TextStyle, 'fontSize' | 'lineHeight' | 'letterSpacing'> & {
  weight: FontWeight;
  /** Ge'ez text in this variant uses `headwordFont`. */
  headword?: boolean;
  /** Limits the device's text-size setting for text that is already large. */
  maxScale?: number;
};

/**
 * Ge'ez script needs more vertical room than Latin, so Ethiopic text gets
 * a taller line height (see `lineHeightFor`).
 */
export const textVariants: Record<TextVariant, VariantStyle> = {
  display: { fontSize: 25, lineHeight: 31, weight: 'bold', letterSpacing: -0.4, maxScale: 1.3 },
  title: { fontSize: 17, lineHeight: 24, weight: 'semibold', letterSpacing: -0.2 },
  feature: { fontSize: 40, lineHeight: 50, weight: 'semibold', headword: true, maxScale: 1.2 },
  /** For phrases that would fill a phone screen at `feature` size. */
  featureLong: { fontSize: 27, lineHeight: 34, weight: 'semibold', headword: true, maxScale: 1.2 },
  headword: { fontSize: 19, lineHeight: 25, weight: 'semibold', headword: true },
  body: { fontSize: 15, lineHeight: 22, weight: 'regular' },
  label: { fontSize: 13, lineHeight: 18, weight: 'medium' },
  caption: { fontSize: 12, lineHeight: 17, weight: 'regular' },
};

const ETHIOPIC_LINE_HEIGHT_SCALE = 1.15;

export function lineHeightFor(variant: TextVariant, script: Script): number {
  const base = textVariants[variant].lineHeight ?? 0;
  return script === 'ethiopic' ? Math.round(base * ETHIOPIC_LINE_HEIGHT_SCALE) : base;
}

export function fontFor(variant: TextVariant, script: Script, weight?: FontWeight): string {
  if (script === 'ethiopic' && textVariants[variant].headword) return headwordFont;
  return fontFamily[script][weight ?? textVariants[variant].weight];
}

/**
 * Ethiopic, Ethiopic Supplement, Ethiopic Extended and Ethiopic Extended-A.
 */
const ETHIOPIC_PATTERN = /[ሀ-᎟ⶀ-⷟꬀-꬯]/;

/** True when the text contains any Ge'ez (fidel) character. */
export function hasEthiopic(text: string): boolean {
  return ETHIOPIC_PATTERN.test(text);
}
