import { distance, soundForm } from './fuzzy';
import { tokenize } from './normalize';
import type { EnglishRelationType } from './english-words';
import {
  entriesByKey,
  MAX_CHAR,
  searchEntries,
  similarEntries,
  type BindValue,
  type Entry,
  type ReadableDatabase,
  type SearchMode,
} from './search';

/** An English word with its Amharic translations, for lists. */
export type EnglishEntry = {
  id: number;
  key: string;
  word: string;
  partOfSpeech: string;
  /** Pronunciation in IPA, without slashes. May be empty. */
  ipa: string;
  /** Up to three translations, best first, as "ቤት፣ መኖሪያ". Empty when there is none. */
  amharic: string;
};

export type EnglishDetails = EnglishEntry & {
  definitions: { definition: string; example: string }[];
  relations: { type: EnglishRelationType; word: string; key: string }[];
  /** For a word without a translation: synonyms that have one. */
  nearest: EnglishEntry[];
  translations: Entry[];
  /** Amharic example sentences whose translation uses the word. */
  sentences: { amharic: string; english: string }[];
};

const SHOWN_TRANSLATIONS = 3;

const ENGLISH_COLUMNS = `w.id, w.key, w.word, w.part_of_speech AS partOfSpeech, w.ipa,
  coalesce((SELECT group_concat(amharic, '፣ ') FROM
    (SELECT DISTINCT e.amharic FROM english_translations t JOIN entries e ON e.id = t.entry_id
     WHERE t.word_id = w.id ORDER BY t.position LIMIT ${SHOWN_TRANSLATIONS})), '') AS amharic`;

/** English words that contain every typed word, whole matches first. */
async function matchingWords(
  db: ReadableDatabase,
  tokens: readonly string[],
  limit: number,
): Promise<(EnglishEntry & { exact: number })[]> {
  const params: BindValue[] = [tokens.join(' ')];
  const conditions = tokens.map((token) => {
    params.push(token, token + MAX_CHAR);
    return `w.id IN (SELECT word_id FROM english_terms
      WHERE term >= ?${params.length - 1} AND term < ?${params.length})`;
  });
  params.push(limit);
  return db.getAllAsync<EnglishEntry & { exact: number }>(
    `SELECT ${ENGLISH_COLUMNS}, w.folded = ?1 AS exact
     FROM english_words w
     WHERE ${conditions.join(' AND ')} AND (w.translated = 1 OR w.folded = ?1)
     ORDER BY w.folded = ?1 DESC, instr(w.folded, ?1) = 1 DESC, length(w.folded), w.id
     LIMIT ?${params.length}`,
    params,
  );
}

type Linked = EnglishEntry & { entryId: number; position: number };

/** The English words of Amharic entries, by entry id, main meaning first. */
async function wordsOfEntries(
  db: ReadableDatabase,
  entryIds: readonly number[],
): Promise<Map<number, Linked[]>> {
  const byEntry = new Map<number, Linked[]>();
  if (entryIds.length === 0) return byEntry;
  const rows = await db.getAllAsync<Linked>(
    `SELECT ${ENGLISH_COLUMNS}, l.entry_id AS entryId, l.position
     FROM english_translations l JOIN english_words w ON w.id = l.word_id
     WHERE l.entry_id IN (${entryIds.map(() => '?').join(', ')})`,
    [...entryIds],
  );
  for (const row of rows) byEntry.set(row.entryId, [...(byEntry.get(row.entryId) ?? []), row]);
  return byEntry;
}

/** Orders an entry's words as its own meanings are ordered. */
function inMeaningOrder(entry: Entry, words: readonly Linked[]): Linked[] {
  const meaning = ` ${tokenize(entry.english).join(' ')} `;
  const place = (word: Linked) => {
    const at = meaning.indexOf(` ${tokenize(word.word).join(' ')} `);
    return at < 0 ? Infinity : at;
  };
  return [...words].sort((a, b) => {
    const [x, y] = [place(a), place(b)];
    return x === y ? a.position - b.position : x - y;
  });
}

