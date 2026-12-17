import { useLocalSearchParams } from 'expo-router';
import Head from 'expo-router/head';
import { StyleSheet, View } from 'react-native';

import { EntryRow, spokenMeaning } from '@/components/entry-row';
import { Screen } from '@/components/screen';
import { SpeakButton } from '@/components/speak-button';
import { ThemedText } from '@/components/themed-text';
import {
  Definitions,
  EnglishRelations,
  LoadingWord,
  MissingWord,
  Sentences,
  TopBar,
  useRecordHistory,
} from '@/components/word-page';
import { useWord, type EnglishDetails, type RelationType, type WordDetails } from '@/dictionary';
import { touchTarget, useTheme } from '@/theme';

const RELATION_TITLES: Record<RelationType, string> = {
  main: 'Main word',
  synonym: 'Similar meaning',
  antonym: 'Opposite',
  homograph: 'Same spelling',
  variant: 'Other spellings and forms',
  derived: 'Built from this word',
  related: 'Related Amharic words',
};

/** Longer words than this would not fit a phone at the largest size. */
const LARGE_TITLE_LENGTH = 7;

export default function WordScreen() {
  const { key = '' } = useLocalSearchParams<{ key?: string }>();
  const state = useWord(key);
  if (state.status === 'missing') return <MissingWord />;
  if (state.status === 'loading') return <LoadingWord />;
  return <Word word={state.word} />;
}

function Word({ word }: { word: WordDetails }) {
  const { spacing } = useTheme();
  useRecordHistory('am', word.key);
  const main = word.relations.filter((group) => group.type === 'main');
  const others = word.relations.filter((group) => group.type !== 'main');
  return (
    <Screen
      title={word.amharic}
      amharic={word.amharic}
      scrollKey={word.key}
      top={<TopBar language="am" wordKey={word.key} word={word.amharic} />}
      heading={
        <View>
          <ThemedText
            variant={[...word.amharic].length > LARGE_TITLE_LENGTH ? 'featureLong' : 'feature'}
            color="onHero"
            accessibilityRole="header"
            selectable>
            {word.amharic}
          </ThemedText>
          <View style={[styles.facts, { columnGap: spacing.md }]}>
            <ThemedText variant="title" color="onHero" selectable>
              {word.transliteration}
            </ThemedText>
            <ThemedText color="onHeroMuted">{word.partOfSpeech}</ThemedText>
          </View>
        </View>
      }>
      <Head>
        <title>{`${word.amharic} (${word.transliteration}) in English | Qal Bridge`}</title>
      </Head>
      <Meanings senses={word.senses} />
      {main.map((group) => (
        <Relation key={group.type} {...group} />
      ))}
      {word.englishWords.map((english) => (
        <InEnglish key={english.key} word={english} />
      ))}
      <Sentences
        title="Amharic example"
        sentences={word.examples}
        word={word.amharic}
        wordIn="amharic"
      />
      {others.map((group) => (
        <Relation key={group.type} {...group} />
      ))}
    </Screen>
  );
}

/** The meanings lead the page, so they need no heading. Several are numbered. */
function Meanings({ senses }: { senses: string[] }) {
  return (
    <View>
      {senses.map((sense, index) => {
        const spoken = spokenMeaning(sense);
        return (
          <View key={sense} style={styles.sense}>
            {senses.length > 1 ? (
              <ThemedText variant="title" weight="medium" color="textMuted" style={styles.number}>
                {index + 1}
              </ThemedText>
            ) : null}
            <ThemedText variant="title" weight="medium" style={styles.shrink} selectable>
              {sense}
            </ThemedText>
            {spoken ? <SpeakButton text={spoken} /> : null}
          </View>
        );
      })}
    </View>
  );
}

/** What one of the meanings means in English, for learners of either language. */
function InEnglish({ word }: { word: EnglishDetails }) {
  const { colors, spacing, radius } = useTheme();
  return (
    <View
      style={{
        gap: spacing.lg,
        padding: spacing.lg,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
      }}>
      <View style={[styles.facts, { columnGap: spacing.sm }]}>
        <ThemedText variant="title" accessibilityRole="header">
          {word.word}
        </ThemedText>
        {word.ipa ? <ThemedText color="textMuted">{`/${word.ipa}/`}</ThemedText> : null}
      </View>
      <Definitions word={word} limit={2} />
      <EnglishRelations word={word} types={['synonym']} />
    </View>
  );
}

function Relation({ type, entries }: WordDetails['relations'][number]) {
  return (
    <View>
      <ThemedText variant="title" accessibilityRole="header">
        {RELATION_TITLES[type]}
      </ThemedText>
      {entries.map((entry, index) => (
        <EntryRow key={entry.key} entry={entry} divided={index > 0} actions={false} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  facts: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline' },
  sense: { flexDirection: 'row', alignItems: 'center', minHeight: touchTarget },
  number: { minWidth: 28 },
  shrink: { flexShrink: 1 },
});
