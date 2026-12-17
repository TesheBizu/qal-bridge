/**
 * Checks the committed assets/db/dictionary.db, the file the app ships, so a
 * bad rebuild fails here instead of on a phone.
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { englishDetails, searchEnglish, suggestEnglish } from '@/dictionary/english';
import { DAILY_WORDS } from '@/dictionary/featured';
import { LEVELS, loadQuizWords, makeQuestion } from '@/dictionary/quiz';
import {
  searchDictionary,
  searchEntries,
  type ReadableDatabase,
  type SearchMode,
} from '@/dictionary/search';
import { wordDetails } from '@/dictionary/word';
import { DICTIONARY_VERSION } from '@/dictionary/version';

import practiceRows from '../data/practice-words.json';

const practiceWords = practiceRows as [string, string, string, string][];

const { DatabaseSync } = process.getBuiltinModule('node:sqlite') as typeof import('node:sqlite');

const path = join(__dirname, '..', 'assets', 'db', 'dictionary.db');
const db = new DatabaseSync(path, { readOnly: true });
const readable: ReadableDatabase = {
  async getAllAsync<T>(source: string, params: (string | number | null)[]) {
    return db.prepare(source).all(...params) as T[];
  },
  async getFirstAsync<T>(source: string, params: (string | number | null)[]) {
    return (db.prepare(source).get(...params) as T | undefined) ?? null;
  },
};

afterAll(() => db.close());

describe('bundled dictionary.db', () => {
  it('exists and matches DICTIONARY_VERSION', () => {
    expect(existsSync(path)).toBe(true);
    const row = db.prepare('PRAGMA user_version').get() as { user_version: number };
    expect(row.user_version).toBe(DICTIONARY_VERSION);
  });

  it('has thousands of entries, each with a meaning and a source', () => {
    const row = db
      .prepare(
        `SELECT count(*) AS entries,
                sum(english = '') AS noMeaning,
                sum(source_id NOT IN (SELECT id FROM sources)) AS noSource
         FROM entries`,
      )
      .get() as { entries: number; noMeaning: number; noSource: number };
    expect(row.entries).toBeGreaterThan(2000);
    expect(row.noMeaning).toBe(0);
    expect(row.noSource).toBe(0);
  });

  it('records a license for every source', () => {
    const sources = db.prepare('SELECT id, license FROM sources').all() as { license: string }[];
    expect(sources.length).toBeGreaterThan(0);
    for (const source of sources) expect(source.license).not.toBe('');
  });

  it.each<SearchMode>(['fts', 'prefix'])('finds everyday words (%s)', async (mode) => {
    const first = async (query: string) =>
      (await searchEntries(readable, query, { mode }))[0]?.amharic;
    expect(await first('ሰላም')).toBe('ሰላም');
    expect(await first('selam')).toBe('ሰላም');
    expect(await first('qal')).toBe('ቃል');
    expect(await first('water')).toBe('ውሃ');
    expect(await first('lij')).toBe('ልጅ');
    expect(await first('ሠላም')).toBe('ሰላም');
    expect(await first('tsehay')).toBe('ፀሐይ');
  });

  it.each([
    ['ameseginalew', 'አመሰግናለሁ'],
    ['amarigna', 'አማርኛ'],
    ['wuha', 'ውሃ'],
    ['ዉሃ', 'ውሃ'],
    ['cofee', 'ቡና'],
    ['beutiful', 'ቆንጆ'],
  ])('understands the misspelling %s', async (typed, expected) => {
    const { matches, similar } = await searchDictionary(readable, typed, { mode: 'fts' });
    expect([...matches, ...similar][0]?.amharic).toBe(expected);
  });

  it('has both sides of every word of the day, and they translate each other', async () => {
    for (const { en, am } of DAILY_WORDS) {
      const english = await englishDetails(readable, en);
      expect([en, english?.translations.map((entry) => entry.key)]).toEqual([
        en,
        expect.arrayContaining([am]),
      ]);
      expect(english?.definitions.length).toBeGreaterThan(0);
    }
  });

  it('finds sex, and never offers six for it', async () => {
    expect((await searchEnglish(readable, 'sex', { mode: 'fts' }))[0]).toMatchObject({
      word: 'sex',
      amharic: 'ወሲብ',
    });
  });

  it('guesses the English word that was meant', async () => {
    const guesses = async (query: string) =>
      (await suggestEnglish(readable, query, [])).map((item) => item.word);
    expect((await guesses('watr'))[0]).toBe('water');
    expect((await guesses('sofaa'))[0]).toBe('sofa');
    expect(await guesses('zzqx')).toEqual([]);
  });

  it('has a page for every synonym', async () => {
    const achievement = await englishDetails(readable, 'achievement|noun');
    expect(achievement).toMatchObject({ word: 'achievement', amharic: '', translations: [] });
    expect(achievement?.definitions.length).toBeGreaterThan(0);
    expect(achievement?.nearest.length).toBeGreaterThan(0);
    const missing = db
      .prepare(
        `SELECT count(*) AS count FROM english_relations r
         WHERE NOT EXISTS (SELECT 1 FROM english_words w WHERE w.id = r.related_id)`,
      )
      .get();
    expect(missing?.count).toBe(0);
  });

  it('has enough clear words for each practice level', async () => {
    const pool = await loadQuizWords(readable);
    for (const level of LEVELS) {
      const words = pool.filter((word) => word.level === level);
      expect(words.length).toBeGreaterThan(200);
      for (const word of words) {
        const { choices } = makeQuestion(word, 'en', pool);
        expect(new Set(choices.map((choice) => choice.text.am)).size).toBe(4);
      }
    }
  });

  it.each([
    ['January', 'noun', 'ጥር'],
    ['theory', 'noun', 'ንድፈ ሐሳብ'],
    ['kid', 'noun', 'ልጅ'],
    ['knee', 'noun', 'ጉልበት'],
    ['tube', 'noun', 'ቱቦ'],
  ])('translates %s the way people say it', async (word, partOfSpeech, amharic) => {
    const details = await englishDetails(readable, `${word.toLowerCase()}|${partOfSpeech}`);
    expect(details?.translations[0].amharic).toBe(amharic);
  });

  it('asks every reviewed practice word with its reviewed translation', async () => {
    const pool = new Map((await loadQuizWords(readable)).map((word) => [word.ref.key, word]));
    expect(pool.size).toBe(practiceWords.length);
    for (const [english, partOfSpeech, amharic, level] of practiceWords) {
      expect(pool.get(`${english.toLowerCase()}|${partOfSpeech}`)).toMatchObject({
        text: { en: english, am: amharic },
        level,
      });
    }
  });

  it('has details and related words for the word page', async () => {
    const word = await wordDetails(readable, 'ፀሐይ|noun');
    expect(word?.senses).toContain('sun');
    const groups = Object.fromEntries(
      (word?.relations ?? []).map(({ type, entries }) => [type, entries.map((e) => e.amharic)]),
    );
    expect(groups.synonym).toContain('ጀምበር');
    expect(groups.variant).toContain('ጸሐይ');
    expect((await wordDetails(readable, 'ጸሐይ|noun'))?.relations[0]).toMatchObject({
      type: 'main',
      entries: [{ key: 'ፀሐይ|noun' }],
    });
  });

  it('has definitions, pronunciation and synonyms for most English words', async () => {
    const counts = db
      .prepare(
        `SELECT count(*) AS words, sum(ipa != '') AS spoken,
                (SELECT count(DISTINCT d.word_id) FROM english_definitions d
                 JOIN english_words w ON w.id = d.word_id WHERE w.translated = 1) AS defined
         FROM english_words WHERE translated = 1`,
      )
      .get() as { words: number; spoken: number; defined: number };
    expect(counts.words).toBeGreaterThan(3500);
    expect(counts.spoken / counts.words).toBeGreaterThan(0.9);
    expect(counts.defined / counts.words).toBeGreaterThan(0.8);

    const house = await englishDetails(readable, 'house|noun');
    expect(house).toMatchObject({ ipa: 'haʊs', amharic: 'ቤት' });
    expect(house?.definitions[0].definition).toContain('dwelling');
    expect(house?.relations.map((relation) => relation.word)).toContain('household');
  });

  it.each([
    ['water', 'water'],
    ['ውሃ', 'water'],
    ['tsehay', 'sun'],
    ['go', 'go'],
  ])('finds English words for %s', async (query, expected) => {
    expect((await searchEnglish(readable, query, { mode: 'fts' }))[0]?.word).toBe(expected);
  });

  it('carries the license texts that must travel with the data', () => {
    const notices = db.prepare("SELECT id FROM sources WHERE notice != '' ORDER BY id").all();
    expect(notices.map((row) => row.id)).toEqual(['cmudict', 'wordnet']);
  });

  it('shows everyday spellings, without scholarly letters', () => {
    const odd = db
      .prepare(
        "SELECT transliteration FROM entries WHERE transliteration GLOB '*[^a-zA-Z0-9 .,()/?!-]*'",
      )
      .all() as { transliteration: string }[];
    expect(odd.map((row) => row.transliteration)).toEqual([]);
  });
});
