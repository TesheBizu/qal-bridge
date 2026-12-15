/**
 * Picks example sentences for words from Google SMOL's English–Amharic
 * sentence pairs. A sentence is an example for a word when it contains the
 * word exactly (after folding), so inflected forms do not count yet.
 */
import { tokenize } from '../../src/dictionary/normalize.ts';
import type { Example, SourceWord } from '../../src/dictionary/schema.ts';

export type SmolPair = { src?: string; trg?: string; sl?: string; tl?: string };

export const MAX_SMOL_EXAMPLE_LENGTH = 160;
export const MAX_SMOL_EXAMPLES_PER_WORD = 2;

/** Returns `words` with up to two SMOL examples added to each matching single-word entry. */
export function addSmolExamples(
  words: readonly SourceWord[],
  pairs: readonly SmolPair[],
  source: string,
): SourceWord[] {
  const byToken = new Map<string, Example[]>();
  const sentences = pairs
    .filter((pair) => pair.sl === 'en' && pair.tl === 'am' && pair.src && pair.trg)
    .map((pair) => ({ amharic: pair.trg!.trim(), english: pair.src!.trim(), source }))
    .filter((example) => example.amharic.length <= MAX_SMOL_EXAMPLE_LENGTH)
    .sort((a, b) => a.amharic.length - b.amharic.length);

  for (const sentence of sentences) {
    for (const token of new Set(tokenize(sentence.amharic))) {
      const list = byToken.get(token) ?? [];
      list.push(sentence);
      byToken.set(token, list);
    }
  }

  return words.map((word) => {
    const tokens = tokenize(word.amharic);
    if (tokens.length !== 1) return word;
    const existing = word.examples ?? [];
    const found = (byToken.get(tokens[0]) ?? [])
      .filter((example) => !existing.some((known) => known.amharic === example.amharic))
      .slice(0, MAX_SMOL_EXAMPLES_PER_WORD);
    return found.length ? { ...word, examples: [...existing, ...found] } : word;
  });
}
