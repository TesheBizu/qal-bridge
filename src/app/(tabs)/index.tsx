import { useFocusEffect } from 'expo-router';
import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { BackHandler, Keyboard, View } from 'react-native';

import { WordItemRow } from '@/components/entry-row';
import { BrandMark } from '@/components/brand-mark';
import { FidelKeyboard } from '@/components/fidel-keyboard';
import { HideTabsContext } from '@/components/hide-tabs';
import { LanguagePicker } from '@/components/language-picker';
import { Screen } from '@/components/screen';
import { SearchField, type SearchInput } from '@/components/search-field';
import { ThemedText } from '@/components/themed-text';
import { WordOfTheDay } from '@/components/word-of-the-day';
import { useBrowse, useSearch, type Language, type WordItem } from '@/dictionary';
import { useTheme } from '@/theme';

/** Time for the field to take its new keyboard setting before it is focused again. */
const KEYBOARD_SWITCH_MS = 80;

const keyOf = (item: WordItem) => item.entry.key;

export default function SearchScreen() {
  const [query, setQuery] = useState('');
  const [language, setLanguage] = useState<Language>('en');
  /** In Amharic, the app's own keyboard is used until the person asks for the phone's. */
  const [phoneKeys, setPhoneKeys] = useState(false);
  const [keysOpen, setKeysOpen] = useState(false);
  const input = useRef<SearchInput>(null);
  const browse = useBrowse(language);
  const searching = query.trim().length > 0;
  const fidelKeys = language === 'am' && !phoneKeys;
  const fidelOpen = fidelKeys && keysOpen;

  const hideTabs = useContext(HideTabsContext);
  useEffect(() => {
    hideTabs(fidelOpen);
    return () => hideTabs(false);
  }, [hideTabs, fidelOpen]);

  const closeKeys = () => {
    setKeysOpen(false);
    input.current?.blur();
  };

  // Android's Back button closes the keyboard, then the results, and only then the app.
  useFocusEffect(
    useCallback(() => {
      if (!searching && !fidelOpen) return;
      const listener = BackHandler.addEventListener('hardwareBackPress', () => {
        if (fidelOpen) {
          setKeysOpen(false);
          input.current?.blur();
        } else {
          Keyboard.dismiss();
          setQuery('');
        }
        return true;
      });
      return () => listener.remove();
    }, [searching, fidelOpen]),
  );

  // Coming back from a word shows the results, not the keyboard.
  useFocusEffect(useCallback(() => () => setKeysOpen(false), []));

  const changeLanguage = (next: Language) => {
    if (next === language) return;
    Keyboard.dismiss();
    setLanguage(next);
    setPhoneKeys(false);
    setKeysOpen(next === 'am');
  };

  const switchToPhoneKeyboard = () => {
    closeKeys();
    setPhoneKeys(true);
    setTimeout(() => input.current?.focus(), KEYBOARD_SWITCH_MS);
  };

  return (
    <Screen
      title="Qal Bridge"
      // The logo has the letters already.
      amharic=" "
      heading={<BrandHeading />}
      compact={searching || fidelOpen}
      scrollKey={`${language}:${query}`}
      onScrollStart={closeKeys}
      header={
        <>
          <SearchField
            ref={input}
            language={language}
            fidelKeys={fidelKeys}
            active={fidelOpen}
            onFocus={() => setKeysOpen(true)}
            value={query}
            onChangeText={setQuery}
          />
          <LanguagePicker value={language} onChange={changeLanguage} />
        </>
      }
      list={{
        items: searching ? [] : browse.items,
        keyOf,
        renderItem: (item, index) => <WordItemRow item={item} divided={index > 0} />,
        onEndReached: () => {
          if (!searching) browse.loadMore();
        },
      }}
      footer={
        fidelOpen ? (
          <FidelKeyboard
            value={query}
            onChangeText={setQuery}
            onHide={closeKeys}
            onUsePhoneKeyboard={switchToPhoneKeyboard}
          />
        ) : null
      }>
      {searching ? (
        <Results query={query} language={language} />
      ) : (
        <WordOfTheDay language={language} />
      )}
    </Screen>
  );
}

function BrandHeading() {
  const { spacing } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.lg }}>
      <BrandMark />
      <ThemedText color="onHeroMuted" style={{ flex: 1 }}>
        {'Amharic and English\ndictionary'}
      </ThemedText>
    </View>
  );
}

function Results({ query, language }: { query: string; language: Language }) {
  const { spacing } = useTheme();
  const { matches, similar, resultsFor, complete, error } = useSearch(query, language);
  const settled = complete && resultsFor.query === query && resultsFor.language === language;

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
        message="Check the spelling, or try a shorter part of the word."
      />
    );
  }
  // Never show rows of the other language while the new ones load.
  if (resultsFor.language !== language) return null;
  return (
    <View accessibilityLabel="Search results" style={{ gap: spacing.lg }}>
      <WordList items={matches} query={query} />
      {similar.length > 0 ? (
        <View style={{ paddingTop: spacing.lg }}>
          <ThemedText variant="title" accessibilityRole="header">
            {matches.length > 0 ? 'Similar words' : 'Did you mean'}
          </ThemedText>
          <WordList items={similar} />
        </View>
      ) : null}
    </View>
  );
}

function WordList({ items, query }: { items: WordItem[]; query?: string }) {
  if (items.length === 0) return null;
  return (
    <View>
      {items.map((item, index) => (
        <WordItemRow key={keyOf(item)} item={item} query={query} divided={index > 0} />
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