/**
 * Searches with the English word on top. Amharic queries work too, in Ge'ez
 * or Latin letters: they list the English words for the Amharic found.
 */
export async function searchEnglish(
  db: ReadableDatabase,
  query: string,
  { mode, limit = 50 }: { mode: SearchMode; limit?: number },
): Promise<EnglishEntry[]> {
  const tokens = tokenize(query);
  if (tokens.length === 0) return [];
  const typed = tokens.join(' ');
  const [direct, entries] = await Promise.all([
    matchingWords(db, tokens, limit),
    searchEntries(db, query, { mode, limit }),
  ]);
  const linked = await wordsOfEntries(
    db,
    entries.map((entry) => entry.id),
  );

  const isTyped = (entry: Entry) =>
    [entry.amharic, entry.transliteration].some((text) => tokenize(text).join(' ') === typed);
  const viaAmharic = (chosen: Entry[]) =>
    chosen.flatMap((entry) =>
      inMeaningOrder(entry, linked.get(entry.id) ?? []).slice(0, SHOWN_TRANSLATIONS),
    );
  const shown = new Set(direct.map((word) => word.id));
  const unique = new Map<number, EnglishEntry>();
  for (const word of [
    ...direct.filter((word) => word.exact),
    ...viaAmharic(entries.filter(isTyped)),
    ...direct,
    // Entries already listed under a word that matches need no second row.
    ...viaAmharic(
      entries.filter(
        (entry) => !isTyped(entry) && !linked.get(entry.id)?.some((word) => shown.has(word.id)),
      ),
    ),
  ]) {
    if (!unique.has(word.id)) unique.set(word.id, word);
  }
  return [...unique.values()].slice(0, limit);
}

/** English words for close spellings, e.g. "watr" → water. */
export async function suggestEnglish(
  db: ReadableDatabase,
  query: string,
  matches: readonly EnglishEntry[],
): Promise<EnglishEntry[]> {
  // With matches on screen, a guess is only noise.
  if (matches.length > 0) return [];
  // An English word was probably meant. Amharic in Latin letters ("selem") has
  // to be very close, or "sofa" would offer a word that sounds like it (ሰፊ).
  const meant = await similarEntries(db, query, { direction: 'en-am' });
  const entries = meant.length > 0 ? meant : await similarEntries(db, query, { within: 0.5 });
  const linked = await wordsOfEntries(
    db,
    entries.map((entry) => entry.id),
  );
  const codes = (text: string) =>
    [...soundForm(tokenize(text).join(' '))].map((char) => char.codePointAt(0) ?? 0);
  const typed = codes(query);
  const found = new Map<number, EnglishEntry>();
  for (const entry of entries) {
    // The typo may be in any of the meanings, so show the closest one.
    const words = inMeaningOrder(entry, linked.get(entry.id) ?? []);
    const costs = words.map((word) => distance(typed, codes(word.word), 3, true));
    const nearest = words[Math.max(0, costs.indexOf(Math.min(...costs)))];
    if (nearest && !found.has(nearest.id)) found.set(nearest.id, nearest);
  }
  return [...found.values()];
}

/**
 * Amharic for an English word the dictionary cannot translate, through its
 * synonyms: "dwelling" → ቤት. Better than a word that only looks similar.
 */
export async function entriesNearMeaning(db: ReadableDatabase, query: string): Promise<Entry[]> {
  const links = await db.getAllAsync<{ key: string }>(
    `SELECT DISTINCT e.key FROM english_words w
     JOIN english_relations r ON r.word_id = w.id AND r.type = 'synonym'
     JOIN english_translations t ON t.word_id = r.related_id AND t.position < 2
     JOIN entries e ON e.id = t.entry_id
     WHERE w.folded = ? AND w.translated = 0 LIMIT 8`,
    [tokenize(query).join(' ')],
  );
  return entriesByKey(
    db,
    links.map((link) => link.key),
  );
}

