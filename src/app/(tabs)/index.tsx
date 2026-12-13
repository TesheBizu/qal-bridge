import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme';

export default function Home() {
  const { colors, spacing } = useTheme();
  return (
    <View style={[styles.container, { backgroundColor: colors.background, gap: spacing.sm }]}>
      <ThemedText variant="display" color="primary">
        ቃል
      </ThemedText>
      <ThemedText variant="title">Qal Bridge</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
