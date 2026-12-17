import { buildRelations, MAX_RELATIONS_PER_TYPE } from '../relations';
import type { SourceWord } from '../schema';

const word = (amharic: string, rest: Partial<SourceWord> = {}): SourceWord => ({
  amharic,
  transliterations: [],
  english: ['meaning'],
  partOfSpeech: 'noun',
  source: 'test',
  ...rest,
});

/** Links as "type word" strings, for the first word. */
function linksOf(words: SourceWord[], index = 0): string[] {
  return buildRelations(words)[index].map(({ type, to }) => `${type} ${words[to].amharic}`);
}

describe('buildRelations', () => {
  it('links both ways', () => {
    const words = [word('ቀጭን', { relations: [{ type: 'antonym', word: 'ወፍራም' }] }), word('ወፍራም')];
    expect(linksOf(words, 0)).toEqual(['antonym ወፍራም']);
    expect(linksOf(words, 1)).toEqual(['antonym ቀጭን']);
  });

  it('skips words the dictionary does not have', () => {
    expect(linksOf([word('ቤት', { relations: [{ type: 'related', word: 'የለም' }] })])).toEqual([]);
  });

  it('links an alternative spelling to the main word and back', () => {
    const words = [word('ጸሐይ', { english: ['alternative spelling of ፀሐይ'] }), word('ፀሐይ')];
    expect(linksOf(words, 0)).toEqual(['main ፀሐይ']);
    expect(linksOf(words, 1)).toEqual(['variant ጸሐይ']);
  });

  it('links a word with the phrases built from it', () => {
    const words = [word('ቤት'), word('ምግብ ቤት'), word('ፖስታ፡ቤት')];
    expect(linksOf(words)).toEqual(['derived ምግብ ቤት', 'derived ፖስታ፡ቤት']);
    expect(linksOf(words, 1)).toEqual(['related ቤት']);
  });

  it('links words that share a spelling', () => {
    const words = [word('ሰው'), word('ሰው', { partOfSpeech: 'pronoun' })];
    expect(linksOf(words)).toEqual(['homograph ሰው']);
  });

  it('lists a word once, under the closest relation', () => {
    const words = [
      word('ጓደኛ', {
        relations: [
          { type: 'related', word: 'ወዳጅ' },
          { type: 'synonym', word: 'ወዳጅ' },
        ],
      }),
      word('ወዳጅ'),
    ];
    expect(linksOf(words)).toEqual(['synonym ወዳጅ']);
  });

  it('never links a word to itself, and limits long lists', () => {
    const compounds = Array.from({ length: 20 }, (_, i) => word(`ቤት ቃል${i}`));
    const words = [word('ቤት', { relations: [{ type: 'synonym', word: 'ቤት' }] }), ...compounds];
    expect(linksOf(words)).toHaveLength(MAX_RELATIONS_PER_TYPE);
  });
});
