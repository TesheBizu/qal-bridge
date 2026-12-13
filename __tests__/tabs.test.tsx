import { screen } from '@testing-library/react-native';
import { Slot } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';

import TabLayout from '@/app/(tabs)/_layout';
import CardsScreen from '@/app/(tabs)/cards';
import FavoritesScreen from '@/app/(tabs)/favorites';
import HistoryScreen from '@/app/(tabs)/history';
import SearchScreen from '@/app/(tabs)/index';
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
  '(tabs)/cards': CardsScreen,
  '(tabs)/settings': SettingsScreen,
};

describe('tab navigation', () => {
  it('opens on the search screen', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    expect(screen).toHavePathname('/');
    expect(screen.getByLabelText('Search words')).toBeTruthy();
  });

  it('shows all five tabs', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    for (const label of ['Search', 'Favorites', 'History', 'Cards', 'Settings']) {
      expect(screen.getAllByText(label).length).toBeGreaterThan(0);
    }
  });

  it.each([
    ['/favorites', 'No favorites yet'],
    ['/history', 'No searches yet'],
    ['/cards', 'No flashcards yet'],
  ])('%s shows its empty state', async (url, message) => {
    await renderRouter(routes, { initialUrl: url });
    expect(screen.getByText(message)).toBeTruthy();
  });
});
