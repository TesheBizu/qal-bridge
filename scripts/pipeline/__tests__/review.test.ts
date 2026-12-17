import type { SourceWord } from '../../../src/dictionary/schema';
import { addPracticeWords, correctWords, toPracticeWord } from '../review';

const word = (amharic: string, english: string[], extra: Partial<SourceWord> = {}): SourceWord => ({
  amharic,
  english,
  partOfSpeech: 'noun',
  transliterations: [],
  source: 'wiktionary',
  ...extra,
});

describe('correctWords', () => {
  it('replaces wrong meanings and removes entries', () => {
    const words = [word('ነጠላ ሠረዝ', ['semicolon']), word('ቤት', ['house']), word('ስህተት', ['x'])];
    const result = correctWords(words, { 'ነጠላ ሠረዝ|noun': ['comma'], 'ስህተት|noun': null });
    expect(result.map(({ english }) => english)).toEqual([['comma'], ['house']]);
  });

  it('refuses a correction for a word that is not there', () => {
    expect(() => correctWords([], { 'ቤት|noun': ['house'] })).toThrow('ቤት|noun');
  });
});

describe('addPracticeWords', () => {
  const add = (words: SourceWord[], ...row: [string, string, string]) =>
    addPracticeWords(words, [toPracticeWord([...row, 'easy'])], 'curated');

  it('adds a missing Amharic word', () => {
    expect(add([], 'sew', 'verb', 'ሰፋ')).toEqual([
      word('ሰፋ', ['to sew'], { partOfSpeech: 'verb', source: 'curated' }),
    ]);
  });

  it('adds a missing meaning, without touching the input', () => {
    const words = [word('ጉልበት', ['strength'])];
    expect(add(words, 'knee', 'noun', 'ጉልበት')[0].english).toEqual(['strength', 'knee']);
    expect(words[0].english).toEqual(['strength']);
  });

  it('leaves a word alone that already says so', () => {
    const words = [word('ልጅ', ['child, kid (young person)'])];
    expect(add(words, 'kid', 'noun', 'ልጅ')).toEqual(words);
  });
});
