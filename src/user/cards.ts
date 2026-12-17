import { createStore } from './store';

/**
 * Spaced practice in boxes: a known word moves up a box and comes back after
 * a longer wait; a forgotten one starts again.
 */
export type CardProgress = { box: number; /** In milliseconds. */ due: number };

/** Days until a card in each box is asked again. */
export const BOX_DAYS = [1, 3, 7, 14, 30, 60] as const;
/** From this box on a word counts as learned. */
export const LEARNED_BOX = 2;
/** The most words of a round that were asked before, while there are new ones. */
export const REPEATS_PER_ROUND = 2;

export const cardProgress = createStore<Record<string, CardProgress>>('cards', {}, (saved) => {
  if (typeof saved !== 'object' || saved === null || Array.isArray(saved)) return {};
  return Object.fromEntries(
    Object.entries(saved as Record<string, CardProgress>).filter(
      ([, card]) => Number.isInteger(card?.box) && Number.isFinite(card?.due),
    ),
  );
});

/** Cards become due at local midnight, not at the hour of the last practice. */
function dayStart(now: number, days: number): number {
  const date = new Date(now);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days).getTime();
}

export function nextProgress(
  current: CardProgress | undefined,
  known: boolean,
  now: number,
): CardProgress {
  if (!known) return { box: 0, due: dayStart(now, BOX_DAYS[0]) };
  const box = Math.min((current?.box ?? 0) + 1, BOX_DAYS.length - 1);
  return { box, due: dayStart(now, BOX_DAYS[box]) };
}

export function answerCard(id: string, known: boolean, now = Date.now()): void {
  const all = cardProgress.get();
  cardProgress.set({ ...all, [id]: nextProgress(all[id], known, now) });
}

/** Words to practice now: new ones and those whose wait is over, longest waiting first. */
export function dueCards(
  ids: readonly string[],
  progress: Readonly<Record<string, CardProgress>>,
  now: number,
): string[] {
  return ids
    .filter((id) => (progress[id]?.due ?? 0) <= now)
    .sort((a, b) => (progress[a]?.due ?? now) - (progress[b]?.due ?? now));
}

export function countLearned(
  ids: readonly string[],
  progress: Readonly<Record<string, CardProgress>>,
): number {
  return ids.filter((id) => (progress[id]?.box ?? 0) >= LEARNED_BOX).length;
}

/**
 * The words of one round: new ones, with a few from earlier rounds whose wait is
 * over. Words asked recently return only when nothing else is left, the oldest
 * first. `ids` should be in random order.
 */
export function pickForRound(
  ids: readonly string[],
  progress: Readonly<Record<string, CardProgress>>,
  now: number,
  length: number,
): string[] {
  const asked = ids.filter((id) => progress[id]);
  const due = dueCards(asked, progress, now);
  const unseen = ids.filter((id) => !progress[id]);
  const waiting = [...asked].sort((a, b) => progress[a].due - progress[b].due);
  return [...new Set([...due.slice(0, REPEATS_PER_ROUND), ...unseen, ...due, ...waiting])].slice(
    0,
    length,
  );
}
