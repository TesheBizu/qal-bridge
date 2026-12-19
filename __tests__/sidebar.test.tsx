import { fireEvent, screen } from '@testing-library/react-native';
import { Slot } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { useWindowDimensions } from 'react-native';

import TabLayout from '@/app/(tabs)/_layout';
import FavoritesScreen from '@/app/(tabs)/favorites';
import HistoryScreen from '@/app/(tabs)/history';
import SearchScreen from '@/app/(tabs)/index';
import PracticeScreen from '@/app/(tabs)/practice';
import SettingsScreen from '@/app/(tabs)/settings';
import { wideBreakpoint } from '@/theme';

import { TestDictionaryProvider } from './helpers/dictionary';

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: jest.fn(),
}));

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

describe('wide layout', () => {
  beforeEach(() => {
    jest.mocked(useWindowDimensions).mockReturnValue({
      width: wideBreakpoint + 200,
      height: 800,
      scale: 1,
      fontScale: 1,
    });
  });

  it('has a side menu with both names of every page, and it navigates', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(5);
    for (const name of ['Search', 'Favorites', 'History', 'Practice', 'Settings']) {
      expect(screen.getAllByText(name).length).toBeGreaterThan(0);
    }
    expect(screen.getByRole('tab', { name: 'Search, ፍለጋ', selected: true })).toBeTruthy();

    await fireEvent.press(screen.getByRole('tab', { name: 'Settings, ቅንብሮች' }));
    expect(screen).toHavePathname('/settings');
    expect(screen.getByRole('tab', { name: 'Settings, ቅንብሮች', selected: true })).toBeTruthy();
  });
});
