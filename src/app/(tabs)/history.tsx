import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { WordItemRow } from '@/components/entry-row';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { useWordItems, type WordItem } from '@/dictionary';
import { touchTarget, useTheme } from '@/theme';
import { dayLabel, history, refId, useStored } from '@/user';

export default function HistoryScreen() {
  const { colors, spacing } = useTheme();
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
      floating={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear history"
          hitSlop={4}
          onPress={() => setAsking(true)}
          style={({ pressed }) => [
            styles.clear,
            { backgroundColor: colors.surface, borderColor: colors.border },
            pressed && { backgroundColor: colors.surfaceMuted },
          ]}>
          <Ionicons name="trash-outline" size={22} color={colors.danger} aria-hidden />
        </Pressable>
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
      <ConfirmDialog
        visible={asking}
        icon="trash-outline"
        title="Clear all history?"
        message="Every word leaves this list, also the ones with a heart. Your Favorites stay saved."
        confirmLabel="Clear all"
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false);
          history.set([]);
        }}
      />
    </Screen>
  );
}

const idOf = (item: WordItem) => refId({ language: item.language, key: item.entry.key });

const styles = StyleSheet.create({
  clear: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: touchTarget / 2,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 3px 10px rgba(0, 0, 0, 0.18)',
  },
});
