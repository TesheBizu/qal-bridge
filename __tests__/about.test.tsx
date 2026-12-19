import { fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import type { ReactNode } from 'react';
import { Linking } from 'react-native';

import SettingsScreen from '@/app/(tabs)/settings';
import AboutScreen from '@/app/about';

import { intro } from '@/user';

import { TestDictionaryProvider } from './helpers/dictionary';

function Dictionary({ children }: { children: ReactNode }) {
  return <TestDictionaryProvider>{children}</TestDictionaryProvider>;
}

const open = (url: string) =>
  renderRouter(
    { settings: SettingsScreen, about: AboutScreen },
    { initialUrl: url, wrapper: Dictionary },
  );

describe('about', () => {
  it('opens from Settings', async () => {
    await open('/settings');
    expect(screen.getByRole('header', { name: 'Theme' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('link', { name: 'About Qal Bridge' }));
    expect(screen).toHavePathname('/about');
    expect(await screen.findByRole('header', { name: 'Qal Bridge' })).toBeTruthy();
  });

  it('shows the version, the word counts and the sources with their licenses', async () => {
    await open('/about');
    expect(screen.getByText(/^Version \d+\.\d+\.\d+$/)).toBeTruthy();
    expect(await screen.findByRole('link', { name: /^Test fixtures, CC0/ })).toBeTruthy();
    expect(screen.getByText('Amharic words')).toBeTruthy();
    expect(screen.getByText('Works offline')).toBeTruthy();
  });

  it('can show the intro again', async () => {
    intro.set('seen');
    await open('/about');
    await fireEvent.press(screen.getByRole('button', { name: 'See the intro again' }));
    expect(intro.get()).toBe('new');
  });

  it('links to the code and to a new issue for wrong translations', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await open('/about');
    await fireEvent.press(screen.getByRole('link', { name: /^Report a wrong translation/ }));
    expect(openURL).toHaveBeenCalledWith('https://github.com/TesheBizu/qal-bridge/issues/new');
    await fireEvent.press(screen.getByRole('link', { name: /^Teshome Bizuayehu/ }));
    expect(openURL).toHaveBeenLastCalledWith('https://github.com/TesheBizu/qal-bridge');
    // The test source points to https://example.com, so it opens too; nothing else does.
    for (const [url] of openURL.mock.calls) expect(url).toMatch(/^https:\/\//);
  });
});
