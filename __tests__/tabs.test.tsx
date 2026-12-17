import { screen } from '@testing-library/react-native';
import { Slot } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';

import TabLayout from '@/app/(tabs)/_layout';
import FavoritesScreen from '@/app/(tabs)/favorites';
import HistoryScreen from '@/app/(tabs)/history';
import SearchScreen from '@/app/(tabs)/index';
import PracticeScreen from '@/app/(tabs)/practice';
import SettingsScreen from '@/app/(tabs)/settings';

import { TestDictionaryProvider } from './helpers/dictionary';

function RootLayout() {
  return (
    <TestDictionaryProvider>
      <Slot />
    </TestDictionaryProvider>
  );
}

const routes = {
  _layout: RootLayout,
  '(tabs)/_layout': TabLayout,
  '(tabs)/index': SearchScreen,
  '(tabs)/favorites': FavoritesScreen,
  '(tabs)/history': HistoryScreen,
  '(tabs)/practice': PracticeScreen,
  '(tabs)/settings': SettingsScreen,
};

describe('tab navigation', () => {
  it('opens on the search screen', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    expect(screen).toHavePathname('/');
    expect(screen.getByLabelText('Search words')).toBeTruthy();
  });

  it('shows five icons, and the Amharic name of the open tab only', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    for (const label of [
      'Search, ፍለጋ',
      'Favorites, ተወዳጆች',
      'History, ታሪክ',
      'Practice, ልምምድ',
      'Settings, ቅንብሮች',
    ]) {
      expect(screen.getByLabelText(label)).toBeTruthy();
    }
    expect(screen.getByText('ፍለጋ')).toBeTruthy();
    expect(screen.queryByText('ልምምድ')).toBeNull();
  });

  it.each([
    ['/favorites', 'No favorites yet'],
    ['/history', 'No words yet'],
    ['/practice', 'My favorites'],
  ])('%s shows its empty state', async (url, message) => {
    await renderRouter(routes, { initialUrl: url });
    expect(await screen.findByText(message)).toBeTruthy();
  });
});
