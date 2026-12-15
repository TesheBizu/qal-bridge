import { StyleSheet, View } from 'react-native';

import { highlightParts, type Entry } from '@/dictionary';
import { useTheme } from '@/theme';

import { ThemedText } from './themed-text';

type EntryRowProps = {
  entry: Entry;
  /** Emphasizes the words of the meaning that match. */
  query?: string;
  /** Draws a line above, between rows of a list. */
  divided?: boolean;
};

/** One search result: headword and spelling, part of speech, then the meaning. */
export function EntryRow({ entry, query = '', divided = false }: EntryRowProps) {
  const { colors, spacing } = useTheme();
  const parts = highlightParts(entry.english, query);
  return (
    <View
      accessible
      accessibilityLabel={`${entry.amharic}, ${entry.transliteration}, ${entry.partOfSpeech}: ${entry.english}`}
      style={[
        { paddingVertical: spacing.lg, gap: spacing.xs },
        divided && { borderTopWidth: 1, borderColor: colors.border },
      ]}>
      <View style={[styles.headline, { columnGap: spacing.md }]}>
        <ThemedText variant="headword" color="primary">
          {entry.amharic}
        </ThemedText>
        <ThemedText color="textMuted" style={styles.spelling}>
          {entry.transliteration}
        </ThemedText>
        <ThemedText variant="caption" color="textMuted">
          {entry.partOfSpeech}
        </ThemedText>
      </View>
      <ThemedText>
        {parts.some((part) => part.match)
          ? parts.map((part, index) =>
              part.match ? (
                <ThemedText key={index} weight="bold">
                  {part.text}
                </ThemedText>
              ) : (
                part.text
              ),
            )
          : entry.english}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  headline: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap' },
  spelling: { flexGrow: 1, flexShrink: 1 },
});
