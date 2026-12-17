import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Fragment, useEffect, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { EnglishDetails, EnglishRelationType, Language } from '@/dictionary';
import { touchTarget, useTheme } from '@/theme';
import { addToHistory } from '@/user';

import { EmptyState } from './empty-state';
import { HeartButton } from './heart-button';
import { HighlightedText } from './highlighted-text';
import { Screen } from './screen';
import { ThemedText } from './themed-text';
import { openEnglishWord } from './word-link';

/** Parts shared by the Amharic and the English word page. */

export function BackButton() {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Back"
      android_ripple={{ color: colors.heroRaised, borderless: true, radius: 24 }}
      // A shared web link has no page to go back to.
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      style={({ pressed }) => [styles.back, pressed && { opacity: 0.7 }]}>
      <Ionicons name="arrow-back" size={24} color={colors.onHero} />
    </Pressable>
  );
}

/** Back on the left, the heart on the right. */
export function TopBar(props: { language: Language; wordKey: string; word: string }) {
  return (
    <View style={styles.topBar}>
      <BackButton />
      <HeartButton {...props} onHero />
    </View>
  );
}

/** Remembers an opened word. */
export function useRecordHistory(language: Language, key: string) {
  useEffect(() => addToHistory({ language, key }), [language, key]);
}

export function MissingWord() {
  return (
    <Screen title="Word not found" amharic="አልተገኘም" top={<BackButton />}>
      <EmptyState
        letters={['የ', 'ለ', 'ም']}
        title="This word isn’t in the dictionary"
        message="It may have been removed in an update."
        action={{ label: 'Go to search', href: '/' }}
      />
    </Screen>
  );
}

export function LoadingWord() {
  return <Screen title=" " amharic=" " top={<BackButton />} />;
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  const { spacing } = useTheme();
  return (
    <View style={{ gap: spacing.md }}>
      <ThemedText variant="title" accessibilityRole="header">
        {title}
      </ThemedText>
      {children}
    </View>
  );
}

/** A quotation with a gold edge. */
export function Quote({ children }: { children: ReactNode }) {
  const { colors, spacing } = useTheme();
  return (
    <View style={{ borderLeftWidth: 3, borderColor: colors.accent, paddingLeft: spacing.lg }}>
      {children}
    </View>
  );
}

/** Amharic sentences with their translation, the word in bold. */
export function Sentences({
  title,
  sentences,
  word,
  wordIn,
}: {
  title: string;
  sentences: { amharic: string; english: string }[];
  word: string;
  wordIn: 'amharic' | 'english';
}) {
  const { spacing } = useTheme();
  if (sentences.length === 0) return null;
  return (
    <Section title={sentences.length > 1 ? `${title}s` : title}>
      <View style={{ gap: spacing.lg }}>
        {sentences.map(({ amharic, english }) => (
          <Quote key={amharic}>
            <HighlightedText
              text={amharic}
              query={wordIn === 'amharic' ? word : ''}
              script="ethiopic"
              selectable
            />
            <HighlightedText
              text={english}
              query={wordIn === 'english' ? word : ''}
              color="textMuted"
              style={{ marginTop: spacing.xs }}
              selectable
            />
          </Quote>
        ))}
      </View>
    </Section>
  );
}

/** Definitions, each with its example. Several are numbered. */
export function Definitions({ word, limit = 3 }: { word: EnglishDetails; limit?: number }) {
  const { spacing } = useTheme();
  const shown = word.definitions.slice(0, limit);
  return (
    <View style={{ gap: spacing.lg }}>
      {shown.map(({ definition, example }, index) => (
        <View key={definition} style={styles.line}>
          {shown.length > 1 ? (
            <ThemedText color="textMuted" weight="medium" style={styles.number}>
              {index + 1}
            </ThemedText>
          ) : null}
          <View style={[styles.fill, { gap: spacing.sm }]}>
            <ThemedText selectable>{definition}</ThemedText>
            {example ? (
              <Quote>
                <HighlightedText text={example} query={word.word} color="textMuted" selectable />
              </Quote>
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}

const RELATION_TITLES: Record<EnglishRelationType, string> = {
  synonym: 'Synonyms',
  antonym: 'Opposites',
  related: 'Related words',
};

/** Synonyms, opposites and related words. Each opens its page. */
export function EnglishRelations({
  word,
  types = ['synonym', 'antonym', 'related'],
}: {
  word: EnglishDetails;
  types?: EnglishRelationType[];
}) {
  return types.map((type) => {
    const words = word.relations.filter((relation) => relation.type === type);
    return (
      <Fragment key={type}>
        {words.length > 0 ? (
          <Section title={RELATION_TITLES[type]}>
            <Chips words={words} />
          </Section>
        ) : null}
      </Fragment>
    );
  });
}

function Chips({ words }: { words: EnglishDetails['relations'] }) {
  const { colors, spacing, radius } = useTheme();
  return (
    <View style={[styles.chips, { gap: spacing.sm }]}>
      {words.map(({ word, key }) => (
        <Pressable
          key={key}
          accessibilityRole="link"
          accessibilityLabel={word}
          hitSlop={4}
          android_ripple={{ color: colors.border }}
          onPress={() => openEnglishWord(key)}
          style={({ pressed }) => [
            styles.chip,
            {
              borderRadius: radius.pill,
              paddingHorizontal: spacing.md + 2,
              backgroundColor: pressed ? colors.border : colors.surfaceMuted,
            },
          ]}>
          <ThemedText weight="medium" color="primary">
            {word}
          </ThemedText>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  back: {
    width: touchTarget,
    height: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBar: { flexDirection: 'row', justifyContent: 'space-between' },
  line: { flexDirection: 'row' },
  number: { minWidth: 28 },
  fill: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  chip: { minHeight: 36, minWidth: 56, alignItems: 'center', justifyContent: 'center' },
});
