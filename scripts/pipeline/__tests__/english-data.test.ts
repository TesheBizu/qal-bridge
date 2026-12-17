import { readCmudict, toIpa } from '../cmudict';
import { parseSynset, readWordNet } from '../wordnet';

describe('toIpa', () => {
  it.each([
    ['W AO1 T ER0', 'ˈwɔtɚ'],
    ['HH AH0 L OW1', 'həˈloʊ'],
    ['HH AW1 S', 'haʊs'],
    ['AH0 B AH1 V', 'əˈbʌv'],
    ['S IH1 NG ER0', 'ˈsɪŋɚ'],
    ['EH2 JH AH0 K EY1 SH AH0 N', 'ˌɛdʒəˈkeɪʃən'],
  ])('writes %s as %s', (phones, ipa) => {
    expect(toIpa(phones.split(' '))).toBe(ipa);
  });
});

describe('readCmudict', () => {
  const pronounce = readCmudict(
    [
      'house HH AW1 S',
      'good G UH1 D',
      'good(2) G IH0 D',
      'record R AH0 K AO1 R D',
      'record(2) R EH1 K ER0 D',
      'use Y UW1 S',
      'use(2) Y UW1 Z # comment',
      'read R EH1 D',
    ].join('\n'),
  );

  it('reads words and phrases', () => {
    expect(pronounce('House', 'noun')).toBe('haʊs');
    expect(pronounce('good house', 'noun')).toBe('ɡʊd haʊs');
    expect(pronounce('unknown', 'noun')).toBeNull();
  });

  it('tells nouns and verbs apart', () => {
    expect(pronounce('record', 'noun')).toBe('ˈrɛkɚd');
    expect(pronounce('record', 'verb')).toBe('rəˈkɔrd');
    expect(pronounce('use', 'noun')).toBe('jus');
    expect(pronounce('use', 'verb')).toBe('juz');
    expect(pronounce('read', 'verb')).toBe('rid');
  });
});

describe('WordNet', () => {
  const river =
    '00000001 17 n 02 bank 0 riverside 0 001 @ 00000003 n 0000 | sloping land beside a river; "they sat on the bank"; "a riverside"';
  const money =
    '00000002 14 n 02 bank 0 banking_concern 0 000 | an institution that keeps money; "he cashed a check at the bank"';
  const wordNet = readWordNet(
    {
      noun: [river, money, '00000003 17 n 01 slope 0 000 | an inclined surface'].join('\n'),
      verb: '',
      adj: '',
      adv: '',
    },
    [
      'bank%1:17:00:: 00000001 1 9',
      'bank%1:14:00:: 00000002 2 9',
      'riverside%1:17:00:: 00000001 1 2',
      'slope%1:17:00:: 00000003 1 5',
    ].join('\n'),
  );

  it('parses a data line', () => {
    expect(parseSynset(river)).toEqual({
      words: ['bank', 'riverside'],
      pointers: [{ symbol: '@', target: 'n00000003' }],
      definition: 'sloping land beside a river',
      examples: ['they sat on the bank', 'a riverside'],
    });
  });

  it('gives definitions, an example that uses the word, and links', () => {
    const bank = wordNet.lookUp('bank', 'noun', []);
    expect(bank?.senses[0]).toEqual({
      definition: 'sloping land beside a river',
      example: 'they sat on the bank',
    });
    expect(bank?.relations).toEqual([
      { type: 'synonym', word: 'riverside' },
      { type: 'related', word: 'slope' },
    ]);
  });

  it('moves up the sense that fits the other meanings', () => {
    const bank = wordNet.lookUp('bank', 'noun', ['money', 'institution']);
    expect(bank?.senses[0].definition).toBe('an institution that keeps money');
  });

  it('does not define words it cannot know, such as prepositions', () => {
    expect(wordNet.lookUp('bank', 'preposition', [])).toBeNull();
    expect(wordNet.lookUp('unknown', 'noun', [])).toBeNull();
  });
});
