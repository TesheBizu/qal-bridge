import { useLocalSearchParams } from 'expo-router';
import Head from 'expo-router/head';
import { StyleSheet, View } from 'react-native';

import { EnglishRow, EntryRow } from '@/components/entry-row';
import { Screen } from '@/components/screen';
import { SpeakButton } from '@/components/speak-button';
import { ThemedText } from '@/components/themed-text';
import {
  Definitions,
  EnglishRelations,
  LoadingWord,
  MissingWord,
  Section,
  Sentences,
  TopBar,
  useRecordHistory,
} from '@/components/word-page';
import { useEnglishWord, type EnglishDetails } from '@/dictionary';
import { useTheme } from '@/theme';

/** Longer words than this would not fit a phone at the largest size. */
const LARGE_TITLE_LENGTH = 9;

export default function EnglishWordScreen() {
  const { key = '' } = useLocalSearchParams<{ key?: string }>();
  const state = useEnglishWord(key);
  if (state.status === 'missing') return <MissingWord />;
  if (state.status === 'loading') return <LoadingWord />;
  return <EnglishWord word={state.word} />;
}

function EnglishWord({ word }: { word: EnglishDetails }) {
  const { spacing } = useTheme();
  useRecordHistory('en', word.key);
  return (
    <Screen
      title={word.word}
      amharic={word.translations[0]?.amharic ?? word.nearest[0]?.amharic ?? ' '}
      scrollKey={word.key}
      top={<TopBar language="en" wordKey={word.key} word={word.word} />}
      heading={
        <View>
          <View style={styles.headline}>
            <ThemedText
              variant={word.word.length > LARGE_TITLE_LENGTH ? 'featureLong' : 'feature'}
              color="onHero"
              accessibilityRole="header"
              selectable
              style={styles.shrink}>
              {word.word}
            </ThemedText>
            <SpeakButton text={word.word} size={30} color="highlight" />
          </View>
          <View style={[styles.facts, { columnGap: spacing.md }]}>
            {word.ipa ? (
              <ThemedText variant="title" weight="medium" color="onHero" selectable>
                {`/${word.ipa}/`}
              </ThemedText>
            ) : null}
            <ThemedText color="onHeroMuted">{word.partOfSpeech}</ThemedText>
          </View>
        </View>
      }>
      <Head>
        <title>{`${word.word}${word.amharic && ` in Amharic: ${word.amharic}`} | Qal Bridge`}</title>
      </Head>
      <View>
        <ThemedText variant="title" accessibilityRole="header">
          In Amharic
        </ThemedText>
        {word.translations.map((entry, index) => (
          <EntryRow key={entry.key} entry={entry} divided={index > 0} actions={false} />
        ))}
        {word.translations.length === 0 ? (
          <ThemedText color="textMuted" style={{ marginTop: spacing.xs }}>
            {word.nearest.length > 0
              ? 'No direct translation yet. These words are close in meaning:'
              : 'No translation yet.'}
          </ThemedText>
        ) : null}
        {word.nearest.map((entry, index) => (
          <EnglishRow key={entry.key} entry={entry} divided={index > 0} actions={false} />
        ))}
      </View>
      {word.definitions.length > 0 ? (
        <Section title={word.definitions.length > 1 ? 'Definitions' : 'Definition'}>
          <Definitions word={word} />
        </Section>
      ) : null}
      <EnglishRelations word={word} />
      <Sentences
        title="Translated example"
        sentences={word.sentences}
        word={word.word}
        wordIn="english"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  headline: { flexDirection: 'row', alignItems: 'center' },
  shrink: { flexShrink: 1 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline' },
});
