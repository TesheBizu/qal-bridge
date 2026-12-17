import { act, fireEvent, screen } from '@testing-library/react-native';
import { Stack } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { useState } from 'react';
import { Text } from 'react-native';

import EnglishWordScreen from '@/app/english';
import WordScreen from '@/app/word';
import { DictionaryContext, type Dictionary } from '@/dictionary/context';
import type { EnglishLexicon } from '@/dictionary/english-words';
import type { SourceWord } from '@/dictionary/schema';

import { createTestDatabase } from './helpers/dictionary';

const word = (amharic: string, english: string[], rest: Partial<SourceWord> = {}): SourceWord => ({
  amharic,
  transliterations: [],
  english,
  partOfSpeech: 'noun',
  source: 'test',
  ...rest,
});

const words: SourceWord[] = [
  word('ፀሐይ', ['sun', 'sunlight', 'daytime', 'a hidden fourth meaning'], {
    transliterations: ['ṣ́äḥay'],
    examples: [{ amharic: 'ፀሐይ ወጣች።', english: 'The sun came out.', source: 'test' }],
    relations: [{ type: 'synonym', word: 'ጀምበር' }],
  }),
  word('ጸሐይ', ['alternative spelling of ፀሐይ']),
  word('ጀምበር', ['sun, setting sun']),
];

const lexicon: EnglishLexicon = {
  has: () => false,
  isCommon: () => true,
  pronounce: (text) => (text === 'sun' ? 'sʌn' : null),
  lookUp: (text) =>
    text === 'sun'
      ? {
          senses: [{ definition: 'the star that gives light', example: 'the sun is hot' }],
          relations: [
            { type: 'synonym', word: 'sunlight' },
            { type: 'synonym', word: 'daystar' },
          ],
        }
      : null,
};

function RootLayout() {
  const [dictionary] = useState<Dictionary>(() => ({
    db: createTestDatabase(words, lexicon),
    mode: 'fts',
  }));
  return (
    <DictionaryContext.Provider value={dictionary}>
      <Stack screenOptions={{ headerShown: false }} />
    </DictionaryContext.Provider>
  );
}

async function openWordPage(key: string, page = 'word') {
  await renderRouter(
    {
      _layout: RootLayout,
      index: () => <Text>home</Text>,
      word: WordScreen,
      english: EnglishWordScreen,
    },
    { initialUrl: `/${page}?key=${encodeURIComponent(key)}` },
  );
}

describe('word page', () => {
  it('shows every meaning, the spelling and the part of speech', async () => {
    await openWordPage('ፀሐይ|noun');
    expect(await screen.findByText('a hidden fourth meaning')).toBeTruthy();
    expect(screen.getAllByText('tsehay').length).toBeGreaterThan(0);
    expect(screen.getAllByText('noun').length).toBeGreaterThan(0);
  });

  it('shows examples, without notes about the sources', async () => {
    await openWordPage('ፀሐይ|noun');
    expect(await screen.findByText('The sun came out.')).toBeTruthy();
    expect(screen.queryByText(/Source|WordNet|Scholarly/)).toBeNull();
  });

  it('groups related words, and opens them', async () => {
    await openWordPage('ፀሐይ|noun');
    expect(await screen.findByText('Similar meaning')).toBeTruthy();
    expect(screen.getByText('Other spellings and forms')).toBeTruthy();
    await fireEvent.press(screen.getByRole('link', { name: /^ጀምበር/ }));
    expect(screen).toHaveSearchParams({ key: 'ጀምበር|noun' });
  });

  it('leads from an alternative spelling to the main word', async () => {
    await openWordPage('ጸሐይ|noun');
    expect(await screen.findByText('Main word')).toBeTruthy();
    expect(screen.getByRole('link', { name: /^ፀሐይ/ })).toBeTruthy();
  });

  it('goes to search from a shared link, where there is no page to go back to', async () => {
    await openWordPage('ፀሐይ|noun');
    await act(async () => fireEvent.press(screen.getByRole('button', { name: 'Back' })));
    expect(screen).toHavePathname('/');
  });

  it('says so when the word does not exist', async () => {
    await openWordPage('የለም|noun');
    expect(await screen.findByText('This word isn’t in the dictionary')).toBeTruthy();
  });
});

describe('English on the word pages', () => {
  it('explains the main meaning of an Amharic word in English', async () => {
    await openWordPage('ፀሐይ|noun');
    expect(await screen.findByText('the star that gives light')).toBeTruthy();
    expect(screen.getByText('/sʌn/')).toBeTruthy();
    expect(screen.getByText('Synonyms')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Hear sun in English' })).toBeTruthy();
  });

  it('shows an English word with translations, definition, example and synonyms', async () => {
    await openWordPage('sun|noun', 'english');
    expect(await screen.findByText('/sʌn/')).toBeTruthy();
    expect(screen.getByText('the star that gives light')).toBeTruthy();
    expect(screen.getByText('The sun came out.', { exact: false })).toBeTruthy();
    // Every word shown can be opened, so one without a page is left out.
    expect(screen.queryByText('daystar')).toBeNull();
    expect(screen.getByRole('link', { name: /^ፀሐይ/ })).toBeTruthy();
    await fireEvent.press(screen.getByRole('link', { name: 'sunlight' }));
    expect(screen).toHaveSearchParams({ key: 'sunlight|noun' });
  });
});
