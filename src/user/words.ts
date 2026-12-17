import type { Language, WordRef } from '@/dictionary';

import { createStore, useStored } from './store';

/** A word the person saved or opened, by its stable key. */
export type SavedWord = WordRef & {
  /** When it was saved or opened, in milliseconds. */
  at: number;
};

const MONTHS =
  'January February March April May June July August September October November December'.split(
    ' ',
  );

export const HISTORY_LIMIT = 200;

export const refId = ({ language, key }: WordRef) => `${language}:${key}`;

function parseWords(saved: unknown): SavedWord[] {
  if (!Array.isArray(saved)) return [];
  const languages: Language[] = ['en', 'am'];
  return saved.filter(
    (item): item is SavedWord =>
      typeof item === 'object' &&
      item !== null &&
      languages.includes((item as SavedWord).language) &&
      typeof (item as SavedWord).key === 'string' &&
      typeof (item as SavedWord).at === 'number',
  );
}

/** Newest first. */
export const favorites = createStore<SavedWord[]>('favorites', [], parseWords);
/** Opened words, newest first, each word once. */
export const history = createStore<SavedWord[]>('history', [], parseWords);

const without = (words: readonly SavedWord[], ref: WordRef) =>
  words.filter((word) => refId(word) !== refId(ref));

export function toggleFavorite({ language, key }: WordRef, at = Date.now()): void {
  const words = favorites.get();
  const others = without(words, { language, key });
  favorites.set(others.length < words.length ? others : [{ language, key, at }, ...words]);
}

export function addToHistory({ language, key }: WordRef, at = Date.now()): void {
  const others = without(history.get(), { language, key });
  history.set([{ language, key, at }, ...others].slice(0, HISTORY_LIMIT));
}

/** "Today", "Yesterday", or a date such as "12 December". */
export function dayLabel(at: number, now: Date): string {
  const day = new Date(at);
  const days = (date: Date) =>
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / (24 * 60 * 60 * 1000);
  const ago = days(now) - days(day);
  if (ago <= 0) return 'Today';
  if (ago === 1) return 'Yesterday';
  return `${day.getDate()} ${MONTHS[day.getMonth()]}`;
}

export function useIsFavorite(ref: WordRef): boolean {
  return useStored(favorites).some((word) => refId(word) === refId(ref));
}
