import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { BackHandler, Keyboard, View } from 'react-native';

import { DirectionPicker } from '@/components/direction-picker';
import { EntryRow } from '@/components/entry-row';
import { Screen } from '@/components/screen';
import { SearchField } from '@/components/search-field';
import { ThemedText } from '@/components/themed-text';
import { WordGroups } from '@/components/word-groups';
import { WordOfTheDay } from '@/components/word-of-the-day';
import { useSearch, type Direction, type Entry } from '@/dictionary';
import { useTheme } from '@/theme';

export default function SearchScreen() {
  const [query, setQuery] = useState('');
  const [direction, setDirection] = useState<Direction>('both');
  const searching = query.trim().length > 0;

  // Android's Back button closes the results first, and only then the app.
  useFocusEffect(
    useCallback(() => {
      if (!searching) return;
      const listener = BackHandler.addEventListener('hardwareBackPress', () => {
        Keyboard.dismiss();
        setQuery('');
        return true;
      });
      return () => listener.remove();
    }, [searching]),
  );

  // A tapped word is Amharic, whatever direction was set before.
  const lookUp = (amharic: string) => {
    setDirection('both');
    setQuery(amharic);
  };

  return (
    <Screen
      title="Qal Bridge"
      amharic="ቃል ድልድይ"
      compact={searching}
      scrollKey={`${direction}:${query}`}
      header={
        <>
          <SearchField value={query} onChangeText={setQuery} />
          <DirectionPicker value={direction} onChange={setDirection} />
        </>
      }>
      {searching ? (
        <Results query={query} direction={direction} />
      ) : (
        <>
          <WordOfTheDay onSelect={lookUp} />
          <WordGroups onSelect={lookUp} />
        </>
      )}
    </Screen>
  );
}

function Results({ query, direction }: { query: string; direction: Direction }) {
  const { spacing } = useTheme();
  const { matches, similar, resultsFor, complete, error } = useSearch(query, direction);
  const settled = complete && resultsFor === query;

  if (error) {
    return (
      <Message
        title="Search stopped working"
        message={`Close the app and open it again. Details: ${error.message}`}
      />
    );
  }
  if (settled && matches.length === 0 && similar.length === 0) {
    return (
      <Message
        title={`No matches for “${query.trim()}”`}
        message={
          direction === 'both'
            ? 'Check the spelling, or try a shorter part of the word.'
            : 'Check the spelling, or choose Both to search the two languages.'
        }
      />
    );
  }
  return (
    <View accessibilityLabel="Search results" style={{ gap: spacing.lg }}>
      <EntryList entries={matches} query={query} />
      {similar.length > 0 ? (
        <View style={{ paddingTop: spacing.lg }}>
          <ThemedText variant="title" accessibilityRole="header">
            {matches.length > 0 ? 'Similar words' : 'Did you mean'}
          </ThemedText>
          <EntryList entries={similar} />
        </View>
      ) : null}
    </View>
  );
}

function EntryList({ entries, query }: { entries: Entry[]; query?: string }) {
  if (entries.length === 0) return null;
  return (
    <View>
      {entries.map((entry, index) => (
        <EntryRow key={entry.id} entry={entry} query={query} divided={index > 0} />
      ))}
    </View>
  );
}

function Message({ title, message }: { title: string; message: string }) {
  const { spacing } = useTheme();
  return (
    <View style={{ gap: spacing.sm, paddingTop: spacing.lg }}>
      <ThemedText variant="title">{title}</ThemedText>
      <ThemedText color="textMuted">{message}</ThemedText>
    </View>
  );
}
