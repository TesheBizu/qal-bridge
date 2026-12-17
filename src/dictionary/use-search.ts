import { useEffect, useState } from 'react';

import { useDictionary } from './context';
import { entriesNearMeaning, searchEnglish, suggestEnglish, type EnglishEntry } from './english';
import { searchEntries, suggestEntries, type Entry } from './search';
import type { Language, WordItem } from './use-browse';

export type SearchState = {
  /** Words that contain what was typed. */
  matches: WordItem[];
  /** Words close to what was typed, when `matches` has no clear answer. */
  similar: WordItem[];
  /** The search the results belong to, so the screen can tell stale from fresh. */
  resultsFor: { query: string; language: Language };
  /** False while close words are still being looked up. */
  complete: boolean;
  error: Error | null;
};

/** Waits for a short pause in typing before querying. */
export const SEARCH_DEBOUNCE_MS = 120;

const english = (entry: EnglishEntry): WordItem => ({ language: 'en', entry });
const amharic = (entry: Entry): WordItem => ({ language: 'am', entry });

/**
 * Searches the dictionary as the query changes, ignoring out-of-date answers.
 * Either language can be typed; `language` is the one shown on top. Matches
 * arrive first; the slower search for close words follows.
 */
export function useSearch(query: string, language: Language): SearchState {
  const { db, mode } = useDictionary();
  const [state, setState] = useState<SearchState>({
    matches: [],
    similar: [],
    resultsFor: { query: '', language },
    complete: true,
    error: null,
  });

  useEffect(() => {
    let active = true;
    const resultsFor = { query, language };

    async function search() {
      const show = (matches: WordItem[], similar: WordItem[], complete: boolean) => {
        if (active) setState({ matches, similar, resultsFor, complete, error: null });
      };
      try {
        if (language === 'en') {
          const found = await searchEnglish(db, query, { mode });
          show(found.map(english), [], false);
          if (!active) return;
          const close = await suggestEnglish(db, query, found);
          show(found.map(english), close.map(english), true);
        } else {
          const found = await searchEntries(db, query, { mode });
          show(found.map(amharic), [], false);
          if (!active) return;
          const near = found.length > 0 ? [] : await entriesNearMeaning(db, query);
          const close = near.length > 0 ? near : await suggestEntries(db, query, found);
          show(found.map(amharic), close.map(amharic), true);
        }
      } catch (error) {
        if (!active) return;
        setState({
          matches: [],
          similar: [],
          resultsFor,
          complete: true,
          error: error instanceof Error ? error : new Error(String(error)),
        });
      }
    }

    const timer = setTimeout(search, SEARCH_DEBOUNCE_MS);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [db, mode, query, language]);

  return state;
}
