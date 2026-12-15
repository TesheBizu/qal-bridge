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
  sources: { id: string; name: string; url: string; license: string }[];
};

/** Size and credits of the bundled dictionary, for the Settings screen. */
export function useDictionaryInfo(): DictionaryInfo | null {
  const { db } = useDictionary();
  const [info, setInfo] = useState<DictionaryInfo | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      db.getFirstAsync<{ entries: number }>('SELECT count(*) AS entries FROM entries', []),
      db.getAllAsync<DictionaryInfo['sources'][number]>(
        'SELECT id, name, url, license FROM sources ORDER BY id DESC',
        [],
      ),
    ]).then(
      ([count, sources]) => {
        if (active) setInfo({ entries: count?.entries ?? 0, sources });
      },
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [db]);

  return info;
}
