import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { DAILY_WORDS, pickForDay, useEntries } from '@/dictionary';
import { useTheme } from '@/theme';

import { ThemedText } from './themed-text';

/** The gold panel on the home screen. Tapping it looks the word up. */
export function WordOfTheDay({ onSelect }: { onSelect: (amharic: string) => void }) {
  const { colors, spacing, radius } = useTheme();
  const entries = useEntries(DAILY_WORDS);
  const [today] = useState(() => new Date());
  const entry = pickForDay(entries, today);

  return (
    <Pressable
      disabled={!entry}
      accessibilityRole="button"
      accessibilityLabel={
        entry
          ? `Word of the day: ${entry.amharic}, ${entry.transliteration}, ${entry.english}`
          : 'Word of the day'
      }
      android_ripple={{ color: colors.accent, foreground: true }}
      onPress={() => entry && onSelect(entry.amharic)}
      style={({ pressed }) => [
        styles.panel,
        {
          backgroundColor: colors.highlight,
          borderRadius: radius.xl,
          paddingHorizontal: spacing.lg + spacing.xs,
          paddingVertical: spacing.lg,
          opacity: pressed ? 0.85 : 1,
        },
      ]}>
      <ThemedText variant="label" color="onHighlight">
        Word of the day
      </ThemedText>
      {entry ? (
        <View>
          <ThemedText
            variant="feature"
            color="onHighlight"
            numberOfLines={1}
            adjustsFontSizeToFit
            style={styles.word}>
            {entry.amharic}
          </ThemedText>
          <View style={[styles.meaning, { columnGap: spacing.md }]}>
            <ThemedText variant="title" color="onHighlight" style={styles.shrink}>
              {entry.english}
            </ThemedText>
            <ThemedText color="onHighlight">{entry.transliteration}</ThemedText>
          </View>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Reserves the height, so the page does not jump when the word loads.
  panel: { minHeight: 158, overflow: 'hidden' },
  word: { marginTop: 2 },
  meaning: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline' },
  shrink: { flexShrink: 1 },
});
