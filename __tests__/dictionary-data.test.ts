/**
 * Checks the committed assets/db/dictionary.db, the file the app ships, so a
 * bad rebuild fails here instead of on a phone.
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { searchEntries, type ReadableDatabase, type SearchMode } from '@/dictionary/search';
import { DICTIONARY_VERSION } from '@/dictionary/version';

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
    const first = async (query: string) => (await searchEntries(readable, query, mode))[0]?.amharic;
    expect(await first('ሰላም')).toBe('ሰላም');
    expect(await first('selam')).toBe('ሰላም');
    expect(await first('qal')).toBe('ቃል');
    expect(await first('water')).toBe('ውሃ');
    expect(await first('lij')).toBe('ልጅ');
    expect(await first('ሠላም')).toBe('ሰላም');
  });
});
