import { useEffect, useState } from 'react';

import { useDictionary } from './context';
import { searchEntries, suggestEntries, type Direction, type SearchResult } from './search';

export type SearchState = SearchResult & {
  /** The query the results belong to, so the screen can tell stale from fresh. */
  resultsFor: string;
  /** False while close words are still being looked up. */
  complete: boolean;
  error: Error | null;
};

const IDLE: SearchState = { matches: [], similar: [], resultsFor: '', complete: true, error: null };

/** Waits for a short pause in typing before querying. */
export const SEARCH_DEBOUNCE_MS = 120;

/**
 * Searches the dictionary as the query changes, ignoring out-of-date answers.
 * Matches arrive first; the slower search for close words follows.
 */
export function useSearch(query: string, direction: Direction = 'both'): SearchState {
  const { db, mode } = useDictionary();
  const [state, setState] = useState<SearchState>(IDLE);

  useEffect(() => {
    let active = true;

    async function search() {
      try {
        const matches = await searchEntries(db, query, { mode, direction });
        if (!active) return;
        setState({ matches, similar: [], resultsFor: query, complete: false, error: null });
        const similar = await suggestEntries(db, query, matches, direction);
        if (active) setState({ matches, similar, resultsFor: query, complete: true, error: null });
      } catch (error) {
        if (!active) return;
        setState({
          ...IDLE,
          resultsFor: query,
          error: error instanceof Error ? error : new Error(String(error)),
        });
      }
    }

    const timer = setTimeout(search, SEARCH_DEBOUNCE_MS);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [db, mode, query, direction]);

  return state;
}
