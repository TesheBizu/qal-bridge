/**
 * Qal Bridge palette.
 *
 * Deep green fills the header of every screen and carries the brand. The
 * page itself is cotton white, like a habesha kemis, and gold is the woven
 * border: it marks the word of the day and the selected state, never body
 * text on white, where its contrast is too low.
 */
export const palette = {
  forest: '#0E4632',
  green: '#14573C',
  greenLight: '#7FD1A6',
  gold: '#F2B632',
  goldLight: '#FFD67A',
  ink: '#14211B',
  night: '#0B120F',
  white: '#FFFFFF',
} as const;

export type ColorScheme = 'light' | 'dark';

export type ThemeColors = {
  /** Page background. */
  background: string;
  /** Inputs, grouped lists, the tab bar. */
  surface: string;
  /** Pressed or selected surfaces. */
  surfaceMuted: string;
  border: string;
  text: string;
  textMuted: string;
  /** Brand color for headwords, buttons, links, the active tab. */
  primary: string;
  /** Text and icons placed on top of `primary`. */
  onPrimary: string;
  /** The full-width header field. */
  hero: string;
  /** The large letter and controls set into the header. */
  heroRaised: string;
  onHero: string;
  onHeroMuted: string;
  /** Gold of the woven border and small marks. */
  accent: string;
  /** Solid field behind the word of the day. */
  highlight: string;
  onHighlight: string;
  /** Shapes drawn into the highlight field. */
  highlightRaised: string;
  danger: string;
  /** Dims the screen behind a dialog. */
  scrim: string;
};

export const colors: Record<ColorScheme, ThemeColors> = {
  light: {
    background: palette.white,
    surface: palette.white,
    surfaceMuted: '#F1F4EF',
    border: '#DFE5DF',
    text: palette.ink,
    textMuted: '#55635B',
    primary: palette.green,
    onPrimary: palette.white,
    hero: palette.forest,
    heroRaised: '#1A5740',
    onHero: palette.white,
    onHeroMuted: '#BFD8CB',
    accent: palette.gold,
    highlight: palette.gold,
    onHighlight: '#1D1703',
    highlightRaised: '#F8CB63',
    danger: '#B3261E',
    scrim: 'rgba(11, 18, 15, 0.55)',
  },
  dark: {
    background: palette.night,
    surface: '#141D19',
    surfaceMuted: '#1D2823',
    border: '#26332D',
    text: '#EEF2EE',
    textMuted: '#A0AEA6',
    primary: palette.greenLight,
    onPrimary: palette.night,
    hero: '#0F3325',
    heroRaised: '#1A4634',
    onHero: palette.white,
    onHeroMuted: '#A9CBBA',
    accent: palette.gold,
    highlight: '#3B2E0C',
    onHighlight: palette.goldLight,
    highlightRaised: '#54430F',
    danger: '#F2B8B5',
    scrim: 'rgba(0, 0, 0, 0.65)',
  },
};
