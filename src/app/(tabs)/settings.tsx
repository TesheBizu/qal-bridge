import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { ActionButton } from '@/components/action-button';
import { Screen } from '@/components/screen';
import { SegmentedControl, type Segment } from '@/components/segmented-control';
import { ThemedText } from '@/components/themed-text';
import { changeReminder, reminder, REMINDER_SUPPORTED, type Reminder } from '@/reminder';
import { touchTarget, useTheme } from '@/theme';
import { appearance, type Appearance, useStored } from '@/user';

const THEMES: readonly Segment<Appearance>[] = [
  { value: 'system', label: 'Automatic', accessibilityLabel: 'Same as the device' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

const REMINDERS: readonly Segment<Reminder>[] = [
  { value: 'off', label: 'Off', accessibilityLabel: 'No notification' },
  { value: 'en', label: 'English', accessibilityLabel: 'English word' },
  { value: 'am', label: 'አማርኛ', accessibilityLabel: 'Amharic word' },
];

export default function SettingsScreen() {
  const { colors, spacing } = useTheme();

  return (
    <Screen title="Settings" amharic="ቅንብሮች">
      <View style={{ gap: spacing.md }}>
        <ThemedText variant="title" accessibilityRole="header">
          Theme
        </ThemedText>
        <SegmentedControl
          label="Theme"
          options={THEMES}
          value={useStored(appearance)}
          onChange={appearance.set}
        />
      </View>
      {REMINDER_SUPPORTED ? <ReminderChoice /> : null}
      <Pressable
        accessibilityRole="link"
        accessibilityLabel="About Qal Bridge"
        onPress={() => router.push('/about')}
        style={({ pressed }) => [
          styles.row,
          styles.card,
          { backgroundColor: pressed ? colors.border : colors.surfaceMuted },
        ]}>
        <Ionicons name="information-circle-outline" size={22} color={colors.primary} aria-hidden />
        <View style={styles.grow}>
          <ThemedText weight="semibold">About Qal Bridge</ThemedText>
          <ThemedText variant="label" color="textMuted">
            Version, word sources and licenses
          </ThemedText>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} aria-hidden />
      </Pressable>
    </Screen>
  );
}

/** One notification a day, with only the word. */
function ReminderChoice() {
  const { spacing } = useTheme();
  const choice = useStored(reminder);
  const [blocked, setBlocked] = useState(false);
  return (
    <View style={{ gap: spacing.md }}>
      <ThemedText variant="title" accessibilityRole="header">
        Daily word notification
      </ThemedText>
      <SegmentedControl
        label="Daily word notification"
        options={REMINDERS}
        value={choice}
        onChange={async (next) => setBlocked(!(await changeReminder(next)))}
      />
      {blocked ? (
        <ActionButton
          quiet
          label="Allow notifications in settings"
          onPress={() => Linking.openSettings()}
        />
      ) : (
        <ThemedText variant="label" weight="regular" color="textMuted">
          Every day at 9:00. Tap it to see what the word means.
        </ThemedText>
      )}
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
  card: { borderRadius: 16, paddingHorizontal: 16 },
});
