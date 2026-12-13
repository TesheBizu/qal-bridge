import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { maxContentWidth, useTheme } from '@/theme';

import { ThemedText } from './themed-text';

type ScreenProps = {
  title: string;
  /** Amharic title shown under the English one. */
  subtitle?: string;
  children?: ReactNode;
};

/** Page wrapper: safe area, background, title and a centered content column. */
export function Screen({ title, subtitle, children }: ScreenProps) {
  const { colors, spacing } = useTheme();
  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { padding: spacing.lg }]}
        keyboardShouldPersistTaps="handled">
        <View style={[styles.column, { gap: spacing.lg }]}>
          <View>
            <ThemedText variant="display" accessibilityRole="header">
              {title}
            </ThemedText>
            {subtitle ? (
              <ThemedText variant="label" color="textMuted">
                {subtitle}
              </ThemedText>
            ) : null}
          </View>
          {children}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scroll: { flexGrow: 1, alignItems: 'center' },
  column: { width: '100%', maxWidth: maxContentWidth, flexGrow: 1 },
});
