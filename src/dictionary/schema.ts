/**
 * Schema of the bundled, read-only `dictionary.db`.
 *
 * `scripts/build-dictionary.ts` creates the file with `buildDictionary`, and
 * the tests build the same database in memory, so the app and its tests
 * always query the same tables. Like `normalize.ts`, this file must stay
 * runnable by Node directly.
 */
import { searchKey, tokenize } from './normalize.ts';
import { popularSpellings } from './transliterate.ts';
import { DICTIONARY_VERSION } from './version.ts';

export { DICTIONARY_VERSION };

/** Where a word or example came from, kept for attribution. */
export type Source = {
  id: string;
  name: string;
  url: string;
  license: string;
  licenseUrl: string;
};

export type Example = {
  amharic: string;
  english: string;
  /** A `Source.id`. */
  source: string;
};

export type SourceWord = {
  /** Headword in Ge'ez script, e.g. ሰላም. */
  amharic: string;
  /**
   * Latin spellings; the first is shown. All are searchable, together with
   * the common spellings generated from the Ge'ez (see `transliterate.ts`).
   */
  transliterations: string[];
  /** English meanings, one per sense, most common first. */
  english: string[];
  partOfSpeech: string;
  /** A `Source.id`. */
  source: string;
  /** Tells apart words with the same spelling and part of speech (homographs). */
  homograph?: number;
  examples?: Example[];
};

/** The subset of a synchronous SQLite connection the build needs. */
export type WritableDatabase = {
  exec(sql: string): void;
  prepare(sql: string): { run(...params: (string | number | null)[]): unknown };
};

/** How many senses the one-line summary in search results shows. */
export const SUMMARY_SENSES = 3;

export const SCHEMA_SQL = `
CREATE TABLE sources (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  license TEXT NOT NULL,
  license_url TEXT NOT NULL
) WITHOUT ROWID;

CREATE TABLE entries (
  id INTEGER PRIMARY KEY,
  -- Stable across rebuilds (unlike id), for favorites and history in user.db.
  key TEXT NOT NULL UNIQUE,
  amharic TEXT NOT NULL,
  transliteration TEXT NOT NULL,
  -- The first few senses, for one-line search results.
  english TEXT NOT NULL,
  part_of_speech TEXT NOT NULL,
  source_id TEXT NOT NULL REFERENCES sources (id),
  amharic_key TEXT NOT NULL,
  latin_key TEXT NOT NULL,
  english_key TEXT NOT NULL,
  -- "|"-separated folded forms of the whole word, each spelling and each
  -- meaning, so search can rank a whole-word match first.
  headwords TEXT NOT NULL
);

CREATE TABLE senses (
  entry_id INTEGER NOT NULL REFERENCES entries (id),
  position INTEGER NOT NULL,
  gloss TEXT NOT NULL,
  PRIMARY KEY (entry_id, position)
) WITHOUT ROWID;

CREATE TABLE examples (
  id INTEGER PRIMARY KEY,
  entry_id INTEGER NOT NULL REFERENCES entries (id),
  amharic TEXT NOT NULL,
  english TEXT NOT NULL,
  source_id TEXT NOT NULL REFERENCES sources (id)
);
CREATE INDEX examples_entry ON examples (entry_id);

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

/** Drops "(...)" asides, so a gloss like "child (of unspecified gender)" is indexed as "child". */
export function glossCore(gloss: string): string {
  const core = gloss.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ');
  return core.trim() || gloss;
}

/** A stable identifier for an entry, e.g. "ሰው|noun" or "ሰው|noun|2". */
export function entryKey(word: SourceWord): string {
  const parts = [word.amharic, word.partOfSpeech];
  if (word.homograph && word.homograph > 1) parts.push(String(word.homograph));
  return parts.join('|');
}

/** Creates the schema in an empty database and fills it with `words`. */
export function buildDictionary(
  db: WritableDatabase,
  words: readonly SourceWord[],
  sources: readonly Source[],
): void {
  db.exec(SCHEMA_SQL);
  const insertSource = db.prepare(
    'INSERT INTO sources (id, name, url, license, license_url) VALUES (?, ?, ?, ?, ?)',
  );
  const insertEntry = db.prepare(
    `INSERT INTO entries (id, key, amharic, transliteration, english, part_of_speech, source_id,
       amharic_key, latin_key, english_key, headwords)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const insertSense = db.prepare('INSERT INTO senses (entry_id, position, gloss) VALUES (?, ?, ?)');
  const insertExample = db.prepare(
    'INSERT INTO examples (entry_id, amharic, english, source_id) VALUES (?, ?, ?, ?)',
  );
  const insertTerm = db.prepare('INSERT OR IGNORE INTO terms (term, entry_id) VALUES (?, ?)');

  db.exec('BEGIN');
  for (const source of sources) {
    insertSource.run(source.id, source.name, source.url, source.license, source.licenseUrl);
  }
  words.forEach((word, index) => {
    const id = index + 1;
    const latin = [...word.transliterations, ...popularSpellings(word.amharic)];
    const englishCores = word.english.map(glossCore);
    const headwords = [
      ...new Set(
        [word.amharic, ...latin, ...englishCores]
          .map((text) => tokenize(text).join(' '))
          .filter((text) => text.length > 0),
      ),
    ].join('|');
    insertEntry.run(
      id,
      entryKey(word),
      word.amharic,
      word.transliterations[0] ?? latin[0] ?? '',
      word.english.slice(0, SUMMARY_SENSES).join('; '),
      word.partOfSpeech,
      word.source,
      searchKey(word.amharic),
      searchKey(...latin),
      searchKey(...englishCores),
      headwords,
    );
    word.english.forEach((gloss, position) => insertSense.run(id, position, gloss));
    for (const example of word.examples ?? []) {
      insertExample.run(id, example.amharic, example.english, example.source);
    }
    const terms = new Set([word.amharic, ...latin, ...englishCores].flatMap(tokenize));
    for (const term of terms) insertTerm.run(term, id);
  });
  db.exec(`INSERT INTO entries_fts (entries_fts) VALUES ('rebuild')`);
  db.exec('COMMIT');
  db.exec(`PRAGMA user_version = ${DICTIONARY_VERSION}`);
}
