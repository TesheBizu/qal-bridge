import { Pressable, StyleSheet } from 'react-native';

import { touchTarget, useTheme } from '@/theme';

import { ThemedText } from './themed-text';

type ActionButtonProps = {
  label: string;
  accessibilityLabel?: string;
  onPress: () => void;
  /** Outlined, for the less important of two actions. */
  quiet?: boolean;
  /** As small as its text allows. */
  compact?: boolean;
};

export function ActionButton({
  label,
  accessibilityLabel = label,
  onPress,
  quiet = false,
  compact = false,
}: ActionButtonProps) {
  const { colors, radius, spacing } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      android_ripple={{ color: quiet ? colors.border : colors.heroRaised, foreground: true }}
      onPress={onPress}
      hitSlop={compact ? 6 : undefined}
      style={({ pressed }) => [
        styles.button,
        {
          borderRadius: radius.md,
          borderColor: quiet ? colors.border : colors.primary,
          backgroundColor: quiet ? colors.background : colors.primary,
          paddingHorizontal: spacing.lg,
        },
        compact && styles.compact,
        pressed && { opacity: 0.85 },
      ]}>
      <ThemedText weight="semibold" color={quiet ? 'text' : 'onPrimary'}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: touchTarget - 2,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  compact: { minHeight: 36, alignSelf: 'flex-start' },
});
