/**
 * Schema of the bundled, read-only `dictionary.db`.
 *
 * `scripts/build-dictionary.ts` creates the file with `buildDictionary`, and
 * the tests build the same database in memory, so the app and its tests
 * always query the same tables. Like `normalize.ts`, this file must stay
 * runnable by Node directly.
 */
import { searchKey, tokenize } from './normalize.ts';
import { popularSpellings, readableSpelling } from './transliterate.ts';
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
   * Latin spellings, scholarly ones included. The first is shown in its
   * everyday form (sälam → selam). All are searchable, together with the
   * common spellings generated from the Ge'ez (see `transliterate.ts`).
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
  -- Everyday spelling, e.g. tsehay.
  transliteration TEXT NOT NULL,
  -- Scholarly spelling as given by the source, e.g. ṣ́äḥay. May be empty.
  romanization TEXT NOT NULL,
  -- The first few senses, for one-line search results.
  english TEXT NOT NULL,
  part_of_speech TEXT NOT NULL,
  source_id TEXT NOT NULL REFERENCES sources (id),
  amharic_key TEXT NOT NULL,
  latin_key TEXT NOT NULL,
  english_key TEXT NOT NULL,
  -- "|"-separated folded forms of the whole word (each spelling) and of each
  -- meaning in sense order, so search can rank whole-word matches first.
  headwords TEXT NOT NULL,
  meanings TEXT NOT NULL,
  -- 1 when the entry only points to another word ("alternative spelling of
  -- ..."), so search can list the main word first.
  is_variant INTEGER NOT NULL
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

-- One row per searchable word. Builds of SQLite without FTS5 (the default web
-- build) do prefix search with a range scan on the primary key, and typo
-- tolerance reads the vocabulary from here on every platform.
CREATE TABLE terms (
  term TEXT NOT NULL,
  -- 'am' Ge'ez, 'la' Latin spelling of the Amharic, 'en' English meaning.
  kind TEXT NOT NULL,
  entry_id INTEGER NOT NULL REFERENCES entries (id),
  PRIMARY KEY (term, kind, entry_id)
) WITHOUT ROWID;
`;

/** Drops "(...)" asides, so a gloss like "child (of unspecified gender)" is indexed as "child". */
export function glossCore(gloss: string): string {
  const core = gloss.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ');
  return core.trim() || gloss;
}

/**
 * The meanings a gloss states outright, for whole-word ranking:
 * "to work, labor" → "to work", "work", "labor".
 */
export function glossMeanings(gloss: string): string[] {
  return glossCore(gloss)
    .split(/[,;/]/)
    .map((part) => part.trim())
    .flatMap((part) => [part, part.replace(/^(to|an?|the)\s+/i, '')]);
}

/** A stable identifier for an entry, e.g. "ሰው|noun" or "ሰው|noun|2". */
export function entryKey(word: SourceWord): string {
  const parts = [word.amharic, word.partOfSpeech];
  if (word.homograph && word.homograph > 1) parts.push(String(word.homograph));
  return parts.join('|');
}

/** True for entries like "alternative spelling of ፀሐይ" or "plural of ማን". */
export function isVariant(word: SourceWord): boolean {
  return /^[\p{L} -]*\b(form|spelling|plural|singular|abbreviation) of [\u1200-\u139F]/u.test(
    word.english[0] ?? '',
  );
}

/** Folds each text as a whole and joins the distinct results with "|". */
function wholeForms(texts: readonly string[]): string {
  const forms = texts.map((text) => tokenize(text).join(' ')).filter((text) => text.length > 0);
  return [...new Set(forms)].join('|');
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
    `INSERT INTO entries (id, key, amharic, transliteration, romanization, english,
       part_of_speech, source_id, amharic_key, latin_key, english_key, headwords, meanings,
       is_variant)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const insertSense = db.prepare('INSERT INTO senses (entry_id, position, gloss) VALUES (?, ?, ?)');
  const insertExample = db.prepare(
    'INSERT INTO examples (entry_id, amharic, english, source_id) VALUES (?, ?, ?, ?)',
  );
  const insertTerm = db.prepare(
    'INSERT OR IGNORE INTO terms (term, kind, entry_id) VALUES (?, ?, ?)',
  );

  db.exec('BEGIN');
  for (const source of sources) {
    insertSource.run(source.id, source.name, source.url, source.license, source.licenseUrl);
  }
  words.forEach((word, index) => {
    const id = index + 1;
    const readable = word.transliterations.map(readableSpelling);
    const latin = [...readable, ...word.transliterations, ...popularSpellings(word.amharic)];
    const englishCores = word.english.map(glossCore);
    insertEntry.run(
      id,
      entryKey(word),
      word.amharic,
      latin[0] ?? '',
      word.transliterations[0] ?? '',
      word.english.slice(0, SUMMARY_SENSES).join('; '),
      word.partOfSpeech,
      word.source,
      searchKey(word.amharic),
      searchKey(...latin),
      searchKey(...englishCores),
      wholeForms([word.amharic, ...latin]),
      wholeForms(word.english.flatMap(glossMeanings)),
      isVariant(word) ? 1 : 0,
    );
    word.english.forEach((gloss, position) => insertSense.run(id, position, gloss));
    for (const example of word.examples ?? []) {
      insertExample.run(id, example.amharic, example.english, example.source);
    }
    for (const term of tokenize(word.amharic)) insertTerm.run(term, 'am', id);
    for (const term of latin.flatMap(tokenize)) insertTerm.run(term, 'la', id);
    for (const term of englishCores.flatMap(tokenize)) insertTerm.run(term, 'en', id);
  });
  db.exec(`INSERT INTO entries_fts (entries_fts) VALUES ('rebuild')`);
  db.exec('COMMIT');
  db.exec(`PRAGMA user_version = ${DICTIONARY_VERSION}`);
}
