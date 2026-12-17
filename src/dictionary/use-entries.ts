import { useEffect, useState } from 'react';

import { useDictionary } from './context';
import { entriesByKey, type Entry } from './search';

/** Loads entries by key. `keys` must be a constant, or the query repeats on every render. */
export function useEntries(keys: readonly string[]): Entry[] {
  const { db } = useDictionary();
  const [entries, setEntries] = useState<Entry[]>([]);

  useEffect(() => {
    let active = true;
    entriesByKey(db, keys).then(
      (found) => {
        if (active) setEntries(found);
      },
      // The home screen still works without these words.
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [db, keys]);

  return entries;
}

export type DictionaryInfo = {
  entries: number;
  englishWords: number;
  sources: { id: string; name: string; url: string; license: string; notice: string }[];
};

/** Size and credits of the bundled dictionary, for the Settings screen. */
export function useDictionaryInfo(): DictionaryInfo | null {
  const { db } = useDictionary();
  const [info, setInfo] = useState<DictionaryInfo | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      db.getFirstAsync<{ entries: number }>('SELECT count(*) AS entries FROM entries', []),
      db.getFirstAsync<{ words: number }>(
        'SELECT count(*) AS words FROM english_words WHERE translated = 1',
        [],
      ),
      db.getAllAsync<DictionaryInfo['sources'][number]>(
        'SELECT id, name, url, license, notice FROM sources ORDER BY id DESC',
        [],
      ),
    ]).then(
      ([count, english, sources]) => {
        if (active)
          setInfo({ entries: count?.entries ?? 0, englishWords: english?.words ?? 0, sources });
      },
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [db]);

  return info;
}
