import { popularSpellings, transliterate } from '../transliterate';

describe('transliterate', () => {
  it.each([
    ['ሰላም', 'selam'],
    ['ቃል', 'qal'],
    ['ውሃ', 'wiha'],
    ['ድልድይ', 'dilidiy'],
    ['ቤት', 'bet'],
    ['መጽሐፍ', 'metsihaf'],
    ['ልጅ', 'lij'],
    ['እናት', 'inat'],
    ['አባት', 'abat'],
    ['ቡና', 'buna'],
    ['ፀሐይ', 'tsehay'],
    ['ሀገር', 'hager'],
    ['ጓደኛ', 'gwadenya'],
  ])('writes %s as %s', (amharic, latin) => {
    expect(transliterate(amharic)).toBe(latin);
  });

  it('can leave the sixth-order vowel silent', () => {
    expect(transliterate('ሰላምታ', 'silent')).toBe('selamta');
    expect(transliterate('እናት', 'silent')).toBe('enat');
    expect(transliterate('ኢትዮጵያ', 'silent')).toBe('ityopya');
    expect(transliterate('ቋንቋ', 'silent')).toBe('qwanqwa');
  });

  it('turns Ge’ez punctuation into spaces and keeps other text', () => {
    expect(transliterate('ቤተ፡ክርስቲያን።')).toBe('bete kirisitiyan');
    expect(transliterate('ቡና 2')).toBe('buna 2');
  });
});

describe('popularSpellings', () => {
  it('lists both spellings of the sixth-order vowel, without duplicates', () => {
    expect(popularSpellings('ሰላምታ')).toEqual(['selamita', 'selamta']);
    expect(popularSpellings('ቡና')).toEqual(['buna']);
  });

  it('returns nothing for text without Ge’ez', () => {
    expect(popularSpellings('')).toEqual([]);
  });
});
