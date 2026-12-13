/**
 * Schema of the bundled, read-only `dictionary.db`.
 *
 * `scripts/build-dictionary.ts` creates the file with `buildDictionary`, and
 * the tests build the same database in memory, so the app and its tests
 * always query the same tables. Like `normalize.ts`, this file must stay
 * runnable by Node directly.
 */
import { searchKey, tokenize } from './normalize.ts';
import { DICTIONARY_VERSION } from './version.ts';

export { DICTIONARY_VERSION };

export type SourceWord = {
  /** Headword in Ge'ez script, e.g. ሰላም. */
  amharic: string;
  /** Latin spellings; the first is shown, all of them are searchable. */
  transliterations: string[];
  /** English meanings; the first is the main gloss. */
  english: string[];
  partOfSpeech: string;
};

/** The subset of a synchronous SQLite connection the build needs. */
export type WritableDatabase = {
  exec(sql: string): void;
  prepare(sql: string): { run(...params: (string | number | null)[]): unknown };
};

export const SCHEMA_SQL = `
CREATE TABLE entries (
  id INTEGER PRIMARY KEY,
  amharic TEXT NOT NULL,
  transliteration TEXT NOT NULL,
  english TEXT NOT NULL,
  part_of_speech TEXT NOT NULL,
  amharic_key TEXT NOT NULL,
  latin_key TEXT NOT NULL,
  english_key TEXT NOT NULL
);

-- Full-text index over the folded keys. Prefix indexes keep "se*" fast.
CREATE VIRTUAL TABLE entries_fts USING fts5(
  amharic_key,
  latin_key,
  english_key,
  content = 'entries',
  content_rowid = 'id',
  tokenize = 'unicode61 remove_diacritics 2',
  prefix = '1 2 3'
);

-- One row per searchable word, for builds of SQLite without FTS5
-- (the default web build). A range scan on the primary key does prefix search.
CREATE TABLE terms (
  term TEXT NOT NULL,
  entry_id INTEGER NOT NULL REFERENCES entries (id),
  PRIMARY KEY (term, entry_id)
) WITHOUT ROWID;
`;

/** Creates the schema in an empty database and fills it with `words`. */
export function buildDictionary(db: WritableDatabase, words: readonly SourceWord[]): void {
  db.exec(SCHEMA_SQL);
  const insertEntry = db.prepare(
    `INSERT INTO entries
       (id, amharic, transliteration, english, part_of_speech, amharic_key, latin_key, english_key)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const insertTerm = db.prepare('INSERT OR IGNORE INTO terms (term, entry_id) VALUES (?, ?)');

  db.exec('BEGIN');
  words.forEach((word, index) => {
    const id = index + 1;
    insertEntry.run(
      id,
      word.amharic,
      word.transliterations[0] ?? '',
      word.english.join('; '),
      word.partOfSpeech,
      searchKey(word.amharic),
      searchKey(...word.transliterations),
      searchKey(...word.english),
    );
    const terms = new Set(
      [word.amharic, ...word.transliterations, ...word.english].flatMap(tokenize),
    );
    for (const term of terms) insertTerm.run(term, id);
  });
  db.exec(`INSERT INTO entries_fts (entries_fts) VALUES ('rebuild')`);
  db.exec('COMMIT');
  db.exec(`PRAGMA user_version = ${DICTIONARY_VERSION}`);
}
