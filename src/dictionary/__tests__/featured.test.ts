import { pickForDay, shortMeaning } from '../featured';

describe('pickForDay', () => {
  const words = ['a', 'b', 'c'];

  it('stays the same all day and changes the next', () => {
    const morning = pickForDay(words, new Date(2026, 11, 15, 0, 5));
    expect(pickForDay(words, new Date(2026, 11, 15, 23, 55))).toBe(morning);
    expect(pickForDay(words, new Date(2026, 11, 16, 0, 5))).not.toBe(morning);
  });

  it('has nothing to pick from an empty list', () => {
    expect(pickForDay([], new Date())).toBeUndefined();
  });
});

describe('shortMeaning', () => {
  it('keeps the first meaning without its aside', () => {
    expect(shortMeaning('pea (Pisum sativum); bean')).toBe('pea');
    expect(shortMeaning('sun')).toBe('sun');
  });
});
