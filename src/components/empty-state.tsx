import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import { ThemedText } from './themed-text';

type EmptyStateProps = {
  icon: ComponentProps<typeof Ionicons>['name'];
  title: string;
  message: string;
};

export function EmptyState({ icon, title, message }: EmptyStateProps) {
  const { colors, spacing, radius } = useTheme();
  return (
    <View style={[styles.container, { gap: spacing.sm, paddingVertical: spacing.xxxl }]}>
      <View
        style={[
          styles.iconCircle,
          { backgroundColor: colors.surfaceMuted, borderRadius: radius.pill },
        ]}>
        <Ionicons name={icon} size={32} color={colors.primary} accessibilityElementsHidden />
      </View>
      <ThemedText variant="title" style={styles.center}>
        {title}
      </ThemedText>
      <ThemedText color="textMuted" style={[styles.center, styles.message]}>
        {message}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  iconCircle: { width: 72, height: 72, alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
  message: { maxWidth: 320 },
});
