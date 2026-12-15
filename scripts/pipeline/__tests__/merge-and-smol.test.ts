import type { SourceWord } from '../../../src/dictionary/schema';
import { mergeWords } from '../merge';
import { addSmolExamples } from '../smol';

function word(amharic: string, extra: Partial<SourceWord> = {}): SourceWord {
  return {
    amharic,
    transliterations: [],
    english: ['meaning'],
    partOfSpeech: 'noun',
    source: 'wiktionary',
    ...extra,
  };
}

describe('mergeWords', () => {
  it('pools duplicate entries and keeps homographs apart', () => {
    const merged = mergeWords(
      [
        word('ሰው', { english: ['man'], transliterations: ['säw'] }),
        word('ሰው', { english: ['man', 'mankind'], transliterations: ['säw', 'sew'] }),
        word('ሰው', { english: ['other'], homograph: 2 }),
      ],
      [],
    );
    expect(merged).toHaveLength(2);
    expect(merged[0]).toMatchObject({
      english: ['man', 'mankind'],
      transliterations: ['säw', 'sew'],
    });
  });

  it('adds curated words only where the open data has no entry', () => {
    const merged = mergeWords(
      [word('ሰላም', { english: ['peace'] })],
      [
        word('ሰላም', { english: ['curated'], source: 'qal-bridge' }),
        word('ሰላምታ', { source: 'qal-bridge' }),
      ],
    );
    expect(merged.map((w) => [w.amharic, w.english[0]])).toEqual([
      ['ሰላም', 'peace'],
      ['ሰላምታ', 'meaning'],
    ]);
  });

  it('sorts in fidel order', () => {
    expect(mergeWords([word('ቤት'), word('ሰው'), word('ለ')], []).map((w) => w.amharic)).toEqual([
      'ለ',
      'ሰው',
      'ቤት',
    ]);
  });
});

describe('addSmolExamples', () => {
  const pairs = [
    { sl: 'en', tl: 'am', src: 'I drink water.', trg: 'ውሃ እጠጣለሁ።' },
    { sl: 'en', tl: 'am', src: 'Water is life.', trg: 'ውሃ ሕይወት ነው።' },
    { sl: 'en', tl: 'am', src: 'Clean water.', trg: 'ንጹህ ውሃ።' },
    { sl: 'en', tl: 'am', src: 'The waters.', trg: 'ውሃዎቹ።' },
    { sl: 'am', tl: 'en', src: 'ውሃ', trg: 'water' },
  ];

  it('adds up to two of the shortest sentences that contain the word', () => {
    const [water] = addSmolExamples([word('ውሃ')], pairs, 'smol');
    expect(water.examples).toEqual([
      { amharic: 'ንጹህ ውሃ።', english: 'Clean water.', source: 'smol' },
      { amharic: 'ውሃ እጠጣለሁ።', english: 'I drink water.', source: 'smol' },
    ]);
  });

  it('leaves multi-word entries and unmatched words alone', () => {
    const words = [word('ቤተ ክርስቲያን'), word('ቡና')];
    expect(addSmolExamples(words, pairs, 'smol')).toEqual(words);
  });
});
