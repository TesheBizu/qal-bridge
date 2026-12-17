import { createTestDatabase } from '../../../__tests__/helpers/dictionary';
import {
  browseEnglish,
  englishDetails,
  entriesNearMeaning,
  searchEnglish,
  suggestEnglish,
} from '../english';
import { collectEnglishWords, headwordsOf, type EnglishLexicon } from '../english-words';
import type { SourceWord } from '../schema';
import { browseAmharic, type SearchMode } from '../search';

const word = (amharic: string, english: string[], rest: Partial<SourceWord> = {}): SourceWord => ({
  amharic,
  transliterations: [],
  english,
  partOfSpeech: 'noun',
  source: 'test',
  ...rest,
});

const wordsOf = (gloss: string) => headwordsOf(gloss).map((item) => item.word);

describe('headwordsOf', () => {
  it('splits a gloss into its words', () => {
    expect(wordsOf('to work, labor')).toEqual(['work', 'labor']);
    expect(wordsOf('pea (Pisum sativum); bean')).toEqual(['pea', 'bean']);
  });

  it('skips explanations and fragments', () => {
    expect(wordsOf('heart, as the seat of emotion')).toEqual(['heart']);
    expect(wordsOf('republic: a state where the government is elected')).toEqual(['republic']);
    expect(wordsOf('plural of ማን')).toEqual([]);
  });

  it('takes the meaning after a grammar note', () => {
    expect(wordsOf('instrumental noun of ከፈተ: key')).toEqual(['key']);
  });
});

describe('collectEnglishWords', () => {
  it('gathers the translations of a word, main meanings first', () => {
    const words = [word('ቤት', ['house', 'family']), word('ቤተሰብ', ['family'])];
    const family = collectEnglishWords(words).find((item) => item.word === 'family');
    expect(family).toMatchObject({ key: 'family|noun', translations: [1, 0] });
  });

  it('marks "to ..." as a verb and leaves out variants and endings', () => {
    const words = [
      word('መብላት', ['to eat']),
      word('ጸሐይ', ['alternative spelling of ፀሐይ']),
      word('-ኛ', ['language of'], { partOfSpeech: 'suffix' }),
    ];
    expect(collectEnglishWords(words).map((item) => item.key)).toEqual(['eat|verb']);
  });

  it('sorts a word before the phrases that begin with it', () => {
    const words = [word('ዋርሳ', ['brother-in-law']), word('ወንድም', ['brother'])];
    expect(collectEnglishWords(words).map((item) => item.word)).toEqual([
      'brother',
      'brother-in-law',
    ]);
  });
});

const lexicon: EnglishLexicon = {
  has: () => false,
  isCommon: () => true,
  pronounce: (text) => (text === 'house' ? 'haʊs' : null),
  lookUp: (text) =>
    text === 'house'
      ? {
          senses: [{ definition: 'a building to live in', example: 'a big house' }],
          relations: [
            { type: 'synonym', word: 'home' },
            { type: 'synonym', word: 'dwelling' },
            { type: 'related', word: 'not in the dictionary' },
          ],
        }
      : text === 'dwelling'
        ? { senses: [{ definition: 'housing that someone lives in' }], relations: [] }
        : null,
};

const words = [
  word('ቤት', ['house', 'home', 'room'], {
    transliterations: ['bet'],
    examples: [
      { amharic: 'ይህ ቤት ነው።', english: 'This is a house.', source: 'test' },
      { amharic: 'ወደ ቤት ሄደ።', english: 'He went home.', source: 'test' },
    ],
  }),
  word('ሰላም', ['peace', 'hello'], { transliterations: ['selam'] }),
  word('መኖሪያ', ['House'], { transliterations: ['menoriya'] }),
  word('ውርርድ', ['bet'], { transliterations: ['wiririd'] }),
];
const db = createTestDatabase(words, lexicon);

describe.each<SearchMode>(['fts', 'prefix'])('searchEnglish (%s)', (mode) => {
  const search = async (query: string) =>
    (await searchEnglish(db, query, { mode })).map((item) => item.word);

  it('finds English with the translations', async () => {
    const [first] = await searchEnglish(db, 'hou', { mode });
    expect(first).toMatchObject({ word: 'house', ipa: 'haʊs', amharic: 'ቤት፣ መኖሪያ' });
  });

  it('finds the English words for Amharic, in meaning order', async () => {
    expect(await search('ሰላም')).toEqual(['peace', 'hello']);
    expect(await search('selam')).toEqual(['peace', 'hello']);
  });

  it('keeps both readings of a word like "bet", English first', async () => {
    expect((await search('bet')).slice(0, 2)).toEqual(['bet', 'house']);
  });

  it('finds nothing for an empty or unknown query', async () => {
    expect(await search(' ')).toEqual([]);
    expect(await search('zzzz')).toEqual([]);
  });
});

describe('suggestEnglish', () => {
  it('offers the meaning closest to the typo', async () => {
    expect((await suggestEnglish(db, 'helo', [])).map((item) => item.word)).toEqual(['hello']);
  });
});

describe('browsing', () => {
  it('pages through English from A to Z', async () => {
    const first = await browseEnglish(db, 0, 3);
    const rest = await browseEnglish(db, first[2].id, 10);
    expect([...first, ...rest].map((item) => item.word)).toEqual([
      'bet',
      'hello',
      'home',
      'house',
      'peace',
      'room',
    ]);
  });

  it('pages through Amharic in fidel order', async () => {
    const pages = [await browseAmharic(db, 0, 2), await browseAmharic(db, 2, 10)];
    expect(pages.flat().map((item) => item.amharic)).toEqual(['መኖሪያ', 'ሰላም', 'ቤት', 'ውርርድ']);
  });
});

describe('englishDetails', () => {
  it('has the definition, synonyms and translated sentences that use the word', async () => {
    const house = await englishDetails(db, 'house|noun');
    expect(house?.definitions).toEqual([
      { definition: 'a building to live in', example: 'a big house' },
    ]);
    expect(house?.relations).toEqual([
      { type: 'synonym', word: 'home', key: 'home|noun' },
      { type: 'synonym', word: 'dwelling', key: 'dwelling|noun' },
    ]);
    expect(house?.translations.map((entry) => entry.amharic)).toEqual(['ቤት', 'መኖሪያ']);
    expect(house?.sentences.map((sentence) => sentence.english)).toEqual(['This is a house.']);
  });

  it('gives a synonym without a translation its own page, outside the lists', async () => {
    const dwelling = await englishDetails(db, 'dwelling|noun');
    expect(dwelling).toMatchObject({ amharic: '', translations: [] });
    expect(dwelling?.nearest.map((item) => item.word)).toEqual(['house']);
    const found = async (query: string) =>
      (await searchEnglish(db, query, { mode: 'fts' })).map((item) => item.word);
    expect(await found('dwelling')).toEqual(['dwelling']);
    expect(await found('dwell')).toEqual([]);
    expect((await entriesNearMeaning(db, 'dwelling')).map((entry) => entry.amharic)).toContain(
      'ቤት',
    );
  });

  it('guesses an English word before an Amharic one that sounds alike', async () => {
    const guesses = async (query: string) =>
      (await suggestEnglish(db, query, [])).map((item) => item.word);
    expect((await guesses('huose'))[0]).toBe('house');
    expect(await guesses('sofa')).toEqual([]);
  });

  it('is null for an unknown key', async () => {
    expect(await englishDetails(db, 'nothing|noun')).toBeNull();
  });
});
