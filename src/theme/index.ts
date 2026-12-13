import { useColorScheme } from './use-color-scheme';

import { colors, type ColorScheme, type ThemeColors } from './colors';
import { radius, spacing } from './spacing';

export * from './colors';
export * from './contrast';
export * from './spacing';
export * from './typography';

export type Theme = {
  scheme: ColorScheme;
  colors: ThemeColors;
  spacing: typeof spacing;
  radius: typeof radius;
};

export function getTheme(scheme: ColorScheme): Theme {
  return { scheme, colors: colors[scheme], spacing, radius };
}

/**
 * Current theme, following the system light/dark setting.
 * A manual override in Settings arrives in the polish phase.
 */
export function useTheme(): Theme {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  return getTheme(scheme);
}
