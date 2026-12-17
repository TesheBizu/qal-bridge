import { tokenize } from './normalize';
import type { ReadableDatabase } from './search';
import type { Language, WordItem } from './use-browse';
import type { WordRef } from './use-word-items';

/** Multiple-choice practice: which words belong to a level, and which wrong answers fit. */

export const LEVELS = ['easy', 'medium', 'hard'] as const;
export type Level = (typeof LEVELS)[number];

export type QuizWord = {
  ref: WordRef;
  partOfSpeech: string;
  level: Level;
  /** What a card or button shows. */
  text: Record<Language, string>;
  /** Everything that would also be a right answer, folded. Never offered as a wrong one. */
  accepted: ReadonlySet<string>;
};

export type Question = {
  word: QuizWord;
  /** The language of the question; the choices are in the other one. */
  from: Language;
  choices: QuizWord[];
};

export const CHOICES = 4;
export const ROUND_LENGTH = 10;

const fold = (text: string) => tokenize(text).join(' ');

type PoolRow = {
  id: number;
  key: string;
  word: string;
  partOfSpeech: string;
  level: Level;
  amharic: string;
};

/** Every word whose translation was checked by hand, for questions and for wrong answers. */
export async function loadQuizWords(db: ReadableDatabase): Promise<QuizWord[]> {
  const [rows, translations, synonyms] = await Promise.all([
    db.getAllAsync<PoolRow>(
      `SELECT w.id, w.key, w.word, w.part_of_speech AS partOfSpeech, w.practice AS level, e.amharic
       FROM english_words w
       JOIN english_translations t ON t.word_id = w.id AND t.position = 0
       JOIN entries e ON e.id = t.entry_id
       WHERE w.practice != ''
       ORDER BY w.id`,
      [],
    ),
    db.getAllAsync<{ id: number; amharic: string }>(
      `SELECT t.word_id AS id, e.amharic FROM english_translations t
       JOIN entries e ON e.id = t.entry_id`,
      [],
    ),
    db.getAllAsync<{ id: number; word: string }>(
      `SELECT word_id AS id, word FROM english_relations WHERE type != 'antonym'`,
      [],
    ),
  ]);

  const accepted = new Map<number, Set<string>>();
  const accept = (id: number, text: string) => {
    const set = accepted.get(id) ?? new Set<string>();
    accepted.set(id, set.add(fold(text)));
  };
  for (const { id, amharic } of translations) accept(id, amharic);
  for (const { id, word } of synonyms) accept(id, word);

  return rows.map((row) => {
    accept(row.id, row.word);
    return {
      ref: { language: 'en', key: row.key },
      partOfSpeech: row.partOfSpeech,
      level: row.level,
      text: { en: row.word, am: row.amharic },
      accepted: accepted.get(row.id) ?? new Set(),
    };
  });
}

/** A saved word as a question, or null when it has no translation to ask for. */
export function toQuizWord(item: WordItem): QuizWord | null {
  const split = (text: string) =>
    text
      .replace(/\([^)]*\)/g, ' ')
      .split(/[,;፣]/)
      .map((part) => part.trim())
      .filter(Boolean);
  const english = item.language === 'en' ? [item.entry.word] : split(item.entry.english);
  const amharic = item.language === 'en' ? split(item.entry.amharic) : [item.entry.amharic];
  if (english.length === 0 || amharic.length === 0) return null;
  const bare = english.map((word) => word.replace(/^(to|an?|the)\s+/i, ''));
  return {
    ref: { language: item.language, key: item.entry.key },
    partOfSpeech: item.entry.partOfSpeech,
    level: 'medium',
    text: { en: bare[0], am: amharic[0] },
    accepted: new Set([...bare, ...amharic].map(fold)),
  };
}

export type Random = () => number;

export function shuffled<T>(items: readonly T[], random: Random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function conflicts(a: QuizWord, b: QuizWord): boolean {
  for (const text of a.accepted) if (b.accepted.has(text)) return true;
  return false;
}

/** How alike two answers look: the same first letter and a similar length. */
function likeness(a: string, b: string): number {
  return (a[0] === b[0] ? 2 : 0) - Math.abs([...a].length - [...b].length) / 2;
}

/**
 * One question with its choices in random order. Wrong answers are of the same
 * kind and level; on the hard level they also look like the right one.
 */
export function makeQuestion(
  word: QuizWord,
  from: Language,
  pool: readonly QuizWord[],
  random: Random = Math.random,
): Question {
  const to = from === 'en' ? 'am' : 'en';
  const candidates = shuffled(pool, random);
  const fitting = [
    ...candidates.filter((c) => c.partOfSpeech === word.partOfSpeech && c.level === word.level),
    ...candidates.filter((c) => c.partOfSpeech === word.partOfSpeech),
    ...candidates,
  ];
  if (word.level === 'hard') {
    fitting.sort(
      (a, b) =>
        Number(b.partOfSpeech === word.partOfSpeech) -
          Number(a.partOfSpeech === word.partOfSpeech) ||
        likeness(b.text[to], word.text[to]) - likeness(a.text[to], word.text[to]),
    );
  }
  const choices = [word];
  for (const candidate of fitting) {
    if (choices.length === CHOICES) break;
    if (choices.every((chosen) => !conflicts(chosen, candidate))) choices.push(candidate);
  }
  return { word, from, choices: shuffled(choices, random) };
}

/**
 * The questions of one round. A word appears in one question only, as the answer
 * or as a wrong choice, as long as the pool is large enough.
 */
export function makeRound(
  words: readonly QuizWord[],
  from: Language,
  pool: readonly QuizWord[],
  random: Random = Math.random,
): Question[] {
  const used = new Set(words.map(idOf));
  return words.map((word) => {
    const fresh = pool.filter((other) => !used.has(idOf(other)));
    const enough = fresh.filter((other) => other.partOfSpeech === word.partOfSpeech).length > 12;
    const question = makeQuestion(word, from, enough ? fresh : pool, random);
    for (const choice of question.choices) used.add(idOf(choice));
    return question;
  });
}

const idOf = ({ ref }: QuizWord) => `${ref.language}:${ref.key}`;
