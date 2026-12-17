import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet } from 'react-native';

import type { WordRef } from '@/dictionary';
import { touchTarget, useTheme } from '@/theme';
import { toggleFavorite, useIsFavorite } from '@/user';

type HeartButtonProps = {
  language: WordRef['language'];
  /** `key` is a reserved prop name in React. */
  wordKey: string;
  /** The word itself, for screen readers. */
  word: string;
  /** For the green header of a word page. */
  onHero?: boolean;
};

/** Saves a word to the favorites, or takes it out again. */
export function HeartButton({ language, word, onHero = false, wordKey }: HeartButtonProps) {
  const { colors } = useTheme();
  const wordRef = { language, key: wordKey };
  const saved = useIsFavorite(wordRef);
  const on = onHero ? colors.accent : colors.primary;
  const off = onHero ? colors.onHero : colors.textMuted;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={saved ? `Remove ${word} from favorites` : `Add ${word} to favorites`}
      accessibilityState={{ selected: saved }}
      android_ripple={{ color: colors.border, borderless: true, radius: 24 }}
      onPress={() => toggleFavorite(wordRef)}
      style={({ pressed }) => [styles.button, pressed && { opacity: 0.6 }]}>
      <Ionicons
        name={saved ? 'heart' : 'heart-outline'}
        size={onHero ? 23 : 20}
        color={saved ? on : off}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: touchTarget,
    height: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
