import {
  entryKey,
  isVariant,
  type PracticeWord,
  type SourceWord,
} from '../../src/dictionary/schema.ts';

/** A reviewed pair in data/practice-words.json: English, part of speech, Amharic, level. */
export type PracticeRow = [english: string, partOfSpeech: string, amharic: string, level: string];

export const toPracticeWord = ([
  english,
  partOfSpeech,
  amharic,
  level,
]: PracticeRow): PracticeWord => ({
  english,
  partOfSpeech,
  amharic,
  level,
});

/** Replaces wrong meanings in the open data. `null` removes an entry. */
export function correctWords(
  words: readonly SourceWord[],
  corrections: Readonly<Record<string, string[] | null>>,
): SourceWord[] {
  const unused = new Set(Object.keys(corrections));
  const result = words.flatMap((word) => {
    const key = entryKey(word);
    unused.delete(key);
    const english = corrections[key];
    if (english === null) return [];
    return [english ? { ...word, english } : word];
  });
  if (unused.size > 0) throw new Error(`Corrections for unknown words: ${[...unused].join(', ')}`);
  return result;
}

/**
 * Makes sure both sides of every practice word are in the dictionary and
 * translate each other. Missing Amharic words are added.
 */
export function addPracticeWords(
  words: readonly SourceWord[],
  practice: readonly PracticeWord[],
  source: string,
): SourceWord[] {
  const result = words.map((word) => ({ ...word }));
  const bySpelling = new Map<string, SourceWord[]>();
  for (const word of result) {
    const id = `${word.amharic}|${word.partOfSpeech}`;
    bySpelling.set(id, [...(bySpelling.get(id) ?? []), word]);
  }
  for (const { english, partOfSpeech, amharic } of practice) {
    const gloss = partOfSpeech === 'verb' ? `to ${english}` : english;
    const id = `${amharic}|${partOfSpeech}`;
    const known = bySpelling.get(id) ?? [];
    const states = (word: SourceWord) =>
      !isVariant(word) &&
      word.english.some((text) => meaningsOf(text).includes(english.toLowerCase()));
    if (known.some(states)) continue;
    if (known.length === 0) {
      const added = { amharic, partOfSpeech, transliterations: [], english: [gloss], source };
      result.push(added);
      bySpelling.set(id, [added]);
    } else if (isVariant(known[0])) {
      // A common spelling that the source only points away from.
      known[0].english = [gloss, ...known[0].english];
    } else {
      known[0].english = [...known[0].english, gloss];
    }
  }
  return result;
}

const meaningsOf = (gloss: string) =>
  gloss
    .replace(/\([^)]*\)/g, ' ')
    .split(/[,;/]/)
    .map((part) =>
      part
        .trim()
        .replace(/^(to|an?|the)\s+/i, '')
        .toLowerCase(),
    );
