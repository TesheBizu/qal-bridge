import Constants from 'expo-constants';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme';

type Row = { label: string; value: string };

export default function SettingsScreen() {
  const { colors, spacing, radius } = useTheme();
  const rows: Row[] = [
    { label: 'Theme', value: 'System' },
    { label: 'Version', value: Constants.expoConfig?.version ?? '0.0.0' },
    { label: 'Dictionary data', value: 'Wiktionary (CC BY-SA 4.0)' },
  ];

  return (
    <Screen title="Settings" subtitle="ቅንብሮች">
      <View
        style={[
          styles.group,
          { backgroundColor: colors.surface, borderRadius: radius.lg, borderColor: colors.border },
        ]}>
        {rows.map((row, i) => (
          <View
            key={row.label}
            style={[
              styles.row,
              { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.md },
              i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
            ]}>
            <ThemedText>{row.label}</ThemedText>
            <ThemedText color="textMuted" style={styles.value}>
              {row.value}
            </ThemedText>
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 48,
  },
  value: { flexShrink: 1, textAlign: 'right' },
});
