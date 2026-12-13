import { createTestDatabase } from '../../../__tests__/helpers/dictionary';
import { detectSearchMode, searchEntries, toFtsQuery, type SearchMode } from '../search';

const db = createTestDatabase();

async function headwords(query: string, mode: SearchMode) {
  return (await searchEntries(db, query, mode)).map((entry) => entry.amharic);
}

describe('detectSearchMode', () => {
  it('finds FTS5 in a SQLite build that has it', async () => {
    await expect(detectSearchMode(db)).resolves.toBe('fts');
  });

  it('falls back to prefix search without FTS5', async () => {
    const noFts = { ...db, getFirstAsync: async <T>() => ({ fts5: 0 }) as T };
    await expect(detectSearchMode(noFts)).resolves.toBe('prefix');
  });

  it('falls back to prefix search when the check fails', async () => {
    const broken = { ...db, getFirstAsync: () => Promise.reject(new Error('no such function')) };
    await expect(detectSearchMode(broken)).resolves.toBe('prefix');
  });
});

describe('toFtsQuery', () => {
  it('quotes each token as a prefix term', () => {
    expect(toFtsQuery(['ሰላ', 'sel'])).toBe('"ሰላ"* "sel"*');
  });

  it('escapes quotes so input cannot inject FTS5 syntax', () => {
    expect(toFtsQuery(['a"b'])).toBe('"a""b"*');
  });
});

describe.each<SearchMode>(['fts', 'prefix'])('searchEntries (%s)', (mode) => {
  it('finds a word by its Ge’ez headword, exact match first', async () => {
    expect(await headwords('ሰላም', mode)).toEqual(['ሰላም', 'ሰላምታ']);
  });

  it('matches Ge’ez prefixes', async () => {
    expect((await headwords('ሰላ', mode)).sort()).toEqual(['ሰላም', 'ሰላምታ']);
    expect(await headwords('ሰላምታ', mode)).toEqual(['ሰላምታ']);
  });

  it('matches one-letter Ge’ez prefixes', async () => {
    expect(await headwords('ሰ', mode)).toEqual(expect.arrayContaining(['ሰላም', 'ሰማይ', 'ሰው']));
  });

  it('ignores Ge’ez homophone spellings', async () => {
    expect(await headwords('ሠላም', mode)).toEqual(['ሰላም', 'ሰላምታ']);
    expect(await headwords('ስራ', mode)).toEqual(['ሥራ']);
    expect(await headwords('ጸሀይ', mode)).toEqual(['ፀሐይ']);
    expect(await headwords('መጽሀ', mode)).toEqual(['መጽሐፍ']);
  });

  it.each([
    ['selam', 'ሰላም'],
    ['sälam', 'ሰላም'],
    ['SEL', 'ሰላም'],
    ['qa', 'ቃል'],
    ['kal', 'ቃል'],
    ['wuh', 'ውሃ'],
    ['wəha', 'ውሃ'],
    ['tiru', 'ጥሩ'],
    ['ṭəru', 'ጥሩ'],
  ])('matches the transliteration %s', async (query, expected) => {
    expect(await headwords(query, mode)).toContain(expected);
  });

  it.each([
    ['peace', 'ሰላም'],
    ['wat', 'ውሃ'],
    ['bri', 'ድልድይ'],
    ['Word', 'ቃል'],
    ['thank', 'አመሰግናለሁ'],
  ])('matches English %s', async (query, expected) => {
    expect(await headwords(query, mode)).toContain(expected);
  });

  it('requires every word of a multi-word query', async () => {
    expect(await headwords('ቤተ ክር', mode)).toEqual(['ቤተ ክርስቲያን']);
    expect(await headwords('bete kris', mode)).toEqual(['ቤተ ክርስቲያን']);
    expect(await headwords('thank you', mode)).toEqual(['አመሰግናለሁ']);
  });

  it('ranks an exact match above longer words', async () => {
    expect((await headwords('ቤት', mode))[0]).toBe('ቤት');
    expect((await headwords('bet', mode))[0]).toBe('ቤት');
  });

  it('returns the display fields', async () => {
    const [entry] = await searchEntries(db, 'water', mode);
    expect(entry).toEqual({
      id: expect.any(Number),
      amharic: 'ውሃ',
      transliteration: 'wiha',
      english: 'water',
      partOfSpeech: 'noun',
    });
  });

  it('returns nothing for empty, punctuation-only or unknown input', async () => {
    expect(await headwords('', mode)).toEqual([]);
    expect(await headwords('  "*()  ', mode)).toEqual([]);
    expect(await headwords('zzzz', mode)).toEqual([]);
  });

  it('treats FTS5 operators as plain words', async () => {
    expect(await headwords('peace OR water', mode)).toEqual([]);
    expect(await headwords('NEAR(peace', mode)).toEqual([]);
  });

  it('respects the limit', async () => {
    expect(await searchEntries(db, 's', mode, 2)).toHaveLength(2);
  });
});
