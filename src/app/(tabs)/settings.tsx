import Ionicons from '@expo/vector-icons/Ionicons';
import Constants from 'expo-constants';
import { Children, Fragment, useState, type ReactNode } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { ActionButton } from '@/components/action-button';
import { Screen } from '@/components/screen';
import { SegmentedControl, type Segment } from '@/components/segmented-control';
import { ThemedText } from '@/components/themed-text';
import { useDictionary, useDictionaryInfo, type DictionaryInfo } from '@/dictionary';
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
  const { mode } = useDictionary();
  const info = useDictionaryInfo();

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
      <Group title="App">
        <Row label="Version" value={Constants.expoConfig?.version ?? '0.0.0'} />
      </Group>
      <Group title="Dictionary">
        <Row label="Amharic words" value={info ? info.entries.toLocaleString('en') : ''} />
        <Row label="English words" value={info ? info.englishWords.toLocaleString('en') : ''} />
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
      {info ? <Notices sources={info.sources} /> : null}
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

/** License texts that must come with the app, out of the way until asked for. */
function Notices({ sources }: { sources: DictionaryInfo['sources'] }) {
  const { spacing } = useTheme();
  const [open, setOpen] = useState(false);
  const notices = sources.filter((source) => source.notice !== '');
  if (notices.length === 0) return null;
  return (
    <View style={{ gap: spacing.md }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}>
        <ThemedText color="primary" weight="semibold">
          {open ? 'Hide license texts' : 'Show license texts'}
        </ThemedText>
      </Pressable>
      {open
        ? notices.map((source) => (
            <ThemedText key={source.id} variant="caption" color="textMuted" selectable>
              {source.notice}
            </ThemedText>
          ))
        : null}
    </View>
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
