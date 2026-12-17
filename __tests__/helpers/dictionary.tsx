import { useState, type ReactNode } from 'react';

import { DictionaryContext, type Dictionary } from '@/dictionary/context';
import type { EnglishLexicon } from '@/dictionary/english-words';
import {
  buildDictionary,
  type PracticeWord,
  type Source,
  type SourceWord,
} from '@/dictionary/schema';
import type { ReadableDatabase, SearchMode } from '@/dictionary/search';

import sampleWords from '../fixtures/sample-words.json';

// Jest's module resolver does not know `node:sqlite` yet, so ask Node directly.
const { DatabaseSync } = process.getBuiltinModule('node:sqlite') as typeof import('node:sqlite');

type BindValue = string | number | null;

const TEST_SOURCE: Source = {
  id: 'test',
  name: 'Test fixtures',
  url: 'https://example.com',
  license: 'CC0',
  licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
};

export const sampleSourceWords: SourceWord[] = sampleWords.map((word) => ({
  ...word,
  source: TEST_SOURCE.id,
}));

/** Every sample word, as if it were in data/practice-words.json. */
const samplePractice: PracticeWord[] = sampleWords.map(({ amharic, partOfSpeech, english }) => ({
  amharic,
  partOfSpeech,
  english: english[0].replace(/^to /, ''),
  level: 'easy',
}));

/**
 * Builds the real dictionary schema in memory with Node's built-in SQLite
 * (which includes FTS5) and wraps it in the async API expo-sqlite exposes.
 */
export function createTestDatabase(
  words: readonly SourceWord[] = sampleSourceWords,
  lexicon?: EnglishLexicon,
  practice: readonly PracticeWord[] = [],
): ReadableDatabase {
  const db = new DatabaseSync(':memory:');
  buildDictionary(db, words, [TEST_SOURCE], lexicon, practice);
  db.exec('PRAGMA query_only = ON');
  return {
    async getAllAsync<T>(source: string, params: BindValue[]) {
      return db.prepare(source).all(...params) as T[];
    },
    async getFirstAsync<T>(source: string, params: BindValue[]) {
      return (db.prepare(source).get(...params) as T | undefined) ?? null;
    },
  };
}

/** Provides the sample dictionary to screens under test, in place of the asset-backed provider. */
export function TestDictionaryProvider({
  children,
  mode = 'fts',
  lexicon,
}: {
  children: ReactNode;
  mode?: SearchMode;
  lexicon?: EnglishLexicon;
}) {
  const [dictionary] = useState<Dictionary>(() => ({
    db: createTestDatabase(undefined, lexicon, samplePractice),
    mode,
  }));
  return <DictionaryContext.Provider value={dictionary}>{children}</DictionaryContext.Provider>;
}
