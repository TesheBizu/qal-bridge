/** Reads Princeton WordNet database files: definitions, examples and related words. */
import type { EnglishSense, LexiconEntry } from '../../src/dictionary/english-words.ts';

type Pointer = { symbol: string; target: string };
type Synset = { words: string[]; pointers: Pointer[]; definition: string; examples: string[] };
type SenseRef = { synset: string; pos: string; number: number; uses: number };

export type WordNet = {
  has(word: string): boolean;
  isCommon(word: string): boolean;
  frequency(word: string): number;
  lookUp(word: string, partOfSpeech: string, hints: readonly string[]): LexiconEntry | null;
};

const FILES = ['noun', 'verb', 'adj', 'adv'] as const;
export type WordNetFile = (typeof FILES)[number];
const POS_LETTER: Record<WordNetFile, string> = { noun: 'n', verb: 'v', adj: 'a', adv: 'r' };
/** ss_type numbers of index.sense; 5 is an adjective "satellite". */
const POS_NUMBER: Record<string, string> = { 1: 'n', 2: 'v', 3: 'a', 4: 'r', 5: 'a' };

/**
 * Which WordNet parts of speech fit ours, best first. WordNet has no pronouns,
 * prepositions or conjunctions: it would define "he" as helium.
 */
const FITTING_POS: Record<string, string[]> = {
  noun: ['n', 'v', 'a'],
  'proper noun': ['n'],
  verb: ['v', 'a', 'n'],
  adjective: ['a', 'v', 'n', 'r'],
  adverb: ['r', 'a', 'n'],
  numeral: ['a', 'n'],
  determiner: ['a'],
  interjection: ['n', 'r'],
  phrase: ['n', 'r', 'v'],
  proverb: ['n'],
};

/** Names that are also common words, but mean the name in this dictionary. */
const NAMES_AND_WORDS = new Set(['March', 'May', 'August', 'Catholic', 'Polish', 'Turkey']);

export const MAX_SENSES = 3;
const MAX_SYNONYMS = 6;
const MAX_RELATED = 8;
/** True of nearly everything, so they say nothing about a word. */
const TOO_GENERAL = new Set([
  'thing',
  'object',
  'entity',
  'be',
  'do',
  'make',
  'act',
  'move',
  'change',
  'state',
  'unit',
  'part',
]);
const MAX_EXAMPLE_LENGTH = 90;

/** One line of a data.* file. */
export function parseSynset(line: string): Synset {
  const [head, gloss = ''] = line.split(' | ');
  const fields = head.trim().split(' ');
  const wordCount = parseInt(fields[3], 16);
  const words = Array.from({ length: wordCount }, (_, i) =>
    fields[4 + i * 2].replace(/\((a|p|ip)\)$/, '').replaceAll('_', ' '),
  );
  const start = 4 + wordCount * 2;
  const pointers = Array.from({ length: Number(fields[start]) }, (_, i) => {
    const at = start + 1 + i * 4;
    const pos = fields[at + 2] === 's' ? 'a' : fields[at + 2];
    return { symbol: fields[at], target: pos + fields[at + 1] };
  });
  const firstQuote = gloss.indexOf('"');
  return {
    words,
    pointers,
    definition: (firstQuote < 0 ? gloss : gloss.slice(0, firstQuote))
      .replace(/[;:\s]+$/, '')
      .trim(),
    examples: [...gloss.matchAll(/"([^"]+)"/g)].map((match) => match[1].trim()),
  };
}

