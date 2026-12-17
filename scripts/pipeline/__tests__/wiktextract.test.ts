import { cleanGloss, fromWiktextract, parseJsonLines, type WiktextractEntry } from '../wiktextract';

const selam: WiktextractEntry = {
  word: 'ሰላም',
  pos: 'noun',
  lang_code: 'am',
  forms: [
    { form: 'sälam', tags: ['romanization'] },
    { form: 'ሰላሙ', tags: ['definite'] },
  ],
  senses: [
    {
      glosses: ['peace'],
      examples: [{ text: 'ሰላም ነው።', english: 'It is peaceful.' }],
    },
    { glosses: ['greeting', 'hello.'] },
    { glosses: ['peace'] },
    { tags: ['no-gloss'], glosses: ['ignored'] },
  ],
};

describe('fromWiktextract', () => {
  it('maps an entry to a dictionary word', () => {
    expect(fromWiktextract(selam, 'wiktionary')).toEqual({
      amharic: 'ሰላም',
      transliterations: ['sälam'],
      english: ['peace', 'hello'],
      partOfSpeech: 'noun',
      source: 'wiktionary',
      homograph: undefined,
      relations: [],
      examples: [{ amharic: 'ሰላም ነው።', english: 'It is peaceful.', source: 'wiktionary' }],
    });
  });

  it('collects links from the entry and its senses', () => {
    const word = fromWiktextract(
      {
        ...selam,
        related: [{ word: 'ሰላምታ' }, { word: 'salaam' }],
        senses: [{ glosses: ['peace'], synonyms: [{ word: 'እርቅ' }] }],
      },
      'w',
    );
    expect(word?.relations).toEqual([
      { type: 'related', word: 'ሰላምታ' },
      { type: 'synonym', word: 'እርቅ' },
    ]);
  });

  it('keeps the homograph number', () => {
    expect(fromWiktextract({ ...selam, etymology_number: 2 }, 'w')?.homograph).toBe(2);
  });

  it.each<[string, WiktextractEntry]>([
    ['another language', { ...selam, lang_code: 'ti' }],
    ['a single character', { ...selam, pos: 'character' }],
    ['a word with no Ge’ez', { ...selam, word: 'selam' }],
    ['an entry with no glosses', { ...selam, senses: [{ tags: ['no-gloss'] }] }],
  ])('skips %s', (_, entry) => {
    expect(fromWiktextract(entry, 'wiktionary')).toBeNull();
  });

  it('drops long quotations and examples without a translation', () => {
    const word = fromWiktextract(
      {
        ...selam,
        senses: [
          {
            glosses: ['peace'],
            examples: [
              { text: 'ሰላም '.repeat(40), english: 'Too long.' },
              { text: 'ሰላም ነው።' },
              { text: 'ሰላም ነው።', translation: 'It is peaceful.' },
            ],
          },
        ],
      },
      'w',
    );
    expect(word?.examples).toEqual([
      { amharic: 'ሰላም ነው።', english: 'It is peaceful.', source: 'w' },
    ]);
  });
});

describe('cleanGloss', () => {
  it('trims spaces and trailing punctuation', () => {
    expect(cleanGloss('  water.  ')).toBe('water');
    expect(cleanGloss('to  go;')).toBe('to go');
  });

  it('starts verbs and articles in lower case, but not names', () => {
    expect(cleanGloss('To hit')).toBe('to hit');
    expect(cleanGloss('A member')).toBe('a member');
    expect(cleanGloss('The Nile')).toBe('The Nile');
    expect(cleanGloss('Ethiopia')).toBe('Ethiopia');
  });

  it('drops the romanization after a Ge’ez word', () => {
    expect(cleanGloss('alternative spelling of ፀሐይ (ṣ́äḥay)')).toBe('alternative spelling of ፀሐይ');
  });
});

describe('parseJsonLines', () => {
  it('parses one object per line and skips blank lines', () => {
    expect(parseJsonLines('{"a":1}\r\n\n{"a":2}\n')).toEqual([{ a: 1 }, { a: 2 }]);
  });
});
