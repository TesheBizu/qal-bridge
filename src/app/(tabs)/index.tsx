import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { EntryRow } from '@/components/entry-row';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { useDictionary, useSearch } from '@/dictionary';
import { fontFamily, hasEthiopic, useTheme } from '@/theme';

export default function SearchScreen() {
  const { colors, spacing, radius } = useTheme();
  const { mode } = useDictionary();
  const [query, setQuery] = useState('');
  const { results, resultsFor, error } = useSearch(query);
  const searching = query.trim().length > 0;
  const settled = resultsFor === query;
  const inputScript = hasEthiopic(query) ? 'ethiopic' : 'latin';

  return (
    <Screen title="Qal Bridge" subtitle="ቃል · Amharic ⇄ English dictionary">
      <View
        style={[
          styles.searchBox,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: radius.lg,
            paddingHorizontal: spacing.lg,
            gap: spacing.sm,
          },
        ]}>
        <Ionicons name="search" size={20} color={colors.textMuted} />
        <TextInput
          accessibilityLabel="Search words"
          placeholder="Search in English or አማርኛ"
          placeholderTextColor={colors.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          value={query}
          onChangeText={setQuery}
          style={[
            styles.input,
            { color: colors.text, fontFamily: fontFamily[inputScript].regular },
          ]}
        />
      </View>

      {searching ? (
        <View style={{ gap: spacing.sm }} accessibilityLabel="Search results">
          {results.map((entry) => (
            <EntryRow key={entry.id} entry={entry} />
          ))}
          {error ? (
            <ThemedText color="danger" style={styles.center}>
              Search failed: {error.message}
            </ThemedText>
          ) : settled && results.length === 0 ? (
            <ThemedText color="textMuted" style={styles.center}>
              No matches for “{query.trim()}”
            </ThemedText>
          ) : null}
        </View>
      ) : (
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.xl },
          ]}>
          <ThemedText variant="caption" color="textMuted" weight="semibold">
            WORD OF THE DAY
          </ThemedText>
          <ThemedText variant="headword" color="primary">
            ድልድይ
          </ThemedText>
          <ThemedText variant="label" color="textMuted">
            dəldəy · noun
          </ThemedText>
          <ThemedText>bridge</ThemedText>
          <View
            style={[
              styles.accentBar,
              { backgroundColor: colors.accent, borderRadius: radius.pill },
            ]}
          />
        </View>
      )}

      {__DEV__ ? (
        <ThemedText variant="caption" color="textMuted" style={styles.center}>
          Offline search · {mode === 'fts' ? 'FTS5 full-text index' : 'prefix index (no FTS5)'}
        </ThemedText>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  searchBox: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, minHeight: 52 },
  input: { flex: 1, fontSize: 16, paddingVertical: 12 },
  card: { gap: 4 },
  accentBar: { width: 40, height: 4, marginTop: 12 },
  center: { textAlign: 'center' },
});