export function readWordNet(files: Record<WordNetFile, string>, senseIndex: string): WordNet {
  const synsets = new Map<string, string>();
  for (const file of FILES) {
    for (const line of files[file].split('\n')) {
      if (/^\d{8} /.test(line)) synsets.set(POS_LETTER[file] + line.slice(0, 8), line);
    }
  }
  const senses = new Map<string, SenseRef[]>();
  for (const line of senseIndex.split('\n')) {
    const [key, offset, number, uses] = line.trim().split(' ');
    if (!offset) continue;
    const [lemma, rest] = key.split('%');
    const pos = POS_NUMBER[rest[0]];
    const word = lemma.replaceAll('_', ' ');
    const list = senses.get(word) ?? [];
    list.push({ synset: pos + offset, pos, number: Number(number), uses: Number(uses) });
    senses.set(word, list);
  }
  const usesOf = (word: string, synset: string) =>
    senses.get(word.toLowerCase())?.find((sense) => sense.synset === synset)?.uses ?? 0;
  const read = (id: string): Synset | null => {
    const line = synsets.get(id);
    return line ? parseSynset(line) : null;
  };

  return {
    has: (word) => senses.has(word.toLowerCase()),
    isCommon: (word) =>
      !NAMES_AND_WORDS.has(word) &&
      (senses.get(word.toLowerCase()) ?? []).some((sense) =>
        read(sense.synset)?.words.includes(word.toLowerCase()),
      ),
    frequency: (word) =>
      (senses.get(word.toLowerCase()) ?? []).reduce((total, sense) => total + sense.uses, 0),
    lookUp(word, partOfSpeech, hints) {
      // "be ill" is a verb in Amharic, explained by the adjective "ill".
      const state = /^be (\S+)$/i.exec(word)?.[1];
      const lemma = (senses.has(word.toLowerCase()) ? word : (state ?? word)).toLowerCase();
      const all = senses.get(lemma);
      const fitting = lemma === word.toLowerCase() ? FITTING_POS[partOfSpeech] : ['a'];
      const pos = fitting?.find((letter) => all?.some((sense) => sense.pos === letter));
      if (!all || !pos) return null;

      const others = new Set(
        hints
          .flatMap((hint) => hint.toLowerCase().split(/[^a-z'-]+/))
          .filter((hint) => hint.length > 3 && hint !== lemma),
      );
      const ranked = all
        .filter((sense) => sense.pos === pos)
        .flatMap((sense) => {
          const synset = read(sense.synset);
          return synset ? [{ ...sense, id: sense.synset, synset, fit: fitOf(synset, others) }] : [];
        })
        // Common senses come first; a sense the Amharic points to moves up.
        .sort((a, b) => a.number - a.fit - (b.number - b.fit) || a.number - b.number);
      const chosen = ranked
        // Rare senses confuse more than they help, unless the Amharic points to them.
        .filter((sense, index) => index === 0 || sense.fit > 0 || sense.uses >= 3)
        .slice(0, MAX_SENSES);

      const names = (ids: string[]) => ids.flatMap((id) => read(id)?.words ?? []);
      // Links of the main sense only: the others drift away from the word.
      const pointed = (symbols: string[]) =>
        chosen
          .slice(0, 1)
          .flatMap(({ synset }) =>
            synset.pointers.filter(({ symbol }) => symbols.includes(symbol)).map((p) => p.target),
          );
      const seen = new Set([lemma, word.toLowerCase()]);
      const unseen = (list: string[], max: number) =>
        list
          .filter((item) => {
            const key = item.toLowerCase();
            if (seen.has(key) || TOO_GENERAL.has(key) || !/[a-z]{2}/.test(key)) return false;
            seen.add(key);
            return true;
          })
          .slice(0, max);
      // Synonyms people use come first; rare and slang ones only when there is nothing else.
      const candidates = chosen.flatMap(({ id, synset }, sense) =>
        synset.words.map((item) => ({ item, sense, uses: usesOf(item, id) })),
      );
      const common = candidates.filter(
        ({ item, uses }) => uses > 0 && !seen.has(item.toLowerCase()),
      );
      const synonyms = unseen(
        (common.length > 0 ? common : candidates)
          .sort((a, b) => a.sense - b.sense || b.uses - a.uses)
          .map(({ item }) => item),
        MAX_SYNONYMS,
      );
      const antonyms = unseen(names(pointed(['!'])), MAX_RELATED);
      // Similar, broader and narrower words. The build keeps those we can translate.
      const related =
        lemma === word.toLowerCase() ? unseen(names(pointed(['&', '@', '^', '~'])), Infinity) : [];
      return {
        senses: chosen.map(({ synset }) => toSense(synset, lemma)),
        relations: [
          ...synonyms.map((item) => ({ type: 'synonym' as const, word: item })),
          ...antonyms.map((item) => ({ type: 'antonym' as const, word: item })),
          ...related.map((item) => ({ type: 'related' as const, word: item })),
        ],
      };
    },
  };
}

/** How well a sense agrees with the other meanings of the Amharic word. */
function fitOf(synset: Synset, hints: ReadonlySet<string>): number {
  const shared = synset.words.filter((word) => hints.has(word.toLowerCase())).length;
  const described = new Set(synset.definition.split(/[^a-z'-]+/).filter((word) => hints.has(word)))
    .size;
  return shared * 2 + described;
}

/** The shortest example that really uses the word, not one of its synonyms. */
function toSense({ definition, examples }: Synset, lemma: string): EnglishSense {
  const stem = lemma.length > 4 ? lemma.replace(/(e|y)$/, '') : lemma;
  const usesWord = new RegExp(`\\b${stem.replace(/[^a-z0-9 ]/g, '.')}`, 'i');
  const example = examples
    .filter((text) => usesWord.test(text) && text.length <= MAX_EXAMPLE_LENGTH && / /.test(text))
    .sort((a, b) => a.length - b.length)[0];
  return example ? { definition, example } : { definition };
}
