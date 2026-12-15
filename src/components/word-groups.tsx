import { Pressable, StyleSheet, View } from 'react-native';

import { shortMeaning, useEntries, WORD_GROUPS, type WordGroup } from '@/dictionary';
import { useTheme } from '@/theme';

import { ThemedText } from './themed-text';

type SelectWord = { onSelect: (amharic: string) => void };

/** Everyday words to explore before typing anything. */
export function WordGroups({ onSelect }: SelectWord) {
  return WORD_GROUPS.map((group) => <Group key={group.title} group={group} onSelect={onSelect} />);
}

function Group({ group, onSelect }: SelectWord & { group: WordGroup }) {
  const { colors, spacing, radius } = useTheme();
  const entries = useEntries(group.keys);
  if (entries.length === 0) return null;

  return (
    <View style={{ gap: spacing.md }}>
      <ThemedText variant="title" accessibilityRole="header">
        {group.title}
      </ThemedText>
      <View style={[styles.grid, { gap: spacing.sm }]}>
        {entries.map((entry) => (
          <Pressable
            key={entry.key}
            accessibilityRole="button"
            accessibilityLabel={`${entry.amharic}, ${shortMeaning(entry.english)}`}
            android_ripple={{ color: colors.border, foreground: true }}
            onPress={() => onSelect(entry.amharic)}
            style={({ pressed }) => [
              styles.tile,
              {
                backgroundColor: pressed ? colors.border : colors.surfaceMuted,
                borderRadius: radius.lg,
                paddingHorizontal: spacing.lg,
                paddingVertical: spacing.md,
              },
            ]}>
            <ThemedText variant="headword" color="primary" numberOfLines={1}>
              {entry.amharic}
            </ThemedText>
            <ThemedText variant="label" color="textMuted" numberOfLines={1}>
              {shortMeaning(entry.english)}
            </ThemedText>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  // Two to a row on phones, three on wider screens.
  tile: { overflow: 'hidden', flexGrow: 1, flexBasis: '30%', minWidth: 130 },
});
