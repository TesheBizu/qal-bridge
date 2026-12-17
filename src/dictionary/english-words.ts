/**
 * Turns the dictionary around: collects the English words found in the
 * meanings of Amharic entries, so English can be searched and browsed with the
 * English word on top. Runs once, when `dictionary.db` is built. Like
 * `schema.ts`, this file must stay runnable by Node directly.
 */
import { hasFidel, tokenize } from './normalize.ts';
import { glossCore, isVariant, type SourceWord } from './schema.ts';

export type EnglishSense = { definition: string; example?: string };

export type EnglishRelationType = 'synonym' | 'antonym' | 'related';

/** What an English dictionary knows about one word. */
export type LexiconEntry = {
  senses: EnglishSense[];
  relations: { type: EnglishRelationType; word: string }[];
};

/** English reference data. The build uses WordNet and CMUdict; tests use small objects. */
export type EnglishLexicon = {
  has(word: string): boolean;
  /** True when the word is also written in lower case, unlike "Friday". */
  isCommon(word: string): boolean;
  /**
   * @param hints Other meanings of the same Amharic words, to pick the right
   * sense of a word like "bank".
   */
  lookUp(word: string, partOfSpeech: string, hints: readonly string[]): LexiconEntry | null;
  /** How often a large text collection uses the word. 0 when rare or unknown. */
  frequency?(word: string): number;
  /** Pronunciation in IPA without slashes, or null. */
  pronounce(word: string, partOfSpeech: string): string | null;
};

export const EMPTY_LEXICON: EnglishLexicon = {
  has: () => false,
  isCommon: () => false,
  lookUp: () => null,
  pronounce: () => null,
};

export type EnglishWord = {
  /** Stable across rebuilds, e.g. "water|noun". */
  key: string;
  word: string;
  partOfSpeech: string;
  /** Indexes of the Amharic words, best translation first. */
  translations: number[];
  /** The other meanings of those words. */
  hints: string[];
};

/** Longer phrases explain a word instead of translating it, unless a dictionary lists them. */
const MAX_PHRASE_WORDS = 3;
const MAX_EXPLANATION_LENGTH = 70;

/** Fragments of an explanation that a comma cut off. */
const FRAGMENT =
  /^(and|or|but|as|of|for|such as|especially|in particular|used|forms|expresses|expressed|usually|often|also|etc)\b|[()[\]“”"…]|\.\.\.|\betc\b|\be\.g\b|\bof$/i;

/** "instrumental noun of ከፈተ: key" → "key". */
const GRAMMAR_NOTE = /^[^:]*[ሀ-᎟][^:]*:\s*/;

/** The English words a gloss offers, in order. `infinitive` marks "to ..." forms. */
export function headwordsOf(
  gloss: string,
  lexicon: EnglishLexicon = EMPTY_LEXICON,
): { word: string; infinitive: boolean }[] {
  return glossCore(gloss)
    .replace(GRAMMAR_NOTE, '')
    .split(/[,;/:]/)
    .map((part) => part.trim().replace(/[.]$/, ''))
    .filter((part) => part.length > 0 && !hasFidel(part) && !FRAGMENT.test(part))
    .map((part) => ({
      word: part.replace(/^(to|an?|the)\s+/i, ''),
      infinitive: /^to\s/i.test(part),
    }))
    .filter(
      ({ word }) =>
        /\p{L}/u.test(word) && (word.split(/\s+/).length <= MAX_PHRASE_WORDS || lexicon.has(word)),
    );
}

/** Grammar endings and beginnings have no English word of their own. */
const AFFIXES = new Set(['prefix', 'suffix']);

/** Collects every English word of the dictionary, in alphabetical order. */
export function collectEnglishWords(
  words: readonly SourceWord[],
  lexicon: EnglishLexicon = EMPTY_LEXICON,
): EnglishWord[] {
  type Found = EnglishWord & { ranks: Map<number, number>; forms: Map<string, number> };
  const found = new Map<string, Found>();

  words.forEach((entry, index) => {
    if (isVariant(entry) || AFFIXES.has(entry.partOfSpeech)) return;
    const meanings = entry.english.flatMap((gloss, sense) =>
      headwordsOf(gloss, lexicon).map((item, part) => ({ ...item, rank: sense * 10 + part })),
    );
    if (meanings.length === 0) {
      // Keep the entry reachable from English through its explanation.
      const explanation = glossCore(entry.english[0] ?? '');
      if (
        hasFidel(explanation) ||
        explanation.length > MAX_EXPLANATION_LENGTH ||
        /^used to\b/i.test(explanation)
      ) {
        return;
      }
      meanings.push({
        word: explanation.replace(/^(to|an?|the)\s+/i, ''),
        infinitive: /^to\s/i.test(explanation),
        rank: 0,
      });
    }
    for (const { word, infinitive, rank } of meanings) {
      const partOfSpeech = infinitive ? 'verb' : entry.partOfSpeech;
      const folded = tokenize(word).join(' ');
      if (folded.length === 0) continue;
      const key = `${folded}|${partOfSpeech}`;
      let item = found.get(key);
      if (!item) {
        item = {
          key,
          word,
          partOfSpeech,
          translations: [],
          hints: [],
          ranks: new Map(),
          forms: new Map(),
        };
        found.set(key, item);
      }
      item.forms.set(word, (item.forms.get(word) ?? 0) + 1);
      if (!item.ranks.has(index)) item.ranks.set(index, rank);
      item.hints.push(...entry.english);
    }
  });

  return [...found.values()]
    .map(({ ranks, forms, ...item }) => ({
      ...item,
      word: bestForm([...forms], item.partOfSpeech, lexicon),
      hints: [...new Set(item.hints)],
      translations: [...ranks].sort(([a, x], [b, y]) => x - y || a - b).map(([index]) => index),
    }))
    .sort((a, b) => compare(foldedOf(a), foldedOf(b)) || compare(a.key, b.key));
}

/** "Word" and "word" are one word: prefer lower case, except for names. */
function bestForm(
  forms: [string, number][],
  partOfSpeech: string,
  lexicon: EnglishLexicon,
): string {
  const name = partOfSpeech === 'proper noun';
  const best = forms.sort(
    ([a, countA], [b, countB]) =>
      (name ? -1 : 1) * (Number(a !== a.toLowerCase()) - Number(b !== b.toLowerCase())) ||
      countB - countA,
  )[0][0];
  // Some sources begin every meaning with a capital: "Farming" → "farming".
  const first = best.split(' ')[0];
  const sentenceCase = !name && /^\p{Lu}\p{Ll}/u.test(first) && lexicon.isCommon(first);
  return sentenceCase ? best[0].toLowerCase() + best.slice(1) : best;
}

/** The folded word of a key, so "brother" sorts before "brother-in-law". */
function foldedOf({ key }: { key: string }): string {
  return key.slice(0, key.lastIndexOf('|'));
}

function compare(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
