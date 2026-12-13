import { useEffect, useState } from 'react';

import { useDictionary } from './context';
import { searchEntries, type Entry } from './search';

export type SearchState = {
  results: Entry[];
  /** The query `results` belong to, so the screen can tell stale from fresh. */
  resultsFor: string;
  error: Error | null;
};

/** Waits for a short pause in typing before querying. */
export const SEARCH_DEBOUNCE_MS = 120;

/** Searches the dictionary as the query changes, ignoring out-of-date answers. */
export function useSearch(query: string): SearchState {
  const { db, mode } = useDictionary();
  const [state, setState] = useState<SearchState>({ results: [], resultsFor: '', error: null });

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      searchEntries(db, query, mode).then(
        (results) => {
          if (active) setState({ results, resultsFor: query, error: null });
        },
        (error: unknown) => {
          if (active) {
            setState({
              results: [],
              resultsFor: query,
              error: error instanceof Error ? error : new Error(String(error)),
            });
          }
        },
      );
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [db, mode, query]);

  return state;
}
