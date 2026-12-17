import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ActionButton } from '@/components/action-button';
import { EmptyState } from '@/components/empty-state';
import { WordItemRow } from '@/components/entry-row';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { useWordItems, type WordItem } from '@/dictionary';
import { useTheme } from '@/theme';
import { dayLabel, history, refId, useStored } from '@/user';

export default function HistoryScreen() {
  const { spacing } = useTheme();
  const opened = useStored(history);
  const items = useWordItems(opened);
  const [asking, setAsking] = useState(false);

  if (opened.length === 0) {
    return (
      <Screen title="History" amharic="ታሪክ">
        <EmptyState
          letters={['ታ', 'ሪ', 'ክ']}
          title="No words yet"
          message="Words you open will be listed here, newest first."
          action={{ label: 'Find a word', href: '/' }}
        />
      </Screen>
    );
  }

  const times = new Map(opened.map((word) => [refId(word), word.at]));
  const now = new Date();
  const dayOf = (item: WordItem | undefined) => {
    const at = item && times.get(idOf(item));
    return at === undefined ? '' : dayLabel(at, now);
  };

  return (
    <Screen
      title="History"
      amharic="ታሪክ"
      action={
        asking ? undefined : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear history"
            hitSlop={14}
            onPress={() => setAsking(true)}
            style={({ pressed }) => pressed && { opacity: 0.6 }}>
            <ThemedText variant="caption" weight="medium" color="onHero">
              Clear history
            </ThemedText>
          </Pressable>
        )
      }
      list={{
        items: items ?? [],
        keyOf: idOf,
        renderItem: (item, index) => {
          const day = dayOf(item);
          const first = day !== dayOf(items?.[index - 1]);
          return (
            <View>
              {first ? (
                <ThemedText
                  variant="title"
                  accessibilityRole="header"
                  style={{ paddingTop: index > 0 ? spacing.xl : 0 }}>
                  {day}
                </ThemedText>
              ) : null}
              <WordItemRow item={item} divided={!first} />
            </View>
          );
        },
      }}>
      {asking ? (
        <View style={{ gap: spacing.md }}>
          <ThemedText weight="medium">Clear the whole history? Favorites stay.</ThemedText>
          <View style={[styles.actions, { gap: spacing.md }]}>
            <ActionButton
              compact
              label="Clear"
              accessibilityLabel="Yes, clear the history"
              onPress={() => {
                history.set([]);
                setAsking(false);
              }}
            />
            <ActionButton compact quiet label="Cancel" onPress={() => setAsking(false)} />
          </View>
        </View>
      ) : null}
    </Screen>
  );
}

const idOf = (item: WordItem) => refId({ language: item.language, key: item.entry.key });

const styles = StyleSheet.create({ actions: { flexDirection: 'row' } });
