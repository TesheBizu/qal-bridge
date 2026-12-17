import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';

import { ActionButton } from '@/components/action-button';
import { DeckProgress } from '@/components/deck-progress';
import { LanguagePicker } from '@/components/language-picker';
import { QuizRound } from '@/components/quiz-round';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import {
  makeRound,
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

type Deck = { title: string; words: readonly QuizWord[] };
type Round = { number: number; questions: Question[]; deck: Deck; learnedBefore: number };

const idsOf = (words: readonly QuizWord[]) => words.map((word) => refId(word.ref));

export default function PracticeScreen() {
  const { spacing } = useTheme();
  const [from, setFrom] = useState<Language>('en');
  const [round, setRound] = useState<Round | null>(null);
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

  const start = (deck: Deck) => {
    const { words } = deck;
    const byId = new Map(shuffled(words, Math.random).map((word) => [refId(word.ref), word]));
    const chosen = pickForRound([...byId.keys()], cardProgress.get(), Date.now(), ROUND_LENGTH);
    const learnedBefore = countLearned(idsOf(words), cardProgress.get());
    const questions = makeRound(
      shuffled(chosen, Math.random).flatMap((id) => byId.get(id) ?? []),
      from,
      pool ?? [],
    );
    setRound((last) => ({ number: (last?.number ?? 0) + 1, questions, deck, learnedBefore }));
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
        <QuizRound
          key={round.number}
          questions={round.questions}
          title={round.deck.title}
          ids={idsOf(round.deck.words)}
          learnedBefore={round.learnedBefore}
          onAgain={() => start(round.deck)}
          onFinish={() => setRound(null)}
        />
      ) : pool && saved ? (
        <View style={{ gap: spacing.lg }}>
          <ThemedText color="textMuted">
            {`Choose the right translation of ${from === 'en' ? 'an English' : 'an Amharic'} word, ${ROUND_LENGTH} times in a round.`}
          </ThemedText>
          {LEVEL_TEXT.map(({ level, title, about }, index) => (
            <DeckCard
              key={level}
              title={title}
              about={about}
              strength={index + 1}
              words={pool.filter((word) => word.level === level)}
              onStart={start}
            />
          ))}
          <DeckCard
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

type DeckCardProps = {
  title: string;
  about: string;
  /** 1 to 3 diamonds for the level. */
  strength?: number;
  words: QuizWord[];
  onStart: (deck: Deck) => void;
};

function DeckCard({ title, about, strength = 0, words, onStart }: DeckCardProps) {
  const { colors, spacing, radius } = useTheme();
  const progress = useStored(cardProgress);
  const learned = countLearned(idsOf(words), progress);
  const startLabel = words.some((word) => progress[refId(word.ref)]) ? 'Continue' : 'Start';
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
          <View style={styles.fill}>
            <DeckProgress learned={learned} total={words.length} />
          </View>
          <ActionButton
            compact
            label={startLabel}
            accessibilityLabel={`${startLabel} ${title}`}
            onPress={() => onStart({ title, words })}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  fill: { flex: 1 },
  diamonds: { flexDirection: 'row', gap: 10, paddingRight: 4 },
  diamond: { width: 12, height: 12, transform: [{ rotate: '45deg' }] },
});