/** Looks English words up by their stable keys, in any order. */
export async function englishByKey(
  db: ReadableDatabase,
  keys: readonly string[],
): Promise<EnglishEntry[]> {
  if (keys.length === 0) return [];
  return db.getAllAsync<EnglishEntry>(
    `SELECT ${ENGLISH_COLUMNS} FROM english_words w WHERE w.key IN (${keys.map(() => '?').join(', ')})`,
    [...keys],
  );
}

/** A page of all English words from A to Z. `after` is the last id shown. */
export function browseEnglish(
  db: ReadableDatabase,
  after: number,
  limit: number,
): Promise<EnglishEntry[]> {
  return db.getAllAsync<EnglishEntry>(
    `SELECT ${ENGLISH_COLUMNS} FROM english_words w
     WHERE w.id > ? AND w.translated = 1 AND w.folded GLOB '[a-z]*'
       -- Long explanations are for search only.
       AND (w.word NOT LIKE '% % % %'
         OR EXISTS (SELECT 1 FROM english_definitions d WHERE d.word_id = w.id))
     ORDER BY w.id LIMIT ?`,
    [after, limit],
  );
}

const RELATIONS_SHOWN = 14;
const SENTENCES_SHOWN = 2;

export async function englishDetails(
  db: ReadableDatabase,
  key: string,
): Promise<EnglishDetails | null> {
  const word = await db.getFirstAsync<EnglishEntry>(
    `SELECT ${ENGLISH_COLUMNS} FROM english_words w WHERE w.key = ?`,
    [key],
  );
  if (!word) return null;
  const [definitions, relations, links, sentences] = await Promise.all([
    db.getAllAsync<{ definition: string; example: string }>(
      'SELECT definition, example FROM english_definitions WHERE word_id = ? ORDER BY position',
      [word.id],
    ),
    db.getAllAsync<EnglishDetails['relations'][number]>(
      `SELECT r.type, r.word, w.key FROM english_relations r
       JOIN english_words w ON w.id = r.related_id
       WHERE r.word_id = ? ORDER BY r.position LIMIT ${RELATIONS_SHOWN}`,
      [word.id],
    ),
    db.getAllAsync<{ key: string }>(
      `SELECT e.key FROM english_translations t JOIN entries e ON e.id = t.entry_id
       WHERE t.word_id = ? ORDER BY t.position`,
      [word.id],
    ),
    db.getAllAsync<EnglishDetails['sentences'][number]>(
      `SELECT DISTINCT x.amharic, x.english
       FROM english_translations t
       JOIN examples x ON x.entry_id = t.entry_id
       WHERE t.word_id = ?1 AND instr(' ' || lower(x.english), ' ' || lower(?2)) > 0
       ORDER BY length(x.english) LIMIT ${SENTENCES_SHOWN}`,
      [word.id, word.word],
    ),
  ]);
  const translations = await entriesByKey(
    db,
    links.map((link) => link.key),
  );
  const nearest =
    translations.length > 0
      ? []
      : (
          await englishByKey(
            db,
            relations.filter(({ type }) => type !== 'antonym').map((relation) => relation.key),
          )
        ).filter((item) => item.amharic !== '');
  return { ...word, definitions, relations, translations, sentences, nearest };
}

/** The first meanings of an Amharic entry that have an English definition. */
export async function englishOfEntry(
  db: ReadableDatabase,
  entry: Entry,
  limit: number,
): Promise<EnglishDetails[]> {
  const words = inMeaningOrder(entry, (await wordsOfEntries(db, [entry.id])).get(entry.id) ?? []);
  const details = await Promise.all(words.slice(0, 6).map((word) => englishDetails(db, word.key)));
  return details
    .filter((item): item is EnglishDetails => item !== null && item.definitions.length > 0)
    .slice(0, limit);
}
