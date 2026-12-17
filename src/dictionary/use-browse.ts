import { useCallback, useEffect, useRef, useState } from 'react';

import { useDictionary } from './context';
import { browseEnglish, type EnglishEntry } from './english';
import { browseAmharic, type Entry } from './search';

export type Language = 'en' | 'am';

/** A row of any word list: the language says which word goes on top. */
export type WordItem = { language: 'en'; entry: EnglishEntry } | { language: 'am'; entry: Entry };

const PAGE_SIZE = 40;

/** Every word of the dictionary in alphabetical order, loaded as the list is scrolled. */
export function useBrowse(language: Language): { items: WordItem[]; loadMore: () => void } {
  const { db } = useDictionary();
  const [list, setList] = useState<{ language: Language; items: WordItem[] }>({
    language,
    items: [],
  });
  const progress = useRef({ language, loading: false, done: false, count: 0, last: 0 });

  const loadMore = useCallback(() => {
    if (progress.current.language !== language) {
      progress.current = { language, loading: false, done: false, count: 0, last: 0 };
    }
    const state = progress.current;
    if (state.loading || state.done) return;
    state.loading = true;

    const page: Promise<WordItem[]> =
      language === 'en'
        ? browseEnglish(db, state.last, PAGE_SIZE).then((entries) =>
            entries.map((entry) => ({ language: 'en', entry })),
          )
        : browseAmharic(db, state.count, PAGE_SIZE).then((entries) =>
            entries.map((entry) => ({ language: 'am', entry })),
          );
    page.then(
      (items) => {
        state.loading = false;
        state.done = items.length < PAGE_SIZE;
        state.count += items.length;
        state.last = items.at(-1)?.entry.id ?? state.last;
        // The language may have changed while this page was read.
        if (progress.current !== state) return;
        setList((current) => ({
          language,
          items: current.language === language ? [...current.items, ...items] : items,
        }));
      },
      () => {
        state.loading = false;
      },
    );
  }, [db, language]);

  useEffect(loadMore, [loadMore]);

  return { items: list.language === language ? list.items : [], loadMore };
}
