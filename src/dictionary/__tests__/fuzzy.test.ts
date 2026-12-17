import { allowedDistance, distance, similarTerms, soundForm, toVocabulary } from '../fuzzy';

const codes = (text: string) => [...text].map((char) => char.codePointAt(0) ?? 0);
const between = (a: string, b: string) => distance(codes(a), codes(b), 10);

describe('soundForm', () => {
  it.each([
    ['amarigna', 'amarinya'],
    ['qal', 'kal'],
    ['tzehay', 'tsehay'],
    ['bunna', 'buna'],
    ['ሰላም', 'ሰላም'],
  ])('%s sounds like %s', (a, b) => {
    expect(soundForm(a)).toBe(soundForm(b));
  });
});

describe('distance', () => {
  it('is zero for equal words', () => expect(between('selam', 'selam')).toBe(0));

  it('counts a wrong or missing vowel as half a mistake', () => {
    expect(between('salam', 'selam')).toBe(0.5);
    expect(between('slam', 'selam')).toBe(0.5);
  });

  it('counts a wrong or missing consonant as one mistake', () => {
    expect(between('seram', 'selam')).toBe(1);
    expect(between('sela', 'selam')).toBe(1);
  });

  it('counts swapped neighbors as one mistake', () => {
    expect(between('freind', 'friend')).toBe(1);
    expect(between('wrod', 'word')).toBe(1);
  });

  it('counts a wrong vowel on a fidel as half a mistake', () => {
    expect(between('ሳላም', 'ሰላም')).toBe(0.5);
    expect(between('ከላም', 'ሰላም')).toBe(1);
  });

  it('gives up beyond the limit', () => {
    expect(distance(codes('water'), codes('bridge'), 1)).toBe(Infinity);
  });
});

describe('allowedDistance', () => {
  it('is stricter for short words', () => {
    expect(allowedDistance('a')).toBe(0);
    expect(allowedDistance('bet')).toBeLessThan(allowedDistance('selam'));
    expect(allowedDistance('selam')).toBeLessThan(allowedDistance('beautiful'));
    expect(allowedDistance('ሰ')).toBe(0);
  });
});

describe('similarTerms', () => {
  const vocabulary = toVocabulary([
    { term: 'ሰላም', kind: 'am' },
    { term: 'selam', kind: 'la' },
    { term: 'solar', kind: 'en' },
    { term: 'friend', kind: 'en' },
    { term: 'fiend', kind: 'en' },
  ]);
  const find = (typed: string, kinds: ('am' | 'la' | 'en')[] = ['am', 'la', 'en']) =>
    similarTerms(typed, vocabulary, kinds).map(({ term }) => term);

  it('lists the nearest words first', () => {
    expect(find('freind')[0]).toBe('friend');
    expect(find('salam')).toEqual(['selam']);
  });

  it('compares Ge’ez only with Ge’ez', () => expect(find('ሳላም')).toEqual(['ሰላም']));

  it('does not turn one short English word into another', () => {
    const short = toVocabulary(
      ['six', 'bad', 'live', 'soda', 'house'].map((term) => ({ term, kind: 'en' })),
    );
    const close = (typed: string) => similarTerms(typed, short, ['en']).map(({ term }) => term);
    expect(close('sex')).toEqual([]);
    expect(close('bed')).toEqual([]);
    expect(close('love')).toEqual([]);
    expect(close('sofa')).toEqual([]);
    expect(close('mouse')).toEqual([]);
    expect(close('hous')).toEqual(['house']);
    expect(close('huose')).toEqual(['house']);
  });

  it('looks only at the kinds asked for', () => expect(find('salam', ['en'])).toEqual([]));
});
