import { useState, type ReactNode } from 'react';

import { DictionaryContext, type Dictionary } from '@/dictionary/context';
import { buildDictionary, type SourceWord } from '@/dictionary/schema';
import type { ReadableDatabase, SearchMode } from '@/dictionary/search';

import sampleWords from '../../data/sample-words.json';

// Jest's module resolver does not know `node:sqlite` yet, so ask Node directly.
const { DatabaseSync } = process.getBuiltinModule('node:sqlite') as typeof import('node:sqlite');

type BindValue = string | number | null;

/**
 * Builds the real dictionary schema in memory with Node's built-in SQLite
 * (which includes FTS5) and wraps it in the async API expo-sqlite exposes.
 */
export function createTestDatabase(words: readonly SourceWord[] = sampleWords): ReadableDatabase {
  const db = new DatabaseSync(':memory:');
  buildDictionary(db, words);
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
}: {
  children: ReactNode;
  mode?: SearchMode;
}) {
  const [dictionary] = useState<Dictionary>(() => ({ db: createTestDatabase(), mode }));
  return <DictionaryContext.Provider value={dictionary}>{children}</DictionaryContext.Provider>;
}
