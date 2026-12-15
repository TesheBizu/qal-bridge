import { Text, type TextProps } from 'react-native';

import {
  fontFor,
  hasEthiopic,
  lineHeightFor,
  textVariants,
  useTheme,
  type FontWeight,
  type Script,
  type TextVariant,
  type ThemeColors,
} from '@/theme';

export type ThemedTextProps = TextProps & {
  variant?: TextVariant;
  /** Overrides the variant's weight. */
  weight?: FontWeight;
  color?: keyof ThemeColors;
  /** Forces a script. By default it is detected from string children. */
  script?: Script;
};

function detectScript(children: TextProps['children']): Script {
  const text = Array.isArray(children)
    ? children.filter((c) => typeof c === 'string').join('')
    : typeof children === 'string'
      ? children
      : '';
  return hasEthiopic(text) ? 'ethiopic' : 'latin';
}

/**
 * Text in the app's type scale. Amharic strings automatically switch to
 * Noto Sans Ethiopic (or the headword serif) with a taller line height.
 */
export function ThemedText({
  variant = 'body',
  weight,
  color = 'text',
  script,
  style,
  children,
  ...rest
}: ThemedTextProps) {
  const { colors } = useTheme();
  const resolvedScript = script ?? detectScript(children);
  const { fontSize, letterSpacing } = textVariants[variant];

  return (
    <Text
      // Large display text has little to gain from growing further, and would not fit.
      maxFontSizeMultiplier={textVariants[variant].maxScale}
      style={[
        {
          color: colors[color],
          fontFamily: fontFor(variant, resolvedScript, weight),
          fontSize,
          letterSpacing,
          lineHeight: lineHeightFor(variant, resolvedScript),
        },
        style,
      ]}
      {...rest}>
      {children}
    </Text>
  );
}
