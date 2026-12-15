import Ionicons from '@expo/vector-icons/Ionicons';
import Constants from 'expo-constants';
import { Children, Fragment, type ReactNode } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { useDictionary, useDictionaryInfo } from '@/dictionary';
import { touchTarget, useTheme } from '@/theme';

export default function SettingsScreen() {
  const { colors } = useTheme();
  const { mode } = useDictionary();
  const info = useDictionaryInfo();

  return (
    <Screen title="Settings" amharic="ቅንብሮች">
      <Group title="App">
        <Row label="Appearance" value="Same as device" />
        <Row label="Version" value={Constants.expoConfig?.version ?? '0.0.0'} />
      </Group>
      <Group title="Dictionary">
        <Row label="Words" value={info ? info.entries.toLocaleString('en') : ''} />
        <Row label="Works offline" value="Yes" />
        {__DEV__ ? (
          <Row
            label="Search index"
            value={mode === 'fts' ? 'FTS5 full text' : 'Prefix (no FTS5)'}
          />
        ) : null}
      </Group>
      {info ? (
        <Group title="Sources and licenses">
          {info.sources.map((source) => (
            <Pressable
              key={source.id}
              accessibilityRole="link"
              accessibilityLabel={`${source.name}, ${source.license}. Opens the website.`}
              onPress={() => Linking.openURL(source.url)}
              style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}>
              <View style={styles.grow}>
                <ThemedText>{source.name}</ThemedText>
                <ThemedText variant="label" color="textMuted">
                  {source.license}
                </ThemedText>
              </View>
              <Ionicons name="open-outline" size={18} color={colors.textMuted} aria-hidden />
            </Pressable>
          ))}
        </Group>
      ) : null}
    </Screen>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  const { colors, spacing, radius } = useTheme();
  return (
    <View style={{ gap: spacing.md }}>
      <ThemedText variant="title" accessibilityRole="header">
        {title}
      </ThemedText>
      <View
        style={{
          backgroundColor: colors.surfaceMuted,
          borderRadius: radius.lg,
          paddingHorizontal: spacing.lg,
        }}>
        {Children.toArray(children).map((row, index) => (
          <Fragment key={index}>
            {index > 0 ? <View style={{ height: 1, backgroundColor: colors.border }} /> : null}
            {row}
          </Fragment>
        ))}
      </View>
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <ThemedText style={styles.grow}>{label}</ThemedText>
      <ThemedText color="textMuted">{value}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: touchTarget + 4,
    paddingVertical: 12,
  },
  grow: { flex: 1 },
});
