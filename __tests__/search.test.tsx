import { act, fireEvent, screen, within } from '@testing-library/react-native';
import { router, Stack } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { BackHandler } from 'react-native';

import SearchScreen from '@/app/(tabs)/index';

import * as Speech from 'expo-speech';

import { TestDictionaryProvider } from './helpers/dictionary';

jest.mock('expo-speech', () => ({ speak: jest.fn(), stop: jest.fn() }));

function RootLayout() {
  return (
    <TestDictionaryProvider>
      <Stack />
    </TestDictionaryProvider>
  );
}

async function renderSearch() {
  await renderRouter(
    { _layout: RootLayout, index: SearchScreen, word: () => null, english: () => null },
    { initialUrl: '/' },
  );
}

describe('search screen', () => {
  it('shows the word of the day before anything is typed', async () => {
    await renderSearch();
    expect(await screen.findByText('Word of the day')).toBeTruthy();
  });

  it('lists every English word from A to Z, with the Amharic below', async () => {
    await renderSearch();
    const rows = await screen.findAllByRole('link', { name: /noun|verb|adjective/ });
    const names = rows.map((row) => String(row.props.accessibilityLabel));
    expect(names.slice(0, 2)).toEqual(['book, noun: መጽሐፍ', 'bread, noun: ዳቦ']);
  });

  it('lists Amharic words when Amharic is chosen', async () => {
    await renderSearch();
    await fireEvent.press(screen.getByRole('radio', { name: 'Amharic words first' }));
    expect(await screen.findByRole('link', { name: /^ሥራ, sira, noun: work; job/ })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'book, noun: መጽሐፍ' })).toBeNull();
  });

  it.each(['water', 'ውሃ', 'wiha'])('in English, "%s" shows English on top', async (typed) => {
    await renderSearch();
    await fireEvent.changeText(screen.getByLabelText('Search words'), typed);
    const results = await screen.findByLabelText('Search results');
    expect(await within(results).findByRole('link', { name: 'water, noun: ውሃ' })).toBeTruthy();
  });

  it.each(['water', 'ውሃ', 'wiha'])('in Amharic, "%s" shows Amharic on top', async (typed) => {
    await renderSearch();
    await fireEvent.press(screen.getByRole('radio', { name: 'Amharic words first' }));
    await fireEvent.changeText(screen.getByLabelText('Search words'), typed);
    const results = await screen.findByLabelText('Search results');
    expect(
      await within(results).findByRole('link', { name: 'ውሃ, wiha, noun: water' }),
    ).toBeTruthy();
  });

  it('reads the English word aloud', async () => {
    await renderSearch();
    await fireEvent.changeText(screen.getByLabelText('Search words'), 'water');
    const results = await screen.findByLabelText('Search results');
    await fireEvent.press(
      await within(results).findByRole('button', { name: 'Hear water in English' }),
    );
    expect(Speech.speak).toHaveBeenCalledWith(
      'water',
      expect.objectContaining({ language: 'en-US' }),
    );
  });

  it('opens the Amharic keyboard with Amharic, and types with it', async () => {
    await renderSearch();
    expect(screen.queryByLabelText('Amharic keyboard')).toBeNull();
    await fireEvent.press(screen.getByRole('radio', { name: 'Amharic words first' }));
    // ቤት: each letter, then its form.
    for (const key of ['በ', 'ቤ', 'ተ', 'ት']) {
      await fireEvent.press(screen.getByRole('button', { name: key }));
    }
    const field = screen.getByLabelText('Search words');
    expect(field.props.value).toBe('ቤት');
    expect(field.props.inputMode ?? field.props.showSoftInputOnFocus).not.toBe('text');
    expect(await screen.findByRole('link', { name: /^ቤት, bet/ })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Delete' }));
    expect(screen.getByLabelText('Search words').props.value).toBe('ቤ');
  });

  it('types letters of the same sound by holding a key', async () => {
    await renderSearch();
    await fireEvent.press(screen.getByRole('radio', { name: 'Amharic words first' }));
    await fireEvent(screen.getByRole('button', { name: 'ጸ' }), 'longPress');
    expect(screen.getByLabelText('Search words').props.value).toBe('ፀ');
    // ሀ has three twins, so the gold row asks which one.
    await fireEvent(screen.getByRole('button', { name: 'ሀ' }), 'longPress');
    await fireEvent.press(screen.getByRole('button', { name: 'ሐ' }));
    expect(screen.getByLabelText('Search words').props.value).toBe('ፀሐ');
  });

  it('closes the Amharic keyboard for the phone’s own, and with English', async () => {
    await renderSearch();
    await fireEvent.press(screen.getByRole('radio', { name: 'Amharic words first' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Phone keyboard' }));
    expect(screen.queryByLabelText('Amharic keyboard')).toBeNull();
    await fireEvent(screen.getByLabelText('Search words'), 'focus');
    expect(screen.queryByLabelText('Amharic keyboard')).toBeNull();
    await fireEvent.press(screen.getByRole('radio', { name: 'English words first' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Amharic words first' }));
    expect(screen.getByLabelText('Amharic keyboard')).toBeTruthy();
  });

  it('offers close words for a typo', async () => {
    await renderSearch();
    await fireEvent.changeText(screen.getByLabelText('Search words'), 'watr');
    expect(await screen.findByText('Did you mean')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'water, noun: ውሃ' })).toBeTruthy();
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

  it('opens the word page from the home page', async () => {
    await renderSearch();
    await fireEvent.press(await screen.findByRole('link', { name: 'book, noun: መጽሐፍ' }));
    expect(screen).toHavePathname('/english');
    expect(screen).toHaveSearchParams({ key: 'book|noun' });
  });

  it('opens the word page from a result, and keeps the search for the way back', async () => {
    await renderSearch();
    await fireEvent.changeText(screen.getByLabelText('Search words'), 'bridge');
    await fireEvent.press(await screen.findByRole('link', { name: 'bridge, noun: ድልድይ' }));
    expect(screen).toHaveSearchParams({ key: 'bridge|noun' });
    await act(async () => router.back());
    expect(screen.getByLabelText('Search words').props.value).toBe('bridge');
  });

  it('says so when nothing matches', async () => {
    await renderSearch();
    await fireEvent.changeText(screen.getByLabelText('Search words'), 'zzzz');
    expect(await screen.findByText('No matches for “zzzz”')).toBeTruthy();
  });
});
