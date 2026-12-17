import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';

import { ActionButton } from '@/components/action-button';
import { LanguagePicker } from '@/components/language-picker';
import { QuizRound } from '@/components/quiz-round';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import {
  makeQuestion,
  ROUND_LENGTH,
  shuffled,
  toQuizWord,
  useQuizWords,
  useWordItems,
  type Language,
  type Level,
  type Question,
  type QuizWord,
} from '@/dictionary';
import { useTheme } from '@/theme';
import { cardProgress, countLearned, favorites, pickForRound, refId, useStored } from '@/user';

const LEVEL_TEXT: { level: Level; title: string; about: string }[] = [
  { level: 'easy', title: 'Easy', about: 'Words used every day' },
  { level: 'medium', title: 'Medium', about: 'Less common words' },
  { level: 'hard', title: 'Hard', about: 'Rare words, with choices that look alike' },
];

export default function PracticeScreen() {
  const { spacing } = useTheme();
  const [from, setFrom] = useState<Language>('en');
  const [round, setRound] = useState<{ number: number; questions: Question[] } | null>(null);
  const pool = useQuizWords();
  const savedItems = useWordItems(useStored(favorites));
  const saved = useMemo(
    () => savedItems?.flatMap((item) => toQuizWord(item) ?? []) ?? null,
    [savedItems],
  );

  const playing = round !== null;
  useFocusEffect(
    useCallback(() => {
      if (!playing) return;
      const listener = BackHandler.addEventListener('hardwareBackPress', () => {
        setRound(null);
        return true;
      });
      return () => listener.remove();
    }, [playing]),
  );

  const start = (words: readonly QuizWord[]) => {
    const byId = new Map(shuffled(words, Math.random).map((word) => [refId(word.ref), word]));
    const chosen = pickForRound([...byId.keys()], cardProgress.get(), Date.now(), ROUND_LENGTH);
    setRound({
      number: Date.now(),
      questions: shuffled(chosen, Math.random).flatMap((id) => {
        const word = byId.get(id);
        return word ? [makeQuestion(word, from, pool ?? [])] : [];
      }),
    });
  };

  return (
    <Screen
      title="Practice"
      amharic="ልምምድ"
      compact={playing}
      scrollKey={String(round?.number ?? 0)}
      // The questions of a round are fixed, so the language is chosen before it.
      header={playing ? undefined : <LanguagePicker value={from} onChange={setFrom} />}>
      {round ? (
        <QuizRound key={round.number} questions={round.questions} onFinish={() => setRound(null)} />
      ) : pool && saved ? (
        <View style={{ gap: spacing.lg }}>
          <ThemedText color="textMuted">
            {`Choose the right translation of ${from === 'en' ? 'an English' : 'an Amharic'} word, ${ROUND_LENGTH} times in a round.`}
          </ThemedText>
          {LEVEL_TEXT.map(({ level, title, about }, index) => (
            <Deck
              key={level}
              title={title}
              about={about}
              strength={index + 1}
              words={pool.filter((word) => word.level === level)}
              onStart={start}
            />
          ))}
          <Deck
            title="My favorites"
            about={
              saved.length > 0
                ? 'The words you saved'
                : 'Tap the heart next to a word to practice it here.'
            }
            words={saved}
            onStart={start}
          />
        </View>
      ) : null}
    </Screen>
  );
}

type DeckProps = {
  title: string;
  about: string;
  /** 1 to 3 diamonds for the level. */
  strength?: number;
  words: QuizWord[];
  onStart: (words: QuizWord[]) => void;
};

function Deck({ title, about, strength = 0, words, onStart }: DeckProps) {
  const { colors, spacing, radius } = useTheme();
  const learned = countLearned(
    words.map((word) => refId(word.ref)),
    useStored(cardProgress),
  );
  return (
    <View
      style={{
        backgroundColor: colors.surfaceMuted,
        borderRadius: radius.lg,
        padding: spacing.lg,
        gap: spacing.md,
      }}>
      <View style={styles.line}>
        <View style={styles.fill}>
          <ThemedText variant="title" accessibilityRole="header">
            {title}
          </ThemedText>
          <ThemedText color="textMuted">{about}</ThemedText>
        </View>
        {strength > 0 ? (
          <View aria-hidden style={styles.diamonds}>
            {[1, 2, 3].map((step) => (
              <View
                key={step}
                style={[
                  styles.diamond,
                  { backgroundColor: step <= strength ? colors.accent : colors.border },
                ]}
              />
            ))}
          </View>
        ) : null}
      </View>
      {words.length > 0 ? (
        <View style={styles.line}>
          <View style={[styles.fill, { gap: spacing.xs }]}>
            <ThemedText variant="label" color="textMuted">
              {`${learned} of ${words.length} learned`}
            </ThemedText>
            <View style={[styles.bar, { backgroundColor: colors.border }]}>
              <View
                style={[
                  styles.bar,
                  { backgroundColor: colors.accent, width: `${(learned / words.length) * 100}%` },
                ]}
              />
            </View>
          </View>
          <ActionButton
            compact
            label="Start"
            accessibilityLabel={`Start ${title}`}
            onPress={() => onStart(words)}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  fill: { flex: 1 },
  bar: { height: 6, borderRadius: 3 },
  diamonds: { flexDirection: 'row', gap: 10, paddingRight: 4 },
  diamond: { width: 12, height: 12, transform: [{ rotate: '45deg' }] },
});
