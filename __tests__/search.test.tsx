import { act, fireEvent, screen } from '@testing-library/react-native';
import { Slot } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { BackHandler } from 'react-native';

import SearchScreen from '@/app/(tabs)/index';

import { TestDictionaryProvider } from './helpers/dictionary';

function RootLayout() {
  return (
    <TestDictionaryProvider>
      <Slot />
    </TestDictionaryProvider>
  );
}

async function renderSearch() {
  await renderRouter({ _layout: RootLayout, index: SearchScreen }, { initialUrl: '/' });
}

describe('search screen', () => {
  it('shows the word of the day before anything is typed', async () => {
    await renderSearch();
    expect(await screen.findByText('Word of the day')).toBeTruthy();
  });

  it('finds a word typed in Ge’ez', async () => {
    await renderSearch();
    await fireEvent.changeText(screen.getByLabelText('Search words'), 'ሰላ');
    expect(await screen.findByText('ሰላም')).toBeTruthy();
    expect(screen.getByText('ሰላምታ')).toBeTruthy();
    expect(screen.getByText('peace; hello')).toBeTruthy();
    expect(screen.queryByText('Word of the day')).toBeNull();
  });

  it('finds a word typed in Latin transliteration', async () => {
    await renderSearch();
    await fireEvent.changeText(screen.getByLabelText('Search words'), 'qal');
    expect(await screen.findByText('ቃል')).toBeTruthy();
    expect(screen.getByText('word; promise')).toBeTruthy();
  });

  it('finds a word typed in English', async () => {
    await renderSearch();
    await fireEvent.changeText(screen.getByLabelText('Search words'), 'water');
    expect(await screen.findByText('ውሃ')).toBeTruthy();
  });

  it('offers close words for a typo', async () => {
    await renderSearch();
    await fireEvent.changeText(screen.getByLabelText('Search words'), 'watr');
    expect(await screen.findByText('Did you mean')).toBeTruthy();
    expect(screen.getByText('ውሃ')).toBeTruthy();
  });

  it('searches only the chosen direction', async () => {
    await renderSearch();
    await fireEvent.press(screen.getByRole('radio', { name: 'Amharic to English' }));
    await fireEvent.changeText(screen.getByLabelText('Search words'), 'bridge');
    expect(await screen.findByText('No matches for “bridge”')).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: 'English to Amharic' }));
    expect(await screen.findByText('ድልድይ')).toBeTruthy();
  });

  it('returns to the home page when the search is cleared', async () => {
    await renderSearch();
    await fireEvent.changeText(screen.getByLabelText('Search words'), 'water');
    await fireEvent.press(screen.getByLabelText('Clear search'));
    expect(await screen.findByText('Word of the day')).toBeTruthy();
    expect(screen.getByLabelText('Search words').props.value).toBe('');
  });

  it('closes the results with the Android Back button, then leaves Back alone', async () => {
    const add = jest.spyOn(BackHandler, 'addEventListener');
    const ours = () => add.mock.calls.filter(([event]) => event === 'hardwareBackPress').length;
    await renderSearch();
    const before = ours();
    await fireEvent.changeText(screen.getByLabelText('Search words'), 'water');
    expect(ours()).toBe(before + 1);
    const onBack = add.mock.calls[add.mock.calls.length - 1][1];
    let handled: boolean | null | undefined;
    await act(async () => {
      handled = onBack({} as never);
    });
    expect(handled).toBe(true);
    expect(screen.getByLabelText('Search words').props.value).toBe('');
    expect(ours()).toBe(before + 1);
    add.mockRestore();
  });

  it('looks up a word tapped on the home page', async () => {
    await renderSearch();
    await fireEvent.press(await screen.findByRole('button', { name: /^ውሃ, water/ }));
    expect(screen.getByLabelText('Search words').props.value).toBe('ውሃ');
    expect(await screen.findByText('wiha')).toBeTruthy();
  });

  it('says so when nothing matches', async () => {
    await renderSearch();
    await fireEvent.changeText(screen.getByLabelText('Search words'), 'zzzz');
    expect(await screen.findByText('No matches for “zzzz”')).toBeTruthy();
  });
});
