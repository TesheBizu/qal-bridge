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

export type Script = keyof typeof fontFamily;
export type FontWeight = keyof (typeof fontFamily)['latin'];

export type TextVariant = 'display' | 'title' | 'headword' | 'body' | 'label' | 'caption';

type VariantStyle = Pick<TextStyle, 'fontSize' | 'lineHeight' | 'letterSpacing'> & {
  weight: FontWeight;
};

/**
 * Ge'ez script needs more vertical room than Latin, so Ethiopic text gets
 * a taller line height (see `lineHeightFor`).
 */
export const textVariants: Record<TextVariant, VariantStyle> = {
  display: { fontSize: 34, lineHeight: 42, weight: 'bold', letterSpacing: -0.5 },
  title: { fontSize: 22, lineHeight: 30, weight: 'semibold' },
  headword: { fontSize: 28, lineHeight: 36, weight: 'semibold' },
  body: { fontSize: 16, lineHeight: 24, weight: 'regular' },
  label: { fontSize: 14, lineHeight: 20, weight: 'medium' },
  caption: { fontSize: 12, lineHeight: 16, weight: 'regular' },
};

const ETHIOPIC_LINE_HEIGHT_SCALE = 1.15;

export function lineHeightFor(variant: TextVariant, script: Script): number {
  const base = textVariants[variant].lineHeight ?? 0;
  return script === 'ethiopic' ? Math.round(base * ETHIOPIC_LINE_HEIGHT_SCALE) : base;
}

/**
 * Ethiopic, Ethiopic Supplement, Ethiopic Extended and Ethiopic Extended-A.
 */
const ETHIOPIC_PATTERN = /[ሀ-᎟ⶀ-⷟꬀-꬯]/;

/** True when the text contains any Ge'ez (fidel) character. */
export function hasEthiopic(text: string): boolean {
  return ETHIOPIC_PATTERN.test(text);
}
