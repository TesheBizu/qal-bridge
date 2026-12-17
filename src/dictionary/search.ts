import { similarTerms, toVocabulary, type Term, type TermKind, type VocabularyWord } from './fuzzy';
import { foldText, hasFidel, tokenize } from './normalize';

export type Entry = {
  id: number;
  key: string;
  amharic: string;
  /** Everyday Latin spelling, e.g. tsehay. */
  transliteration: string;
  /** Up to three meanings, the ones that match the query first. */
  english: string;
  partOfSpeech: string;
};

/**
 * `fts` uses the FTS5 index. `prefix` uses the plain `terms` table, for
 * SQLite builds without FTS5, such as the default web (wasm) build.
 */
export type SearchMode = 'fts' | 'prefix';

/**
 * Which side of the dictionary to look in. `am-en` reads the query as
 * Amharic, in Ge'ez or Latin letters; `en-am` reads it as English. `both`
 * does not guess, because words like "bet" and "sew" are valid in each.
 */
export type Direction = 'both' | 'am-en' | 'en-am';

export type BindValue = string | number | null;

/** The read-only subset of an expo-sqlite database that search needs. */
export type ReadableDatabase = {
  getAllAsync<T>(source: string, params: BindValue[]): Promise<T[]>;
  getFirstAsync<T>(source: string, params: BindValue[]): Promise<T | null>;
};

export type SearchOptions = {
  mode: SearchMode;
  direction?: Direction;
  limit?: number;
};

export type SearchResult = {
  /** Entries that contain what was typed. */
  matches: Entry[];
  /** Entries close to what was typed, when `matches` has no clear answer. */
  similar: Entry[];
};

export const DEFAULT_LIMIT = 50;
export const SIMILAR_LIMIT = 8;
const SHOWN_SENSES = 3;
/** Guesses this much worse than the nearest one are noise. */
const SIMILAR_SPREAD = 0.25;

/** Sorts after every real character, so `term < prefix + MAX_CHAR` bounds a prefix range. */
export const MAX_CHAR = '\u{10FFFF}';
/** Joins an entry's senses in one column; never appears in a gloss. */
const SENSE_SEPARATOR = '\u001F';

const KINDS: Record<Direction, readonly TermKind[]> = {
  both: ['am', 'la', 'en'],
  'am-en': ['am', 'la'],
  'en-am': ['en'],
};

const FTS_COLUMNS: Record<Direction, string> = {
  both: '{amharic_key latin_key english_key}',
  'am-en': '{amharic_key latin_key}',
  'en-am': '{english_key}',
};

const ENTRY_COLUMNS = `e.id, e.key, e.amharic, e.transliteration, e.part_of_speech AS partOfSpeech,
  (SELECT group_concat(gloss, char(31)) FROM
    (SELECT gloss FROM senses WHERE entry_id = e.id ORDER BY position)) AS senses`;

type EntryRow = Omit<Entry, 'english'> & { senses: string | null };

const IS_HEADWORD = `instr('|' || e.headwords || '|', '|' || ?1 || '|')`;
const IS_MEANING = `instr('|' || e.meanings || '|', '|' || ?1 || '|')`;
const WHOLE_WORD = `(${IS_HEADWORD} > 0 OR ${IS_MEANING} > 0)`;

/**
 * Ranks whole-headword matches first (the query is the word, one of its
 * spellings, or one of its meanings, earlier meanings before later ones),
 * then entries containing the query as a whole word, then prefix-only
 * matches, shorter words first.
 */
const MATCH_ORDER = `CASE
    WHEN ${WHOLE_WORD} THEN 0
    WHEN instr(' ' || e.latin_key || ' ', ' ' || ?1 || ' ') > 0
      OR instr(' ' || e.english_key || ' ', ' ' || ?1 || ' ') > 0
      OR instr(' ' || e.amharic_key || ' ', ' ' || ?1 || ' ') > 0 THEN 1
    ELSE 2
  END, e.is_variant, ${IS_MEANING}, length(e.amharic)`;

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
export function toFtsQuery(tokens: readonly string[], direction: Direction = 'both'): string {
  const words = tokens.map((token) => `"${token.replaceAll('"', '""')}"*`).join(' ');
  return `${FTS_COLUMNS[direction]} : (${words})`;
}

/** True when a word of `text` starts with one of the (folded) tokens. */
export function matchesTokens(text: string, tokens: readonly string[]): boolean {
  return tokenize(text).some((word) => tokens.some((token) => word.startsWith(token)));
}

