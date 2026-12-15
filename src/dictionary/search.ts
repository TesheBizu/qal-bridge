import { tokenize } from './normalize';

export type Entry = {
  id: number;
  amharic: string;
  transliteration: string;
  english: string;
  partOfSpeech: string;
};

/**
 * `fts` uses the FTS5 index. `prefix` uses the plain `terms` table, for
 * SQLite builds without FTS5, such as the default web (wasm) build.
 */
export type SearchMode = 'fts' | 'prefix';

type BindValue = string | number | null;

/** The read-only subset of an expo-sqlite database that search needs. */
export type ReadableDatabase = {
  getAllAsync<T>(source: string, params: BindValue[]): Promise<T[]>;
  getFirstAsync<T>(source: string, params: BindValue[]): Promise<T | null>;
};

export const DEFAULT_LIMIT = 50;

/** Sorts after every real character, so `term < prefix + MAX_CHAR` bounds a prefix range. */
const MAX_CHAR = '\u{10FFFF}';

const ENTRY_COLUMNS = `e.id, e.amharic, e.transliteration, e.english, e.part_of_speech AS partOfSpeech`;

/**
 * Ranks whole-headword matches first (the query is the word, one of its
 * spellings, or one of its meanings), then entries containing the query as a
 * whole word, then prefix-only matches.
 */
const EXACT_MATCH_ORDER = `CASE
    WHEN instr('|' || e.headwords || '|', '|' || ?1 || '|') > 0 THEN 0
    WHEN instr(' ' || e.latin_key || ' ', ' ' || ?1 || ' ') > 0
      OR instr(' ' || e.english_key || ' ', ' ' || ?1 || ' ') > 0
      OR instr(' ' || e.amharic_key || ' ', ' ' || ?1 || ' ') > 0 THEN 1
    ELSE 2
  END`;

/** Whether this SQLite build includes FTS5. */
export async function detectSearchMode(db: ReadableDatabase): Promise<SearchMode> {
  try {
    const row = await db.getFirstAsync<{ fts5: number }>(
      `SELECT sqlite_compileoption_used('ENABLE_FTS5') AS fts5`,
      [],
    );
    return row?.fts5 ? 'fts' : 'prefix';
  } catch {
    return 'prefix';
  }
}

/**
 * Builds an FTS5 query that matches entries containing every typed word,
 * each as a prefix. Tokens are quoted, so FTS5 syntax in the input is inert.
 */
export function toFtsQuery(tokens: readonly string[]): string {
  return tokens.map((token) => `"${token.replaceAll('"', '""')}"*`).join(' ');
}

/** Searches Amharic, transliteration and English at once, matching word prefixes. */
export async function searchEntries(
  db: ReadableDatabase,
  query: string,
  mode: SearchMode,
  limit = DEFAULT_LIMIT,
): Promise<Entry[]> {
  const tokens = tokenize(query);
  if (tokens.length === 0) return [];
  const exact = tokens.join(' ');

  if (mode === 'fts') {
    return db.getAllAsync<Entry>(
      `SELECT ${ENTRY_COLUMNS}
       FROM entries_fts
       JOIN entries e ON e.id = entries_fts.rowid
       WHERE entries_fts MATCH ?2
       ORDER BY ${EXACT_MATCH_ORDER}, bm25(entries_fts), e.id
       LIMIT ?3`,
      [exact, toFtsQuery(tokens), limit],
    );
  }

  // Every token must prefix-match some term of the entry.
  const params: BindValue[] = [exact];
  const conditions = tokens.map((token) => {
    params.push(token, token + MAX_CHAR);
    const lower = params.length - 1;
    return `e.id IN (SELECT entry_id FROM terms WHERE term >= ?${lower} AND term < ?${lower + 1})`;
  });
  params.push(limit);
  return db.getAllAsync<Entry>(
    `SELECT ${ENTRY_COLUMNS}
     FROM entries e
     WHERE ${conditions.join(' AND ')}
     ORDER BY ${EXACT_MATCH_ORDER}, e.id
     LIMIT ?${params.length}`,
    params,
  );
}
