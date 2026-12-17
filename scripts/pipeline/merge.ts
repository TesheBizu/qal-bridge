import { entryKey, type SourceWord } from '../../src/dictionary/schema.ts';

/**
 * Combines words from all sources into one sorted list. Entries with the
 * same key (spelling, part of speech, homograph) merge: senses, spellings
 * and examples are pooled in source order. Curated words only fill gaps.
 */
export function mergeWords(
  primary: readonly SourceWord[],
  curated: readonly SourceWord[],
): SourceWord[] {
  const byKey = new Map<string, SourceWord>();
  for (const word of primary) {
    const key = entryKey(word);
    const known = byKey.get(key);
    if (!known) {
      byKey.set(key, { ...word });
      continue;
    }
    byKey.set(key, {
      ...known,
      transliterations: [...new Set([...known.transliterations, ...word.transliterations])],
      english: [...new Set([...known.english, ...word.english])],
      examples: [...(known.examples ?? []), ...(word.examples ?? [])],
      relations: [...(known.relations ?? []), ...(word.relations ?? [])],
    });
  }
  for (const word of curated) {
    const key = entryKey(word);
    if (!byKey.has(key)) byKey.set(key, word);
  }
  return [...byKey.values()].sort(compareWords);
}

const collator = new Intl.Collator('am');

function compareWords(a: SourceWord, b: SourceWord): number {
  return (
    collator.compare(a.amharic, b.amharic) ||
    a.partOfSpeech.localeCompare(b.partOfSpeech) ||
    (a.homograph ?? 0) - (b.homograph ?? 0)
  );
}
