/**
 * Turns Wiktextract JSON (one Wiktionary entry per line, from kaikki.org)
 * into dictionary words.
 */
import { hasEthiopicText } from './text.ts';
import type { SourceRelation } from '../../src/dictionary/relations.ts';
import type { Example, SourceWord } from '../../src/dictionary/schema.ts';

type LinkedWords = { word?: string }[];

/** Links Wiktionary lists for an entry, or for one of its senses. */
type WiktextractLinks = {
  synonyms?: LinkedWords;
  antonyms?: LinkedWords;
  derived?: LinkedWords;
  related?: LinkedWords;
  /** Words on the same level, e.g. brother for sister. */
  coordinate_terms?: LinkedWords;
};

/** The parts of a Wiktextract entry the pipeline reads. */
export type WiktextractEntry = WiktextractLinks & {
  word?: string;
  pos?: string;
  lang_code?: string;
  etymology_number?: number;
  forms?: { form?: string; tags?: string[] }[];
  senses?: (WiktextractLinks & {
    glosses?: string[];
    tags?: string[];
    examples?: { text?: string; english?: string; translation?: string; type?: string }[];
  })[];
};

const PARTS_OF_SPEECH: Record<string, string> = {
  adj: 'adjective',
  adv: 'adverb',
  conj: 'conjunction',
  det: 'determiner',
  intj: 'interjection',
  name: 'proper noun',
  noun: 'noun',
  num: 'numeral',
  phrase: 'phrase',
  postp: 'postposition',
  prefix: 'prefix',
  prep: 'preposition',
  pron: 'pronoun',
  proverb: 'proverb',
  suffix: 'suffix',
  verb: 'verb',
};

/** Examples longer than this are news quotations, too long for a word page. */
export const MAX_EXAMPLE_LENGTH = 120;
export const MAX_EXAMPLES_PER_WORD = 3;

export function cleanGloss(gloss: string): string {
  return (
    gloss
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/[.;,:]+$/, '')
      // "alternative form of ወምበር (wämbär)": the reader sees the Ge'ez already.
      .replace(/([\u1200-\u139F]) \([^()“”"]*\)/g, '$1')
      // Wiktionary mixes "To hit" and "to hit"; dictionaries use lower case.
      .replace(/^(To|An?|The) (?=\p{Ll})/u, (article) => article.toLowerCase())
  );
}

function unique(values: string[]): string[] {
  return [...new Set(values.filter((value) => value.length > 0))];
}

/** Converts one entry, or returns null for entries the dictionary skips. */
export function fromWiktextract(entry: WiktextractEntry, source: string): SourceWord | null {
  const word = entry.word?.normalize('NFC').trim();
  const partOfSpeech = PARTS_OF_SPEECH[entry.pos ?? ''];
  if (!word || !partOfSpeech || entry.lang_code !== 'am' || !hasEthiopicText(word)) return null;

  const senses = (entry.senses ?? []).filter(
    (sense) => sense.glosses?.length && !sense.tags?.includes('no-gloss'),
  );
  // Wiktextract lists a sub-sense's parent glosses first; the last is the sense itself.
  const english = unique(senses.map((sense) => cleanGloss(sense.glosses?.at(-1) ?? '')));
  if (english.length === 0) return null;

  const transliterations = unique(
    (entry.forms ?? [])
      .filter((form) => form.tags?.includes('romanization'))
      .map((form) => form.form?.normalize('NFC').trim() ?? ''),
  );

  const examples: Example[] = senses
    .flatMap((sense) => sense.examples ?? [])
    .map((example) => ({
      amharic: example.text?.trim() ?? '',
      english: (example.english ?? example.translation ?? '').trim(),
      source,
    }))
    .filter(
      (example) =>
        hasEthiopicText(example.amharic) &&
        example.english.length > 0 &&
        example.amharic.length <= MAX_EXAMPLE_LENGTH,
    )
    .slice(0, MAX_EXAMPLES_PER_WORD);

  return {
    amharic: word,
    transliterations,
    english,
    partOfSpeech,
    source,
    homograph: entry.etymology_number,
    examples,
    relations: [entry, ...senses].flatMap(relationsOf),
  };
}

function relationsOf(links: WiktextractLinks): SourceRelation[] {
  const list = (type: SourceRelation['type'], words: LinkedWords = []) =>
    words.flatMap(({ word }) => (word && hasEthiopicText(word) ? [{ type, word }] : []));
  return [
    ...list('synonym', links.synonyms),
    ...list('antonym', links.antonyms),
    ...list('derived', links.derived),
    ...list('related', links.related),
    ...list('related', links.coordinate_terms),
  ];
}

/** Parses a JSON Lines file, skipping blank lines. */
export function parseJsonLines<T>(text: string): T[] {
  return text
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .map((line) => JSON.parse(line) as T);
}
