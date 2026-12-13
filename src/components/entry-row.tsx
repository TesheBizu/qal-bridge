import { StyleSheet, View } from 'react-native';

import type { Entry } from '@/dictionary';
import { useTheme } from '@/theme';

import { ThemedText } from './themed-text';

/** One search result: headword, transliteration and part of speech, then the meaning. */
export function EntryRow({ entry }: { entry: Entry }) {
  const { colors, spacing, radius } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${entry.amharic}, ${entry.transliteration}, ${entry.partOfSpeech}: ${entry.english}`}
      style={[
        styles.row,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: radius.md,
          padding: spacing.lg,
        },
      ]}>
      <View style={[styles.headline, { gap: spacing.sm }]}>
        <ThemedText variant="title" color="primary">
          {entry.amharic}
        </ThemedText>
        <ThemedText variant="label" color="textMuted">
          {entry.transliteration} · {entry.partOfSpeech}
        </ThemedText>
      </View>
      <ThemedText>{entry.english}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { borderWidth: 1, gap: 2 },
  headline: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap' },
});
