import { createContext, useContext } from 'react';

import type { ReadableDatabase, SearchMode } from './search';

export type Dictionary = {
  db: ReadableDatabase;
  mode: SearchMode;
};

export const DictionaryContext = createContext<Dictionary | null>(null);

/** The open dictionary database. Use inside `DictionaryProvider`. */
export function useDictionary(): Dictionary {
  const dictionary = useContext(DictionaryContext);
  if (!dictionary) throw new Error('useDictionary must be used inside a DictionaryProvider');
  return dictionary;
}
