import { useEffect, useState } from 'react';

import { useDictionary } from './context';
import { loadQuizWords, type QuizWord } from './quiz';

/** The words for practice, or null until they are loaded. */
export function useQuizWords(): QuizWord[] | null {
  const { db } = useDictionary();
  const [words, setWords] = useState<QuizWord[] | null>(null);

  useEffect(() => {
    let active = true;
    loadQuizWords(db).then(
      (loaded) => {
        if (active) setWords(loaded);
      },
      () => {
        if (active) setWords([]);
      },
    );
    return () => {
      active = false;
    };
  }, [db]);

  return words;
}
