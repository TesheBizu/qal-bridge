import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { touchTarget, useTheme } from '@/theme';

import { ThemedText } from './themed-text';

type ConfirmDialogProps = {
  visible: boolean;
  icon: ComponentProps<typeof Ionicons>['name'];
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
};

/**
 * A small window that blocks the screen until the person decides about
 * something that cannot be undone. Back and a tap outside both cancel.
 */
export function ConfirmDialog({
  visible,
  icon,
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const { colors, radius, spacing } = useTheme();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onCancel}>
      <View style={[styles.screen, { padding: spacing.xl }]}>
        <Pressable
          // Screen readers use the Cancel button.
          accessible={false}
          aria-hidden
          tabIndex={-1}
          onPress={onCancel}
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]}
        />
        <View
          accessibilityViewIsModal
          style={[
            styles.window,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.xl,
              padding: spacing.xl,
              gap: spacing.sm,
            },
          ]}>
          <View style={[styles.icon, { backgroundColor: colors.surfaceMuted }]}>
            <Ionicons name={icon} size={24} color={colors.danger} aria-hidden />
          </View>
          <ThemedText variant="title" accessibilityRole="header" style={styles.centered}>
            {title}
          </ThemedText>
          <ThemedText color="textMuted" style={styles.centered}>
            {message}
          </ThemedText>
          <View style={[styles.buttons, { gap: spacing.md, marginTop: spacing.md }]}>
            {[
              { label: 'Cancel', onPress: onCancel, main: false },
              { label: confirmLabel, onPress: onConfirm, main: true },
            ].map(({ label, onPress, main }) => (
              <Pressable
                key={label}
                accessibilityRole="button"
                accessibilityLabel={label}
                onPress={onPress}
                style={({ pressed }) => [
                  styles.button,
                  {
                    borderRadius: radius.md,
                    backgroundColor: main ? colors.danger : colors.surfaceMuted,
                  },
                  pressed && { opacity: 0.8 },
                ]}>
                <ThemedText weight="semibold" color={main ? 'onPrimary' : 'text'}>
                  {label}
                </ThemedText>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  window: { width: '100%', maxWidth: 340, borderWidth: 1, alignItems: 'center' },
  icon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centered: { textAlign: 'center' },
  buttons: { flexDirection: 'row', alignSelf: 'stretch' },
  button: { flex: 1, minHeight: touchTarget, alignItems: 'center', justifyContent: 'center' },
});
