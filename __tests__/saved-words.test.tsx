import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import type { ReactNode } from 'react';
import { StyleSheet, Text } from 'react-native';

import FavoritesScreen from '@/app/(tabs)/favorites';
import HistoryScreen from '@/app/(tabs)/history';
import PracticeScreen from '@/app/(tabs)/practice';
import SettingsScreen from '@/app/(tabs)/settings';
import EnglishWordScreen from '@/app/english';
import WordScreen from '@/app/word';
import type { EnglishLexicon } from '@/dictionary/english-words';
import { colors } from '@/theme';
import { addToHistory, appearance, cardProgress, favorites, history, toggleFavorite } from '@/user';

import { TestDictionaryProvider } from './helpers/dictionary';

jest.mock('expo-speech', () => ({ speak: jest.fn(), stop: jest.fn() }));

/** Practice uses words with a definition. */
const lexicon: EnglishLexicon = {
  has: () => true,
  isCommon: () => true,
  pronounce: () => null,
  lookUp: () => ({ senses: [{ definition: 'a meaning' }], relations: [] }),
};

function Dictionary({ children }: { children: ReactNode }) {
  return <TestDictionaryProvider lexicon={lexicon}>{children}</TestDictionaryProvider>;
}

const open = (url: string) =>
  renderRouter(
    {
      index: () => <Text>home</Text>,
      favorites: FavoritesScreen,
      history: HistoryScreen,
      practice: PracticeScreen,
      settings: SettingsScreen,
      word: WordScreen,
      english: EnglishWordScreen,
    },
    { initialUrl: url, wrapper: Dictionary },
  );

beforeEach(() => {
  favorites.set([]);
  history.set([]);
  cardProgress.set({});
  appearance.set('system');
});

describe('favorites', () => {
  it('saves a word with the heart on its page, and records it in the history', async () => {
    await open(`/english?key=${encodeURIComponent('water|noun')}`);
    await fireEvent.press(await screen.findByRole('button', { name: 'Add water to favorites' }));
    expect(screen.getByRole('button', { name: 'Remove water from favorites' })).toBeTruthy();
    expect(favorites.get()).toMatchObject([{ language: 'en', key: 'water|noun' }]);
    expect(history.get()).toMatchObject([{ language: 'en', key: 'water|noun' }]);
  });

  it('lists words of both languages, and removes them', async () => {
    toggleFavorite({ language: 'en', key: 'water|noun' });
    toggleFavorite({ language: 'am', key: 'ቤት|noun' });
    await open('/favorites');
    expect(await screen.findByRole('link', { name: 'water, noun: ውሃ' })).toBeTruthy();
    expect(screen.getByRole('link', { name: /^ቤት/ })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Remove water from favorites' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Remove ቤት from favorites' }));
    expect(await screen.findByText('No favorites yet')).toBeTruthy();
  });
});

describe('history', () => {
  it('lists opened words by day, and clears only after asking', async () => {
    addToHistory({ language: 'en', key: 'water|noun' });
    toggleFavorite({ language: 'en', key: 'water|noun' });
    await open('/history');
    expect(await screen.findByText('Today')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Clear history' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
    expect(history.get()).toHaveLength(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Clear history' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Clear all' }));
    expect(await screen.findByText('No words yet')).toBeTruthy();
    expect(history.get()).toEqual([]);
    expect(favorites.get()).toMatchObject([{ key: 'water|noun' }]);
  });
});

describe('practice', () => {
  it('asks with choices, shows the right answer, and lists missed words', async () => {
    toggleFavorite({ language: 'en', key: 'water|noun' });
    await open('/practice');
    await fireEvent.press(await screen.findByRole('button', { name: 'Start My favorites' }));

    expect(screen.getByText('water')).toBeTruthy();
    const choices = screen
      .getAllByRole('button')
      .map((button) => String(button.props.accessibilityLabel))
      .filter((name) => /^[ሀ-፿ ]+$/.test(name));
    expect(choices).toContain('ውሃ');
    expect(choices.length).toBeGreaterThan(1);

    const wrong = choices.find((name) => name !== 'ውሃ') ?? '';
    await fireEvent.press(screen.getByRole('button', { name: wrong }));
    expect(screen.getByText('Not quite. The answer is ውሃ.')).toBeTruthy();
    expect(cardProgress.get()).toMatchObject({ 'en:water|noun': { box: 0 } });

    await fireEvent.press(screen.getByRole('button', { name: 'See my score' }));
    expect(screen.getByText('0 of 1')).toBeTruthy();
    expect(await screen.findByRole('link', { name: 'water, noun: ውሃ' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Back to levels' }));
    expect(screen.getByText('0 of 1 learned')).toBeTruthy();
  });

  it('can ask in Amharic, and counts a right answer', async () => {
    toggleFavorite({ language: 'en', key: 'water|noun' });
    await open('/practice');
    await fireEvent.press(await screen.findByRole('radio', { name: 'Amharic words first' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Start My favorites' }));
    expect(screen.getByText('ውሃ')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'water' }));
    expect(screen.getByText('Correct!')).toBeTruthy();
    expect(cardProgress.get()).toMatchObject({ 'en:water|noun': { box: 1 } });

    await fireEvent.press(screen.getByRole('button', { name: 'See my score' }));
    expect(screen.getByText('+1 learned')).toBeTruthy();
    expect(screen.getByText('1 of 1 learned')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Next round' }));
    expect(screen.getByText('1 of 1')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Stop' }));
    expect(screen.getByRole('button', { name: 'Continue My favorites' })).toBeTruthy();
    expect(screen.getByText('1 of 1 learned')).toBeTruthy();
  });
});

describe('theme', () => {
  it('switches at once and is remembered', async () => {
    await open('/settings');
    const colorOfTitle = () =>
      StyleSheet.flatten(screen.getByText('Theme').props.style).color as string;
    await fireEvent.press(await screen.findByRole('radio', { name: 'Dark' }));
    expect(colorOfTitle()).toBe(colors.dark.text);
    expect(localStorage.getItem('appearance')).toBe('"dark"');
    await act(async () => appearance.set('light'));
    expect(colorOfTitle()).toBe(colors.light.text);
  });
});
