import { addDays, DAILY_WORDS, pickForDay, shortMeaning } from '../featured';

describe('pickForDay', () => {
  const words = ['a', 'b', 'c'];

  it('stays the same all day and changes the next', () => {
    const morning = pickForDay(words, new Date(2026, 11, 15, 0, 5));
    expect(pickForDay(words, new Date(2026, 11, 15, 23, 55))).toBe(morning);
    expect(pickForDay(words, new Date(2026, 11, 16, 0, 5))).not.toBe(morning);
  });

  it('repeats no word for two months', () => {
    const start = new Date(2026, 11, 16);
    const days = Array.from({ length: DAILY_WORDS.length }, (_, i) => addDays(start, i));
    expect(DAILY_WORDS.length).toBeGreaterThan(55);
    expect(new Set(days.map((day) => pickForDay(DAILY_WORDS, day).en)).size).toBe(
      DAILY_WORDS.length,
    );
  });
});

describe('shortMeaning', () => {
  it('keeps the first meaning without its aside', () => {
    expect(shortMeaning('pea (Pisum sativum); bean')).toBe('pea');
    expect(shortMeaning('sun')).toBe('sun');
  });
});
