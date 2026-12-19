import Ionicons from '@expo/vector-icons/Ionicons';
import Constants from 'expo-constants';
import { Children, Fragment, useState, type ComponentProps, type ReactNode } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { ActionButton } from '@/components/action-button';
import { BrandMark } from '@/components/brand-mark';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { BackButton } from '@/components/word-page';
import { useDictionary, useDictionaryInfo, type DictionaryInfo } from '@/dictionary';
import { touchTarget, useTheme } from '@/theme';
import { intro } from '@/user';

const REPOSITORY = 'https://github.com/TesheBizu/qal-bridge';

/** What the app is, who made it, and where its words come from. */
export default function AboutScreen() {
  const { spacing } = useTheme();
  const { mode } = useDictionary();
  const info = useDictionaryInfo();
  const version = Constants.expoConfig?.version ?? '0.0.0';

  return (
    <Screen
      title="About"
      amharic="ስለ ቃል ብሪጅ"
      top={<BackButton />}
      heading={
        <View style={[styles.heading, { gap: spacing.sm }]}>
          <BrandMark width={120} title={false} />
          <ThemedText variant="display" color="onHero" accessibilityRole="header">
            Qal Bridge
          </ThemedText>
          <ThemedText color="onHeroMuted">{`Version ${version}`}</ThemedText>
        </View>
      }>
      <ThemedText>
        An Amharic and English dictionary that works without internet. Qal (ቃል) means “word” in
        Amharic.
      </ThemedText>
      <ActionButton quiet label="See the intro again" onPress={() => intro.set('new')} />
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
      <Group title="Made by">
        <LinkRow
          icon="logo-github"
          title="Teshome Bizuayehu"
          detail="The code is open on GitHub"
          url={REPOSITORY}
        />
        <LinkRow
          icon="flag-outline"
          title="Report a wrong translation"
          detail="Opens a new issue on GitHub"
          url={`${REPOSITORY}/issues/new`}
        />
      </Group>
      {info ? (
        <Group title="Sources and licenses">
          {info.sources.map((source) => (
            <LinkRow key={source.id} title={source.name} detail={source.license} url={source.url} />
          ))}
        </Group>
      ) : null}
      {info ? <Notices sources={info.sources} /> : null}
    </Screen>
  );
}

/** Opens web pages only, never another app or a file, whatever the data says. */
function openWebsite(url: string): void {
  if (/^https:\/\/[^\s]+$/.test(url)) Linking.openURL(url).catch(() => undefined);
}

function LinkRow({
  icon,
  title,
  detail,
  url,
}: {
  icon?: ComponentProps<typeof Ionicons>['name'];
  title: string;
  detail: string;
  url: string;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${title}, ${detail}. Opens the website.`}
      onPress={() => openWebsite(url)}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}>
      {icon ? <Ionicons name={icon} size={20} color={colors.primary} aria-hidden /> : null}
      <View style={styles.grow}>
        <ThemedText>{title}</ThemedText>
        <ThemedText variant="label" color="textMuted">
          {detail}
        </ThemedText>
      </View>
      <Ionicons name="open-outline" size={18} color={colors.textMuted} aria-hidden />
    </Pressable>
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
  heading: { alignItems: 'flex-start' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: touchTarget + 4,
    paddingVertical: 12,
  },
  grow: { flex: 1 },
});
