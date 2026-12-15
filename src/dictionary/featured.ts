/** Hand-picked words for the home screen, as stable entry keys. */

/** One of these is the word of the day, in turn. */
export const DAILY_WORDS: readonly string[] = [
  'ድልድይ|noun',
  'ፍቅር|noun',
  'ጨረቃ|noun',
  'ጓደኛ|noun',
  'ኮከብ|noun',
  'ቡና|noun',
  'ደስታ|noun',
  'ሰማይ|noun',
  'እውነት|noun',
  'አበባ|noun',
  'ሙዚቃ|noun',
  'ቃል|noun',
  'ዝናብ|noun',
  'ተራራ|noun',
  'መጽሐፍ|noun',
  'አንበሳ|noun',
  'ልብ|noun',
  'ሰላም|noun',
  'መንገድ|noun',
  'ባሕር|noun',
  'ታሪክ|noun',
  'ፀሐይ|noun',
  'ስም|noun',
  'ወንዝ|noun',
];

export type WordGroup = { title: string; keys: readonly string[] };

export const WORD_GROUPS: readonly WordGroup[] = [
  {
    title: 'People',
    keys: ['እናት|noun', 'አባት|noun', 'እህት|noun', 'ወንድም|noun', 'ልጅ|noun', 'ጓደኛ|noun'],
  },
  {
    title: 'At the table',
    keys: ['ቡና|noun', 'እንጀራ|noun', 'ዳቦ|noun', 'ወተት|noun', 'ማር|noun', 'ውሃ|noun'],
  },
  {
    title: 'Outdoors',
    keys: ['ፀሐይ|noun', 'ዝናብ|noun', 'ተራራ|noun', 'ወንዝ|noun', 'ዛፍ|noun', 'አበባ|noun'],
  },
];

/** Picks an item for a calendar day, so it changes at local midnight. */
export function pickForDay<T>(items: readonly T[], date: Date): T | undefined {
  const day = Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / (24 * 60 * 60 * 1000),
  );
  return items[day % items.length];
}

/** The first meaning without its aside, for small tiles: "river, stream; nature" → "river, stream". */
export function shortMeaning(english: string): string {
  return english
    .split(';')[0]
    .replace(/\s*\([^)]*\)/g, '')
    .trim();
}
