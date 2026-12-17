import { FIDEL_ROWS, lastLetter, vowelForms, withoutLast, withVowel } from '..';

describe('vowelForms', () => {
  it('lists the forms of a letter in order', () => {
    expect(vowelForms('ለ').join('')).toBe('ለሉሊላሌልሎሏ');
  });

  it('gives the same forms whichever form was typed', () => {
    expect(vowelForms('ል')).toEqual(vowelForms('ለ'));
    expect(vowelForms('ቋ')).toEqual(vowelForms('ቀ'));
  });

  it('uses the common wa form of ቀ, ከ and ገ', () => {
    expect(vowelForms('ቀ').at(-1)).toBe('ቋ');
    expect(vowelForms('ከ').at(-1)).toBe('ኳ');
    expect(vowelForms('ገ').at(-1)).toBe('ጓ');
  });

  it('has nothing for other characters', () => {
    expect(vowelForms('')).toEqual([]);
    expect(vowelForms('a')).toEqual([]);
    expect(vowelForms(' ')).toEqual([]);
  });

  it('gives every key seven forms or more, all of them letters', () => {
    for (const letter of FIDEL_ROWS.flat()) {
      const forms = vowelForms(letter);
      expect(forms[0]).toBe(letter);
      expect(forms.length).toBeGreaterThanOrEqual(7);
      for (const form of forms) expect(form).toMatch(/^\p{L}$/u);
    }
  });
});

describe('typing', () => {
  it('replaces and removes the last letter', () => {
    expect(lastLetter('ሰለ')).toBe('ለ');
    expect(withVowel('ሰለ', 'ላ')).toBe('ሰላ');
    expect(withoutLast('ሰላ')).toBe('ሰ');
    expect(withoutLast('')).toBe('');
  });
});
