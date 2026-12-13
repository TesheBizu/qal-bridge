import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, TextInput, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { fontFamily, useTheme } from '@/theme';

export default function SearchScreen() {
  const { colors, spacing, radius } = useTheme();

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
          style={[styles.input, { color: colors.text, fontFamily: fontFamily.latin.regular }]}
        />
      </View>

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
          style={[styles.accentBar, { backgroundColor: colors.accent, borderRadius: radius.pill }]}
        />
      </View>

      <ThemedText variant="caption" color="textMuted" style={styles.note}>
        Search goes live once the dictionary data is in place.
      </ThemedText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  searchBox: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, minHeight: 52 },
  input: { flex: 1, fontSize: 16, paddingVertical: 12 },
  card: { gap: 4 },
  accentBar: { width: 40, height: 4, marginTop: 12 },
  note: { textAlign: 'center' },
});