/** Up to three meanings, those matching the query first, so a match is never hidden. */
export function summarize(senses: readonly string[], tokens: readonly string[]): string {
  const visible = senses.slice(0, SHOWN_SENSES);
  if (visible.some((sense) => matchesTokens(sense, tokens))) return visible.join('; ');
  const matching = senses.filter((sense) => matchesTokens(sense, tokens));
  return [...new Set([...matching, ...senses])].slice(0, SHOWN_SENSES).join('; ');
}

function toEntry({ senses, ...row }: EntryRow, tokens: readonly string[] = []): Entry {
  return { ...row, english: summarize(senses?.split(SENSE_SEPARATOR) ?? [], tokens) };
}

/** Searches Amharic, transliteration and English, matching word prefixes. */
export async function searchEntries(
  db: ReadableDatabase,
  query: string,
  { mode, direction = 'both', limit = DEFAULT_LIMIT }: SearchOptions,
): Promise<Entry[]> {
  const tokens = tokenize(query);
  if (tokens.length === 0) return [];
  const exact = tokens.join(' ');

  if (mode === 'fts') {
    const rows = await db.getAllAsync<EntryRow>(
      `SELECT ${ENTRY_COLUMNS}
       FROM entries_fts
       JOIN entries e ON e.id = entries_fts.rowid
       WHERE entries_fts MATCH ?2
       ORDER BY ${MATCH_ORDER}, bm25(entries_fts), e.id
       LIMIT ?3`,
      [exact, toFtsQuery(tokens, direction), limit],
    );
    return rows.map((row) => toEntry(row, tokens));
  }

  // Every token must prefix-match some term of the entry.
  const kinds = kindList(direction);
  const params: BindValue[] = [exact];
  const conditions = tokens.map((token) => {
    params.push(token, token + MAX_CHAR);
    const lower = params.length - 1;
    return `e.id IN (SELECT entry_id FROM terms
      WHERE term >= ?${lower} AND term < ?${lower + 1} AND kind IN (${kinds}))`;
  });
  params.push(limit);
  const rows = await db.getAllAsync<EntryRow>(
    `SELECT ${ENTRY_COLUMNS}
     FROM entries e
     WHERE ${conditions.join(' AND ')}
     ORDER BY ${MATCH_ORDER}, e.id
     LIMIT ?${params.length}`,
    params,
  );
  return rows.map((row) => toEntry(row, tokens));
}

/** Kinds as SQL literals. They come from the constant above, never from input. */
function kindList(direction: Direction): string {
  return KINDS[direction].map((kind) => `'${kind}'`).join(', ');
}

/** The vocabulary never changes while the read-only database is open. */
const vocabularies = new WeakMap<ReadableDatabase, Promise<VocabularyWord[]>>();

function vocabularyOf(db: ReadableDatabase): Promise<VocabularyWord[]> {
  let vocabulary = vocabularies.get(db);
  if (!vocabulary) {
    vocabulary = db
      .getAllAsync<Term>('SELECT DISTINCT term, kind FROM terms', [])
      .then(toVocabulary);
    vocabularies.set(db, vocabulary);
    // Let the next search try again if this read failed.
    vocabulary.catch(() => vocabularies.delete(db));
  }
  return vocabulary;
}

/**
 * Finds entries whose words are close to the typed ones, nearest first.
 * `within` is the largest distance a word may have.
 */
