import { appearance } from '@/user/appearance';
import { useStored } from '@/user/store';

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

/** Current theme: the one chosen in Settings, or else the device's light or dark setting. */
export function useTheme(): Theme {
  const system = useColorScheme() === 'dark' ? 'dark' : 'light';
  const chosen = useStored(appearance);
  return getTheme(chosen === 'system' ? system : chosen);
}
