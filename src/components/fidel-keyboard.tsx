import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FIDEL_ROWS, lastLetter, vowelForms, withoutLast, withVowel } from '@/fidel';
import { maxContentWidth, useTheme } from '@/theme';

import { ThemedText } from './themed-text';

type FidelKeyboardProps = {
  value: string;
  onChangeText: (text: string) => void;
  onHide: () => void;
  /** Opens the phone's own keyboard instead. */
  onUsePhoneKeyboard: () => void;
};

/**
 * The app's Amharic keyboard. Tap a letter, then its vowel form in the gold
 * row on top, which always shows the forms of the last letter typed.
 */
export function FidelKeyboard({
  value,
  onChangeText,
  onHide,
  onUsePhoneKeyboard,
}: FidelKeyboardProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const last = lastLetter(value);
  const forms = vowelForms(last);

  return (
    <View
      accessibilityLabel="Amharic keyboard"
      style={[
        styles.keyboard,
        {
          backgroundColor: colors.surfaceMuted,
          borderColor: colors.border,
          paddingBottom: 4 + insets.bottom,
        },
      ]}>
      <View style={[styles.row, { backgroundColor: colors.highlight }]}>
        {forms.length > 0 ? (
          forms.map((form) => (
            <Key
              key={form}
              label={form}
              selected={form === last}
              vowel
              onPress={() => onChangeText(withVowel(value, form))}
            />
          ))
        ) : (
          <ThemedText variant="label" color="onHighlight" style={styles.hint}>
            Tap a letter, then choose its form here
          </ThemedText>
        )}
      </View>
      {FIDEL_ROWS.map((row, index) => (
        <View key={row[0]} style={styles.row}>
          {row.map((letter) => (
            <Key key={letter} label={letter} onPress={() => onChangeText(value + letter)} />
          ))}
          {index === FIDEL_ROWS.length - 1 ? (
            <Key
              label="Delete"
              width={2}
              onPress={() => onChangeText(withoutLast(value))}
              onLongPress={() => onChangeText('')}>
              <Ionicons name="backspace-outline" size={22} color={colors.text} />
            </Key>
          ) : null}
        </View>
      ))}
      <View style={styles.row}>
        <Key label="Phone keyboard" width={2} onPress={onUsePhoneKeyboard}>
          <ThemedText variant="label" maxFontSizeMultiplier={1.2}>
            ABC
          </ThemedText>
        </Key>
        <Key
          label="Space"
          width={5}
          onPress={() => {
            if (value.length > 0 && !value.endsWith(' ')) onChangeText(`${value} `);
          }}>
          <View style={[styles.space, { backgroundColor: colors.textMuted }]} />
        </Key>
        <Key label="Hide keyboard" width={2} onPress={onHide}>
          <Ionicons name="chevron-down" size={22} color={colors.text} />
        </Key>
      </View>
    </View>
  );
}

type KeyProps = {
  label: string;
  onPress: () => void;
  onLongPress?: () => void;
  /** In letter widths. */
  width?: number;
  vowel?: boolean;
  selected?: boolean;
  children?: ReactNode;
};

function Key({ label, onPress, onLongPress, width = 1, vowel, selected, children }: KeyProps) {
  const { colors, radius } = useTheme();
  const rest = vowel && !selected ? 'transparent' : colors.surface;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [
        styles.key,
        {
          flexGrow: width,
          borderRadius: radius.sm,
          backgroundColor: pressed ? colors.accent : rest,
        },
      ]}>
      {children ?? (
        <ThemedText
          maxFontSizeMultiplier={1}
          weight="medium"
          color={vowel && !selected ? 'onHighlight' : 'text'}
          style={styles.letter}>
          {label}
        </ThemedText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  keyboard: { borderTopWidth: 1, alignItems: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    maxWidth: maxContentWidth,
    minHeight: 47,
    paddingHorizontal: 3,
  },
  key: {
    flexBasis: 0,
    height: 42,
    marginHorizontal: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: { fontSize: 20, lineHeight: 28 },
  hint: { flex: 1, textAlign: 'center' },
  space: { width: 64, height: 2, borderRadius: 1 },
});
