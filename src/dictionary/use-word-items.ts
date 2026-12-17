import { useEffect, useState } from 'react';

import { useDictionary } from './context';
import { englishByKey } from './english';
import { entriesByKey, type ReadableDatabase } from './search';
import type { Language, WordItem } from './use-browse';

/** Points to a word by its stable key, for favorites and history. */
export type WordRef = { language: Language; key: string };

/** SQLite limits how many values one query can take. */
const CHUNK = 400;

/** Looks up words of both languages, in the order given. Unknown words are skipped. */
export async function wordItems(
  db: ReadableDatabase,
  refs: readonly WordRef[],
): Promise<WordItem[]> {
  const found = new Map<string, WordItem>();
  for (let start = 0; start < refs.length; start += CHUNK) {
    const chunk = refs.slice(start, start + CHUNK);
    const keysOf = (language: Language) =>
      chunk.filter((ref) => ref.language === language).map((ref) => ref.key);
    const [english, amharic] = await Promise.all([
      englishByKey(db, keysOf('en')),
      entriesByKey(db, keysOf('am')),
    ]);
    for (const entry of english) found.set(`en:${entry.key}`, { language: 'en', entry });
    for (const entry of amharic) found.set(`am:${entry.key}`, { language: 'am', entry });
  }
  return refs.flatMap((ref) => found.get(`${ref.language}:${ref.key}`) ?? []);
}

/** The words for `refs`, or null until they are loaded. `refs` must keep its identity. */
export function useWordItems(refs: readonly WordRef[]): WordItem[] | null {
  const { db } = useDictionary();
  const [items, setItems] = useState<WordItem[] | null>(null);

  useEffect(() => {
    let active = true;
    wordItems(db, refs).then(
      (found) => {
        if (active) setItems(found);
      },
      () => {
        if (active) setItems([]);
      },
    );
    return () => {
      active = false;
    };
  }, [db, refs]);

  return items;
}