export async function similarEntries(
  db: ReadableDatabase,
  query: string,
  {
    direction = 'both',
    limit = SIMILAR_LIMIT,
    within = Infinity,
  }: Omit<SearchOptions, 'mode'> & { within?: number } = {},
): Promise<Entry[]> {
  const tokens = [...new Set(tokenize(query))];
  if (tokens.length === 0) return [];
  const vocabulary = await vocabularyOf(db);

  // For each entry that matches every token so far, the total distance.
  let totals = new Map<number, number>();
  for (const [index, token] of tokens.entries()) {
    const terms = similarTerms(token, vocabulary, KINDS[direction]).filter(
      ({ cost }) => cost <= within,
    );
    if (terms.length === 0) return [];
    const spellings = [...new Set(terms.map(({ term }) => term))];
    const rows = await db.getAllAsync<Term & { entry_id: number; whole: number; variant: number }>(
      `SELECT t.term, t.kind, t.entry_id,
              instr('|' || e.headwords || '|' || e.meanings || '|', '|' || t.term || '|') > 0 AS whole,
              e.is_variant AS variant
       FROM terms t JOIN entries e ON e.id = t.entry_id
       WHERE t.term IN (${spellings.map(() => '?').join(', ')})`,
      spellings,
    );
    const costs = new Map(terms.map(({ term, kind, cost }) => [`${kind}:${term}`, cost]));
    const nearest = new Map<number, number>();
    for (const row of rows) {
      const base = costs.get(`${row.kind}:${row.term}`);
      if (base === undefined) continue; // The same letters on the other side of the dictionary.
      // A word inside a longer phrase, or one that points elsewhere, is a weaker guess.
      const cost = base + (row.whole ? 0 : 0.75) + (row.variant ? 0.25 : 0);
      nearest.set(row.entry_id, Math.min(cost, nearest.get(row.entry_id) ?? Infinity));
    }
    const previous = totals;
    totals = new Map(
      [...nearest]
        .filter(([id]) => index === 0 || previous.has(id))
        .map(([id, cost]) => [id, cost + (previous.get(id) ?? 0)]),
    );
  }

  const best = Math.min(...totals.values());
  const ids = [...totals]
    .filter(([, total]) => total <= best + SIMILAR_SPREAD)
    .sort(([idA, a], [idB, b]) => a - b || idA - idB)
    .slice(0, limit)
    .map(([id]) => id);
  if (ids.length === 0) return [];
  const rows = await db.getAllAsync<EntryRow>(
    `SELECT ${ENTRY_COLUMNS} FROM entries e WHERE e.id IN (${ids.map(() => '?').join(', ')})`,
    ids,
  );
  return rows.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)).map((row) => toEntry(row));
}

/**
 * Close words to offer next to `matches`. Empty when the typed text is
 * already a word in the dictionary.
 */
export async function suggestEntries(
  db: ReadableDatabase,
  query: string,
  matches: readonly Entry[],
  direction: Direction = 'both',
): Promise<Entry[]> {
  const exact = tokenize(query).join(' ');
  const first = matches[0];
  if (first && (await isWholeWord(db, first.id, exact))) return [];

  // While the first letters are typed, nearly every word is "close".
  const tooShort = exact.length < (hasFidel(exact) ? 2 : 3);
  if (matches.length > 0 && tooShort) return [];

  const known = new Set(matches.map((entry) => entry.id));
  const close = await similarEntries(db, query, {
    direction,
    limit: SIMILAR_LIMIT + known.size,
  });
  return close.filter((entry) => !known.has(entry.id)).slice(0, SIMILAR_LIMIT);
}

/** Searches, and adds close words when nothing is a clear answer. */
export async function searchDictionary(
  db: ReadableDatabase,
  query: string,
  options: SearchOptions,
): Promise<SearchResult> {
  const matches = await searchEntries(db, query, options);
  return { matches, similar: await suggestEntries(db, query, matches, options.direction) };
}

async function isWholeWord(db: ReadableDatabase, id: number, exact: string): Promise<boolean> {
  const row = await db.getFirstAsync<{ whole: number }>(
    `SELECT ${WHOLE_WORD} AS whole FROM entries e WHERE e.id = ?2`,
    [exact, id],
  );
  return Boolean(row?.whole);
}

/** Looks entries up by their stable keys, in the order given. Unknown keys are skipped. */
export async function entriesByKey(
  db: ReadableDatabase,
  keys: readonly string[],
): Promise<Entry[]> {
  if (keys.length === 0) return [];
  const rows = await db.getAllAsync<EntryRow>(
    `SELECT ${ENTRY_COLUMNS} FROM entries e WHERE e.key IN (${keys.map(() => '?').join(', ')})`,
    [...keys],
  );
  return rows.sort((a, b) => keys.indexOf(a.key) - keys.indexOf(b.key)).map((row) => toEntry(row));
}

/** A page of all Amharic words in fidel order, without endings and other spellings. */
export async function browseAmharic(
  db: ReadableDatabase,
  offset: number,
  limit: number,
): Promise<Entry[]> {
  const rows = await db.getAllAsync<EntryRow>(
    `SELECT ${ENTRY_COLUMNS} FROM entries e
     WHERE e.is_variant = 0 AND e.part_of_speech NOT IN ('prefix', 'suffix')
     ORDER BY e.amharic, e.id LIMIT ? OFFSET ?`,
    [limit, offset],
  );
  return rows.map((row) => toEntry(row));
}

/** Splits text so the words that match the query can be emphasized. */
export function highlightParts(text: string, query: string): { text: string; match: boolean }[] {
  const tokens = tokenize(query);
  return text
    .split(/([\p{L}\p{N}\p{M}]+)/u)
    .filter((part) => part.length > 0)
    .map((part) => ({
      text: part,
      match: tokens.some((token) => foldText(part).startsWith(token)),
    }));
}
