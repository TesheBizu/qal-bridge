import { Pressable, StyleSheet, View } from 'react-native';

import {
  hasFidel,
  shortMeaning,
  type EnglishEntry,
  type Entry,
  type Language,
  type WordItem,
} from '@/dictionary';
import { touchTarget, useTheme } from '@/theme';

import { HeartButton } from './heart-button';
import { HighlightedText } from './highlighted-text';
import { SpeakButton } from './speak-button';
import { ThemedText } from './themed-text';
import { openEnglishWord, openWord } from './word-link';

type RowOptions = {
  /** Emphasizes the words of the meaning that match. */
  query?: string;
  /** Draws a line above, between rows of a list. */
  divided?: boolean;
  /** Shows the speaker and the heart. */
  actions?: boolean;
};

type ListRowProps = RowOptions & {
  language: Language;
  wordKey: string;
  word: string;
  /** Spelling or pronunciation. */
  aside: string;
  partOfSpeech: string;
  meaning: string;
  /** English text for the speaker button, if there is any. */
  spoken: string | null;
  onPress: () => void;
};

/** One word in a list: speaker, the word above its meaning, heart. Opens the word page. */
function ListRow({
  language,
  wordKey,
  word,
  aside,
  partOfSpeech,
  meaning,
  spoken,
  onPress,
  query = '',
  divided = false,
  actions = true,
}: ListRowProps) {
  const { colors, spacing } = useTheme();
  return (
    <View style={[styles.row, actions && { marginHorizontal: -spacing.md }]}>
      {actions ? (
        <View style={styles.speaker}>{spoken ? <SpeakButton text={spoken} /> : null}</View>
      ) : null}
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={[word, aside, `${partOfSpeech}: ${meaning}`].filter(Boolean).join(', ')}
        android_ripple={{ color: colors.border }}
        onPress={onPress}
        style={({ pressed }) => [
          styles.text,
          { paddingVertical: spacing.sm + 1, paddingLeft: actions ? spacing.xs : 0, gap: 2 },
          divided && { borderTopWidth: 1, borderColor: colors.border },
          pressed && { backgroundColor: colors.surfaceMuted },
        ]}>
        <View style={[styles.headline, { columnGap: spacing.sm }]}>
          <ThemedText variant="headword" color="primary" style={styles.shrink}>
            {word}
          </ThemedText>
          {aside ? (
            <ThemedText variant="label" weight="regular" color="textMuted" style={styles.shrink}>
              {aside}
            </ThemedText>
          ) : null}
          <ThemedText variant="caption" color="textMuted">
            {partOfSpeech}
          </ThemedText>
        </View>
        <HighlightedText text={meaning} query={query} numberOfLines={3} />
      </Pressable>
      {actions ? <HeartButton language={language} wordKey={wordKey} word={word} /> : null}
    </View>
  );
}

/** An Amharic word, with its English meanings below. */
export function EntryRow({ entry, ...options }: RowOptions & { entry: Entry }) {
  return (
    <ListRow
      {...options}
      language="am"
      wordKey={entry.key}
      word={entry.amharic}
      aside={entry.transliteration}
      partOfSpeech={entry.partOfSpeech}
      meaning={entry.english}
      spoken={spokenMeaning(entry.english)}
      onPress={() => openWord(entry.key)}
    />
  );
}

/** An English word, with its Amharic translations below. */
export function EnglishRow({ entry, ...options }: RowOptions & { entry: EnglishEntry }) {
  return (
    <ListRow
      {...options}
      language="en"
      wordKey={entry.key}
      word={entry.word}
      aside={entry.ipa && `/${entry.ipa}/`}
      partOfSpeech={entry.partOfSpeech}
      meaning={entry.amharic || 'No Amharic translation yet'}
      spoken={entry.word}
      onPress={() => openEnglishWord(entry.key)}
    />
  );
}

export function WordItemRow({ item, ...options }: RowOptions & { item: WordItem }) {
  return item.language === 'en' ? (
    <EnglishRow {...options} entry={item.entry} />
  ) : (
    <EntryRow {...options} entry={item.entry} />
  );
}

/** The main meaning as it should be read aloud, or null for notes like "plural of ማን". */
export function spokenMeaning(english: string): string | null {
  const meaning = shortMeaning(english);
  return meaning && !hasFidel(meaning) ? meaning : null;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  speaker: { width: touchTarget - 6 },
  text: { flex: 1, minHeight: touchTarget },
  headline: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap' },
  shrink: { flexShrink: 1 },
});
