import { colors, contrastRatio, hasEthiopic, lineHeightFor } from '@/theme';

describe('hasEthiopic', () => {
  it('detects Amharic text', () => {
    expect(hasEthiopic('ሰላም')).toBe(true);
    expect(hasEthiopic('selam ሰላም')).toBe(true);
  });

  it('ignores Latin text', () => {
    expect(hasEthiopic('hello')).toBe(false);
    expect(hasEthiopic('')).toBe(false);
  });
});

describe('lineHeightFor', () => {
  it('gives Ethiopic text more room than Latin', () => {
    expect(lineHeightFor('body', 'ethiopic')).toBeGreaterThan(lineHeightFor('body', 'latin'));
  });
});

describe('color contrast (WCAG AA)', () => {
  it.each(['light', 'dark'] as const)('%s text is readable', (scheme) => {
    const c = colors[scheme];
    expect(contrastRatio(c.text, c.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(c.text, c.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(c.textMuted, c.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(c.textMuted, c.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(c.onPrimary, c.primary)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(c.primary, c.background)).toBeGreaterThanOrEqual(4.5);
  });
});
