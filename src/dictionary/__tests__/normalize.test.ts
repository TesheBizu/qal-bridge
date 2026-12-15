import { foldGeez, foldLatin, searchKey, tokenize } from '../normalize';

describe('foldGeez', () => {
  it.each([
    ['ሠላም', 'ሰላም'],
    ['ሐሳብ', 'ሀሳብ'],
    ['ኀይል', 'ሀይል'],
    ['ዐይን', 'አይን'],
    ['ፀሐይ', 'ጸሀይ'],
    ['መጽሐፍ', 'መጽሀፍ'],
  ])('folds %s to %s', (input, expected) => {
    expect(foldGeez(input)).toBe(expected);
  });

  it('keeps every vowel order of a folded series', () => {
    // ሐ ሑ ሒ ሓ ሔ ሕ ሖ → ሀ ሁ ሂ ሃ ሄ ህ ሆ
    expect(foldGeez('ሐሑሒሓሔሕሖ')).toBe('ሀሁሂሃሄህሆ');
  });

  it('leaves other letters and Latin text alone', () => {
    expect(foldGeez('ቃል word')).toBe('ቃል word');
  });
});

describe('foldLatin', () => {
  it.each([
    ['Sälam', 'salam'],
    ['wəha', 'weha'],
    ['ṭəru', 'teru'],
    ["t'iru", 'tiru'],
    ['ləǧ', 'lej'],
    ['ḳal', 'qal'],
    ['ʾämarña', 'amarnya'],
    ['ṣ́äḥay', 'tsahay'],
    ['mäṣḥäf', 'matshaf'],
    ['təʷa', 'tewa'],
    ['šay', 'shay'],
    ['čaw', 'chaw'],
  ])('folds %s to %s', (input, expected) => {
    expect(foldLatin(input)).toBe(expected);
  });
});

describe('tokenize', () => {
  it('splits on spaces and Ge’ez punctuation', () => {
    expect(tokenize('ቤተ ክርስቲያን፡ሰላም።')).toEqual(['ቤተ', 'ክርስቲያን', 'ሰላም']);
  });

  it('drops punctuation-only input', () => {
    expect(tokenize(' "*-  ')).toEqual([]);
  });
});

describe('searchKey', () => {
  it('folds, splits and de-duplicates every spelling', () => {
    expect(searchKey('selam', 'sälam', 'Selam')).toBe('selam salam');
  });
});
