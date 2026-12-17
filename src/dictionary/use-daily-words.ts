import { useEffect, useMemo, useState } from 'react';

import { useDictionary } from './context';
import { englishDetails, type EnglishDetails } from './english';
import { addDays, DAILY_WORDS, pickForDay } from './featured';
import { entriesByKey, type Entry } from './search';

export type DailyPair = { english: EnglishDetails; amharic: Entry };

/** Yesterday's and today's words, or null until they are loaded. */
export function useDailyWords(today: Date): { yesterday: DailyPair; today: DailyPair } | null {
  const { db } = useDictionary();
  const [pairs, setPairs] = useState<{ yesterday: DailyPair; today: DailyPair } | null>(null);
  const keys = useMemo(
    () => [pickForDay(DAILY_WORDS, addDays(today, -1)), pickForDay(DAILY_WORDS, today)],
    [today],
  );

  useEffect(() => {
    let active = true;
    Promise.all(
      keys.map(async ({ en, am }): Promise<DailyPair | null> => {
        const [english, [amharic]] = await Promise.all([
          englishDetails(db, en),
          entriesByKey(db, [am]),
        ]);
        return english && amharic ? { english, amharic } : null;
      }),
    ).then(
      ([before, now]) => {
        if (active && before && now) setPairs({ yesterday: before, today: now });
      },
      // The home screen still works without these words.
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [db, keys]);

  return pairs;
}
