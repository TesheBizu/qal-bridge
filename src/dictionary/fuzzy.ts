/**
 * Typo tolerance. Compares a typed word with every word in the dictionary
 * using an edit distance that knows which mistakes are small in Amharic:
 * a wrong vowel (selam / salam, ሰላም / ሳላም) costs half as much as a wrong
 * consonant, and letters that write the same sound (q / k, gn / ny) are free.
 */

export type TermKind = 'am' | 'la' | 'en';
export type Term = { term: string; kind: TermKind };

/** A dictionary word prepared once for many comparisons. */
export type VocabularyWord = Term & {
  sound: string;
  codes: number[];
  /** One bit per Latin consonant the word contains. */
  consonants: number;
};

const VOWELS = new Set([...'aeiou'].map((vowel) => vowel.charCodeAt(0)));
const VOWEL_COST = 0.5;

function isFidel(code: number): boolean {
  return code >= 0x1200 && code < 0x1360;
}

/** Different spellings of one sound become the same letters. */
export function soundForm(term: string): string {
  return term
    .replace(/gn/g, 'ny')
    .replace(/ph/g, 'f')
    .replace(/tz/g, 'ts')
    .replace(/kh/g, 'h')
    .replace(/ck/g, 'k')
    .replace(/q/g, 'k')
    .replace(/(.)\1+/gu, '$1');
}

export function toVocabulary(terms: readonly Term[]): VocabularyWord[] {
  return terms.map((term) => {
    const sound = soundForm(term.term);
    const codes = toCodes(sound);
    return { ...term, sound, codes, consonants: consonantBits(codes) };
  });
}

function toCodes(text: string): number[] {
  return [...text].map((char) => char.codePointAt(0) ?? 0);
}

function consonantBits(codes: readonly number[]): number {
  let bits = 0;
  for (const code of codes) {
    if (code >= 97 && code <= 122 && !VOWELS.has(code)) bits |= 1 << (code - 97);
  }
  return bits;
}

function countBits(bits: number): number {
  let count = 0;
  for (let rest = bits; rest !== 0; rest &= rest - 1) count++;
  return count;
}

/** How far off a word may be and still count, by the length of what was typed. */
export function allowedDistance(sound: string): number {
  const length = [...sound].length;
  if (isFidel(sound.codePointAt(0) ?? 0)) {
    // One fidel is a whole syllable, so Ge'ez words are short.
    if (length <= 1) return 0;
    return length <= 3 ? 0.5 : 1;
  }
  if (length <= 1) return 0;
  if (length <= 3) return 0.5;
  return length <= 5 ? 1 : 1.5;
}

function substitutionCost(a: number, b: number): number {
  if (a === b) return 0;
  if (VOWELS.has(a) && VOWELS.has(b)) return VOWEL_COST;
  // The same consonant with another vowel: ሰ and ሳ share a row of eight.
  if (isFidel(a) && isFidel(b) && a >> 3 === b >> 3) return VOWEL_COST;
  return 1;
}

function gapCost(code: number): number {
  return VOWELS.has(code) ? VOWEL_COST : 1;
}

/**
 * Weighted edit distance (with swapped neighbors as one mistake), or
 * Infinity as soon as it must exceed `limit`.
 */
export function distance(a: readonly number[], b: readonly number[], limit: number): number {
  let beforeLast: number[] = [];
  let last = [0];
  for (let j = 1; j <= b.length; j++) last[j] = last[j - 1] + gapCost(b[j - 1]);

  for (let i = 1; i <= a.length; i++) {
    const row = [last[0] + gapCost(a[i - 1])];
    let best = row[0];
    for (let j = 1; j <= b.length; j++) {
      let cost = Math.min(
        last[j - 1] + substitutionCost(a[i - 1], b[j - 1]),
        last[j] + gapCost(a[i - 1]),
        row[j - 1] + gapCost(b[j - 1]),
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        cost = Math.min(cost, beforeLast[j - 2] + 1);
      }
      row[j] = cost;
      if (cost < best) best = cost;
    }
    // A swap can reach back one row, so both rows must be over the limit.
    if (best > limit && Math.min(...last) > limit) return Infinity;
    beforeLast = last;
    last = row;
  }
  const total = last[b.length];
  return total <= limit ? total : Infinity;
}

export type SimilarTerm = Term & { cost: number };

/** The dictionary words closest to `typed`, nearest first. */
export function similarTerms(
  typed: string,
  vocabulary: readonly VocabularyWord[],
  kinds: readonly TermKind[],
  max = 24,
): SimilarTerm[] {
  const sound = soundForm(typed);
  const codes = toCodes(sound);
  const limit = allowedDistance(sound);
  const fidel = isFidel(codes[0] ?? 0);
  const consonants = consonantBits(codes);

  const found: SimilarTerm[] = [];
  for (const word of vocabulary) {
    if (!kinds.includes(word.kind) || (word.kind === 'am') !== fidel) continue;
    if (Math.abs(word.codes.length - codes.length) * VOWEL_COST > limit) continue;
    // Every consonant that only one of the two has costs at least 1. This skips
    // most of the dictionary without computing a distance.
    if (countBits(consonants & ~word.consonants) > limit) continue;
    if (countBits(word.consonants & ~consonants) > limit) continue;
    const cost = word.sound === sound ? 0 : distance(codes, word.codes, limit);
    if (cost <= limit) found.push({ term: word.term, kind: word.kind, cost });
  }
  return found
    .sort((a, b) => a.cost - b.cost || a.term.length - b.term.length || (a.term < b.term ? -1 : 1))
    .slice(0, max);
}
