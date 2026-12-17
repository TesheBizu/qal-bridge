import {
  addToHistory,
  answerCard,
  appearance,
  cardProgress,
  countLearned,
  dayLabel,
  dueCards,
  favorites,
  history,
  HISTORY_LIMIT,
  nextProgress,
  toggleFavorite,
} from '..';
import { readSaved, save } from '../storage';
import { createStore } from '../store';

beforeEach(() => {
  favorites.set([]);
  history.set([]);
  cardProgress.set({});
});

describe('favorites', () => {
  it('adds a word on top, and takes it out again', () => {
    toggleFavorite({ language: 'en', key: 'sun|noun' }, 1);
    toggleFavorite({ language: 'am', key: 'ፀሐይ|noun' }, 2);
    expect(favorites.get().map((word) => word.key)).toEqual(['ፀሐይ|noun', 'sun|noun']);
    toggleFavorite({ language: 'en', key: 'sun|noun' }, 3);
    expect(favorites.get()).toEqual([{ language: 'am', key: 'ፀሐይ|noun', at: 2 }]);
  });

  it('is saved on the device', () => {
    toggleFavorite({ language: 'en', key: 'sun|noun' }, 1);
    expect(readSaved('favorites')).toEqual([{ language: 'en', key: 'sun|noun', at: 1 }]);
  });
});

describe('history', () => {
  it('lists each word once, the last opened first', () => {
    addToHistory({ language: 'en', key: 'a' }, 1);
    addToHistory({ language: 'en', key: 'b' }, 2);
    addToHistory({ language: 'en', key: 'a' }, 3);
    expect(history.get().map(({ key, at }) => [key, at])).toEqual([
      ['a', 3],
      ['b', 2],
    ]);
  });

  it('forgets the oldest words', () => {
    for (let i = 0; i < HISTORY_LIMIT + 5; i++) addToHistory({ language: 'en', key: `${i}` }, i);
    expect(history.get()).toHaveLength(HISTORY_LIMIT);
    expect(history.get().at(-1)?.key).toBe('5');
  });

  it('names the days', () => {
    const now = new Date(2026, 11, 16, 0, 30);
    const at = (day: number, hour: number) => new Date(2026, 11, day, hour).getTime();
    expect(dayLabel(at(16, 0), now)).toBe('Today');
    expect(dayLabel(at(15, 23), now)).toBe('Yesterday');
    expect(dayLabel(at(12, 9), now)).toBe('12 December');
  });
});

describe('saved values', () => {
  it('survive a restart, and broken ones are ignored', () => {
    save('appearance-test', 'dark');
    const parse = (saved: unknown) => (saved === 'dark' ? 'dark' : 'system');
    expect(createStore('appearance-test', 'system', parse).get()).toBe('dark');
    localStorage.setItem('appearance-test', '{broken');
    expect(createStore('appearance-test', 'system', parse).get()).toBe('system');
  });

  it('follow the device until a theme is chosen', () => {
    expect(appearance.get()).toBe('system');
  });
});

describe('cards', () => {
  const now = new Date(2026, 11, 16, 15).getTime();
  const midnight = (day: number) => new Date(2026, 11, day).getTime();

  it('waits longer each time a word is known', () => {
    const first = nextProgress(undefined, true, now);
    expect(first).toEqual({ box: 1, due: midnight(17) });
    expect(nextProgress(first, true, now)).toEqual({ box: 2, due: midnight(19) });
    expect(nextProgress({ box: 5, due: 0 }, true, now).box).toBe(5);
  });

  it('starts over when a word is forgotten', () => {
    expect(nextProgress({ box: 4, due: 0 }, false, now)).toEqual({ box: 0, due: now });
  });

  it('asks new and due cards, not waiting ones', () => {
    answerCard('b', true, now);
    expect(dueCards(['a', 'b', 'c'], cardProgress.get(), now)).toEqual(['a', 'c']);
    expect(dueCards(['a', 'b', 'c'], cardProgress.get(), midnight(17))).toContain('b');
  });

  it('counts learned words', () => {
    expect(countLearned(['a', 'b'], { a: { box: 3, due: 0 }, b: { box: 2, due: 0 } })).toBe(1);
  });
});
