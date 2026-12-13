/**
 * Qal Bridge palette.
 *
 * Green carries the brand and interactive elements, gold is a highlight
 * (word of the day, favorites), and "paper" is the warm page background.
 * Gold is never used for body text on paper because the contrast is too low.
 */
export const palette = {
  green: '#1B5E3F',
  greenLight: '#7FD1A6',
  gold: '#E0A526',
  goldLight: '#F0BE55',
  paper: '#FAF7F0',
  ink: '#1C2420',
  night: '#0F1512',
  nightSurface: '#18211C',
  parchment: '#ECE8DF',
  white: '#FFFFFF',
} as const;

export type ColorScheme = 'light' | 'dark';

export type ThemeColors = {
  /** Page background. */
  background: string;
  /** Cards, inputs, the tab bar. */
  surface: string;
  /** Pressed or selected surfaces. */
  surfaceMuted: string;
  border: string;
  text: string;
  textMuted: string;
  /** Brand color for buttons, links, the active tab. */
  primary: string;
  /** Text and icons placed on top of `primary`. */
  onPrimary: string;
  /** Highlight color for stars, badges and the word of the day. */
  accent: string;
  danger: string;
};

export const colors: Record<ColorScheme, ThemeColors> = {
  light: {
    background: palette.paper,
    surface: palette.white,
    surfaceMuted: '#F0EBE0',
    border: '#E2DCCD',
    text: palette.ink,
    textMuted: '#5B6660',
    primary: palette.green,
    onPrimary: palette.white,
    accent: palette.gold,
    danger: '#B3261E',
  },
  dark: {
    background: palette.night,
    surface: palette.nightSurface,
    surfaceMuted: '#212C26',
    border: '#2A352F',
    text: palette.parchment,
    textMuted: '#A3ABA6',
    primary: palette.greenLight,
    onPrimary: palette.night,
    accent: palette.goldLight,
    danger: '#F2B8B5',
  },
};
