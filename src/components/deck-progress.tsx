import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';
import { stepOf } from '@/user';

import { ThemedText } from './themed-text';
import { useReduceMotion } from './use-reduce-motion';

type DeckProgressProps = {
  learned: number;
  total: number;
  /** Words learned before the round that just ended: the bar fills up from there. */
  before?: number;
};

/**
 * How far someone is with a group of words. Large groups are split into small
 * steps, so that the bar visibly moves after every round.
 */
export function DeckProgress({ learned, total, before = learned }: DeckProgressProps) {
  const { colors, spacing } = useTheme();
  const reduceMotion = useReduceMotion();
  const { step, steps, done, size } = stepOf(learned, total);
  const earlier = stepOf(before, total);
  const start = earlier.step === step ? earlier.done / size : 0;
  const end = done / size;
  const [fill] = useState(() => new Animated.Value(start));

  useEffect(() => {
    if (reduceMotion) {
      fill.setValue(end);
      return;
    }
    const grow = Animated.timing(fill, {
      toValue: end,
      duration: 700,
      easing: Easing.out(Easing.cubic),
      // Width cannot be animated natively.
      useNativeDriver: false,
    });
    grow.start();
    return () => grow.stop();
  }, [end, fill, reduceMotion]);

  return (
    <View style={{ gap: spacing.xs }}>
      {steps > 1 ? (
        <View style={styles.line}>
          <ThemedText variant="label" weight="semibold">
            {`Step ${step} of ${steps}`}
          </ThemedText>
          <ThemedText variant="label" color="textMuted">
            {`${done} of ${size}`}
          </ThemedText>
        </View>
      ) : null}
      <View style={[styles.bar, { backgroundColor: colors.border }]}>
        <Animated.View
          style={[
            styles.bar,
            {
              backgroundColor: colors.accent,
              width: fill.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
            },
          ]}
        />
      </View>
      <ThemedText variant="caption" color="textMuted">
        {`${learned} of ${total} learned`}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', justifyContent: 'space-between' },
  bar: { height: 8, borderRadius: 4, overflow: 'hidden' },
});
