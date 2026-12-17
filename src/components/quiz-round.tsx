import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View } from 'react-native';

import { useWordItems, type Question, type QuizWord } from '@/dictionary';
import { useTheme } from '@/theme';
import { answerCard, refId } from '@/user';

import { ActionButton } from './action-button';
import { WordItemRow } from './entry-row';
import { SpeakButton } from './speak-button';
import { ThemedText } from './themed-text';

const LONG_WORD = 8;

type QuizRoundProps = { questions: Question[]; onFinish: () => void };

/** A round of questions, one at a time, then the score and the words to look at again. */
export function QuizRound({ questions, onFinish }: QuizRoundProps) {
  const { colors, spacing, radius } = useTheme();
  const [position, setPosition] = useState(0);
  const [missed, setMissed] = useState<QuizWord[]>([]);
  const [chosen, setChosen] = useState<QuizWord | null>(null);
  const question = questions.at(position);

  if (!question) return <Score total={questions.length} missed={missed} onFinish={onFinish} />;

  const { word, from, choices } = question;
  const to = from === 'en' ? 'am' : 'en';
  const right = chosen === word;

  const choose = (choice: QuizWord) => {
    if (chosen) return;
    const correct = choice === word;
    setChosen(choice);
    answerCard(refId(word.ref), correct);
    if (!correct) setMissed([...missed, word]);
    AccessibilityInfo.announceForAccessibility(
      correct ? 'Correct' : `Not quite. The answer is ${word.text[to]}`,
    );
  };
  const next = () => {
    setChosen(null);
    setPosition(position + 1);
  };

  const done = ((position + (chosen ? 1 : 0)) / questions.length) * 100;
  return (
    <View style={{ gap: spacing.md, paddingTop: spacing.md }}>
      <View style={styles.line}>
        <ThemedText variant="label" color="textMuted">
          {`${position + 1} of ${questions.length}`}
        </ThemedText>
        <View style={[styles.bar, styles.fill, { backgroundColor: colors.border }]}>
          <View style={[styles.bar, { backgroundColor: colors.accent, width: `${done}%` }]} />
        </View>
        <ActionButton quiet compact label="Stop" onPress={onFinish} />
      </View>

      <View
        style={[
          styles.question,
          { backgroundColor: colors.highlight, borderRadius: radius.xl, padding: spacing.lg },
        ]}>
        <ThemedText
          variant={[...word.text[from]].length > LONG_WORD ? 'featureLong' : 'feature'}
          color="onHighlight"
          style={styles.centered}>
          {word.text[from]}
        </ThemedText>
        <View style={styles.about}>
          <ThemedText color="onHighlight">{word.partOfSpeech}</ThemedText>
          {from === 'en' ? <SpeakButton text={word.text.en} color="onHighlight" /> : null}
        </View>
      </View>

      <View style={{ gap: spacing.sm }}>
        {choices.map((choice) => {
          const state = !chosen
            ? 'open'
            : choice === word
              ? 'right'
              : choice === chosen
                ? 'wrong'
                : 'other';
          const edge =
            state === 'right' ? colors.primary : state === 'wrong' ? colors.danger : colors.border;
          return (
            <Pressable
              key={refId(choice.ref)}
              accessibilityRole="button"
              accessibilityLabel={choice.text[to]}
              accessibilityState={{ disabled: chosen !== null, selected: choice === chosen }}
              disabled={chosen !== null}
              android_ripple={{ color: colors.border }}
              onPress={() => choose(choice)}
              style={({ pressed }) => [
                styles.choice,
                {
                  borderRadius: radius.md,
                  borderColor: edge,
                  paddingHorizontal: spacing.lg,
                  backgroundColor:
                    pressed || state === 'right' ? colors.surfaceMuted : colors.surface,
                },
                state === 'other' && { opacity: 0.5 },
              ]}>
              <ThemedText variant="title" weight="medium" style={styles.fill}>
                {choice.text[to]}
              </ThemedText>
              {state === 'right' || state === 'wrong' ? (
                <Ionicons
                  name={state === 'right' ? 'checkmark-circle' : 'close-circle'}
                  size={24}
                  color={edge}
                />
              ) : null}
            </Pressable>
          );
        })}
      </View>

      {chosen ? (
        <View style={{ gap: spacing.md }}>
          <ThemedText weight="semibold" color={right ? 'primary' : 'danger'}>
            {right ? 'Correct!' : `Not quite. The answer is ${word.text[to]}.`}
          </ThemedText>
          <ActionButton
            label={position + 1 < questions.length ? 'Next question' : 'See my score'}
            onPress={next}
          />
        </View>
      ) : null}
    </View>
  );
}

type ScoreProps = { total: number; missed: QuizWord[]; onFinish: () => void };

function Score({ total, missed, onFinish }: ScoreProps) {
  const { spacing } = useTheme();
  const [refs] = useState(() => missed.map((word) => word.ref));
  const items = useWordItems(refs);
  return (
    <View style={{ gap: spacing.xl, paddingTop: spacing.xl }}>
      <View style={{ gap: spacing.xs }}>
        <ThemedText variant="feature" accessibilityRole="header">
          {`${total - missed.length} of ${total}`}
        </ThemedText>
        <ThemedText color="textMuted">
          {missed.length === 0
            ? 'All correct! These words will come back in a few days.'
            : 'The words you missed will come back in your next round.'}
        </ThemedText>
      </View>
      {items && items.length > 0 ? (
        <View>
          <ThemedText variant="title" accessibilityRole="header">
            Look at these again
          </ThemedText>
          {items.map((item, index) => (
            <WordItemRow key={item.entry.key} item={item} divided={index > 0} />
          ))}
        </View>
      ) : null}
      <ActionButton label="Choose the next round" onPress={onFinish} />
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  about: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
  fill: { flex: 1 },
  bar: { height: 6, borderRadius: 3 },
  question: { minHeight: 148, alignItems: 'center', justifyContent: 'center' },
  centered: { textAlign: 'center' },
  choice: {
    minHeight: 58,
    borderWidth: 2,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
});
