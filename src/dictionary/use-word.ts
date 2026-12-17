import { useEffect, useState } from 'react';

import { useDictionary } from './context';
import { englishDetails, type EnglishDetails } from './english';
import type { ReadableDatabase } from './search';
import { wordDetails, type WordDetails } from './word';

export type WordState<T> =
  { status: 'loading' } | { status: 'found'; word: T } | { status: 'missing' };

/** Loads one Amharic entry with all its details. */
export function useWord(key: string): WordState<WordDetails> {
  return useDetails(key, wordDetails);
}

/** Loads one English word with all its details. */
export function useEnglishWord(key: string): WordState<EnglishDetails> {
  return useDetails(key, englishDetails);
}

function useDetails<T>(
  key: string,
  load: (db: ReadableDatabase, key: string) => Promise<T | null>,
): WordState<T> {
  const { db } = useDictionary();
  const [state, setState] = useState<WordState<T> & { key?: string }>({ status: 'loading' });

  useEffect(() => {
    let active = true;
    load(db, key).then(
      (word) => {
        if (active) setState(word ? { status: 'found', word, key } : { status: 'missing', key });
      },
      () => {
        if (active) setState({ status: 'missing', key });
      },
    );
    return () => {
      active = false;
    };
  }, [db, key, load]);

  // Never show the previous word under a new address.
  return state.key === key ? state : { status: 'loading' };
}
