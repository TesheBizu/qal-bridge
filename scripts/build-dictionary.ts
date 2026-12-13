/**
 * Builds assets/db/dictionary.db from data/sample-words.json.
 *
 *   npm run build:dictionary
 *
 * Needs Node 22.18 or later (built-in SQLite with FTS5, and TypeScript type
 * stripping). The phase 3 data pipeline replaces the sample word list.
 */
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { buildDictionary, type SourceWord } from '../src/dictionary/schema.ts';

const root = join(import.meta.dirname, '..');
const source = join(root, 'data', 'sample-words.json');
const target = join(root, 'assets', 'db', 'dictionary.db');

const words = JSON.parse(readFileSync(source, 'utf8')) as SourceWord[];

mkdirSync(dirname(target), { recursive: true });
if (existsSync(target)) rmSync(target);

const db = new DatabaseSync(target);
try {
  // One file, no -wal/-shm side files, so the asset copies cleanly.
  db.exec('PRAGMA journal_mode = DELETE');
  buildDictionary(db, words);
  db.exec('VACUUM');
} finally {
  db.close();
}

console.log(`Wrote ${words.length} entries to ${target}`);
