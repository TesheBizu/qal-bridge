/**
 * Links between dictionary entries, worked out once when `dictionary.db` is
 * built. Like `schema.ts`, this file must stay runnable by Node directly.
 */
import { tokenize } from './normalize.ts';
import { isVariant, type SourceWord } from './schema.ts';

/** In the order the word page shows them; an entry appears under the first that fits. */
export const RELATION_TYPES = [
  /** The main word this entry points to, e.g. ፀሐይ for ጸሐይ. */
  'main',
  'synonym',
  'antonym',
  /** Another word with the same spelling. */
  'homograph',
  /** Other spellings and forms of this word. */
  'variant',
  /** Words and phrases built from this one. */
  'derived',
  'related',
] as const;

export type RelationType = (typeof RELATION_TYPES)[number];

/** A link as the source gives it: by spelling, not by entry. */
export type SourceRelation = { type: 'synonym' | 'antonym' | 'derived' | 'related'; word: string };

export type Relation = { type: RelationType; to: number };

/** Keeps the page short for words like ቤት with many compounds. */
export const MAX_RELATIONS_PER_TYPE = 12;

const REVERSE: Record<RelationType, RelationType> = {
  main: 'variant',
  synonym: 'synonym',
  antonym: 'antonym',
  homograph: 'homograph',
  variant: 'main',
  derived: 'related',
  related: 'related',
};

/** For each word (by index), the indexes of the words it links to, in display order. */
export function buildRelations(words: readonly SourceWord[]): Relation[][] {
  const spelled = groupBy(words, (word) => word.amharic);
  const folded = groupBy(words, (word) => tokenize(word.amharic).join(' '));

  /** The entries a spelling names; the same part of speech is the better guess. */
  const find = (amharic: string, from: number): number[] => {
    const text = amharic.normalize('NFC').trim();
    const found = spelled.get(text) ?? folded.get(tokenize(text).join(' ')) ?? [];
    const others = found.filter((index) => index !== from);
    const sameKind = others.filter(
      (index) => words[index].partOfSpeech === words[from].partOfSpeech,
    );
    return (sameKind.length > 0 ? sameKind : others).slice(0, 1);
  };

  const links = words.map(() => new Map<number, RelationType>());
  const link = (from: number, to: number, type: RelationType) => {
    const known = links[from].get(to);
    if (known && RELATION_TYPES.indexOf(known) <= RELATION_TYPES.indexOf(type)) return;
    links[from].set(to, type);
  };
  const connect = (from: number, to: number, type: RelationType) => {
    link(from, to, type);
    link(to, from, REVERSE[type]);
  };

  words.forEach((word, from) => {
    if (isVariant(word)) {
      const main = /[ሀ-᎟]+/.exec(word.english[0])?.[0];
      if (main) for (const to of find(main, from)) connect(from, to, 'main');
    }
    for (const relation of word.relations ?? []) {
      for (const to of find(relation.word, from)) connect(from, to, relation.type);
    }
    for (const to of spelled.get(word.amharic) ?? []) {
      if (to !== from) link(from, to, 'homograph');
    }
    // A phrase is built from its words: ምግብ ቤት from ምግብ and ቤት.
    const parts = word.amharic.split(/[\s፡]+/).filter((part) => part.length > 0);
    if (parts.length > 1) {
      for (const part of new Set(parts)) {
        for (const to of spelled.get(part)?.slice(0, 1) ?? []) connect(to, from, 'derived');
      }
    }
  });

  return links.map((targets) =>
    RELATION_TYPES.flatMap((type) => {
      const seen = new Set<string>();
      return [...targets]
        .filter(([, kind]) => kind === type)
        .filter(([to]) => {
          // Homographs need their own rows; elsewhere one per spelling is enough.
          if (type === 'homograph') return true;
          if (seen.has(words[to].amharic)) return false;
          seen.add(words[to].amharic);
          return true;
        })
        .slice(0, MAX_RELATIONS_PER_TYPE)
        .map(([to]) => ({ type, to }));
    }),
  );
}

function groupBy(
  words: readonly SourceWord[],
  keyOf: (word: SourceWord) => string,
): Map<string, number[]> {
  const groups = new Map<string, number[]>();
  words.forEach((word, index) => {
    const key = keyOf(word);
    const group = groups.get(key);
    if (group) group.push(index);
    else groups.set(key, [index]);
  });
  return groups;
}
