import { englishOfEntry, type EnglishDetails } from './english';
import { RELATION_TYPES, type RelationType } from './relations';
import { entriesByKey, type Entry, type ReadableDatabase } from './search';

export type WordExample = { amharic: string; english: string };

export type WordDetails = Entry & {
  /** Every meaning, not only the few in `english`. */
  senses: string[];
  examples: WordExample[];
  /** Only the groups that have words, in display order. */
  relations: { type: RelationType; entries: Entry[] }[];
  /** The main meanings as English words, with definitions. */
  englishWords: EnglishDetails[];
};

const ENGLISH_WORDS_SHOWN = 2;

/** Everything the word page shows, or null for an unknown key. */
export async function wordDetails(db: ReadableDatabase, key: string): Promise<WordDetails | null> {
  const [entry] = await entriesByKey(db, [key]);
  if (!entry) return null;

  const [senses, examples, links, englishWords] = await Promise.all([
    db.getAllAsync<{ gloss: string }>(
      'SELECT gloss FROM senses WHERE entry_id = ? ORDER BY position',
      [entry.id],
    ),
    db.getAllAsync<WordExample>(
      'SELECT amharic, english FROM examples WHERE entry_id = ? ORDER BY id',
      [entry.id],
    ),
    db.getAllAsync<{ type: RelationType; key: string }>(
      `SELECT r.type, e.key FROM relations r JOIN entries e ON e.id = r.related_id
       WHERE r.entry_id = ? ORDER BY r.position`,
      [entry.id],
    ),
    englishOfEntry(db, entry, ENGLISH_WORDS_SHOWN),
  ]);

  const related = new Map(
    (
      await entriesByKey(
        db,
        links.map((link) => link.key),
      )
    ).map((item) => [item.key, item]),
  );
  return {
    ...entry,
    senses: senses.map((sense) => sense.gloss),
    examples,
    englishWords,
    relations: RELATION_TYPES.map((type) => ({
      type,
      entries: links
        .filter((link) => link.type === type)
        .flatMap((link) => related.get(link.key) ?? []),
    })).filter((group) => group.entries.length > 0),
  };
}
