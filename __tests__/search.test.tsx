import { fireEvent, render, screen } from '@testing-library/react-native';

import SearchScreen from '@/app/(tabs)/index';

import { TestDictionaryProvider } from './helpers/dictionary';

async function renderSearch() {
  await render(
    <TestDictionaryProvider>
      <SearchScreen />
    </TestDictionaryProvider>,
  );
}

describe('search screen', () => {
  it('shows the word of the day before anything is typed', async () => {
    await renderSearch();
    expect(screen.getByText('WORD OF THE DAY')).toBeTruthy();
  });

  it('finds a word typed in Ge’ez', async () => {
    await renderSearch();
    await fireEvent.changeText(screen.getByLabelText('Search words'), 'ሰላ');
    expect(await screen.findByText('ሰላም')).toBeTruthy();
    expect(screen.getByText('ሰላምታ')).toBeTruthy();
    expect(screen.getByText('peace; hello')).toBeTruthy();
    expect(screen.queryByText('WORD OF THE DAY')).toBeNull();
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

  it('says so when nothing matches', async () => {
    await renderSearch();
    await fireEvent.changeText(screen.getByLabelText('Search words'), 'zzzz');
    expect(await screen.findByText('No matches for “zzzz”')).toBeTruthy();
  });
});
