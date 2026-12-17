import { baseOf, FIDEL_ROWS, lastLetter, SAME_SOUND, vowelForms, withoutLast, withVowel } from '..';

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
    for (const letter of [...FIDEL_ROWS.flat(), ...Object.values(SAME_SOUND).flat()]) {
      const forms = vowelForms(letter);
      expect(forms[0]).toBe(letter);
      expect(forms.length).toBeGreaterThanOrEqual(7);
      for (const form of forms) expect(form).toMatch(/^\p{L}$/u);
    }
  });
});

describe('the keys', () => {
  it('have every letter once, the rare ones behind a common one', () => {
    const letters = [...FIDEL_ROWS.flat(), ...Object.values(SAME_SOUND).flat()];
    expect(letters).toHaveLength(34);
    expect(new Set(letters).size).toBe(34);
    for (const letter of Object.keys(SAME_SOUND)) expect(FIDEL_ROWS.flat()).toContain(letter);
  });

  it('fit nine to a row, with room for Delete in the last', () => {
    expect(FIDEL_ROWS.map((row) => row.length)).toEqual([9, 9, 7]);
  });

  it('know the first form of a letter', () => {
    expect(baseOf('ላ')).toBe('ለ');
    expect(baseOf('a')).toBeNull();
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
