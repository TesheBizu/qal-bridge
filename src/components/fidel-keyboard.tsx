import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  baseOf,
  FIDEL_ROWS,
  lastLetter,
  SAME_SOUND,
  vowelForms,
  withoutLast,
  withVowel,
} from '@/fidel';
import { maxContentWidth, useTheme } from '@/theme';

import { ThemedText } from './themed-text';
import { NATIVE_DRIVER } from './use-reduce-motion';

type FidelKeyboardProps = {
  value: string;
  onChangeText: (text: string) => void;
  onHide: () => void;
  /** Opens the phone's own keyboard instead. */
  onUsePhoneKeyboard: () => void;
};

/** Nine letters a row, so a key stays wide enough for a thumb on a small phone. */
const COLUMNS = 9;
const GAP = 5;
const EDGE = 6;
/** Hold Delete to keep deleting at this pace. */
const DELETE_EVERY_MS = 90;

/**
 * The app's Amharic keyboard. Tap a letter, then its vowel form in the gold
 * row, which shows the forms of the last letter typed. Letters with a twin of
 * the same sound (ሰ and ሠ) show it in the corner: hold the key to type it.
 */
export function FidelKeyboard({
  value,
  onChangeText,
  onHide,
  onUsePhoneKeyboard,
}: FidelKeyboardProps) {
  const { colors, radius } = useTheme();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  /** The letter whose twins are offered in the gold row, after holding its key. */
  const [held, setHeld] = useState<string | null>(null);

  const keyHeight = Math.round(Math.min(48, Math.max(40, window.height * 0.06)));
  const unit = (Math.min(window.width, maxContentWidth) - 2 * EDGE + GAP) / COLUMNS;
  const widthOf = (columns: number) => columns * unit - GAP;

  const last = lastLetter(value);
  const base = baseOf(last);
  const choices = held ? [held, ...SAME_SOUND[held]] : vowelForms(last);

  const change = (text: string) => {
    setHeld(null);
    onChangeText(text);
  };
  const hold = (letter: string) => {
    const twins = SAME_SOUND[letter];
    if (!twins) return;
    if (twins.length === 1) change(value + twins[0]);
    else setHeld(letter);
  };

  return (
    <View
      accessibilityLabel="Amharic keyboard"
      style={[
        styles.keyboard,
        { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
        { paddingBottom: EDGE + insets.bottom },
      ]}>
      <View
        style={[
          styles.forms,
          {
            width: widthOf(COLUMNS),
            height: keyHeight,
            borderRadius: radius.sm,
            backgroundColor: colors.highlight,
          },
        ]}>
        {choices.length > 0 ? (
          choices.map((form) => (
            <Pressable
              key={form}
              accessibilityRole="button"
              accessibilityLabel={form}
              accessibilityState={{ selected: form === last }}
              onPress={() => change(held ? value + form : withVowel(value, form))}
              style={({ pressed }) => [
                styles.form,
                { borderRadius: radius.sm - 2 },
                (pressed || (!held && form === last)) && { backgroundColor: colors.surface },
              ]}>
              <ThemedText
                maxFontSizeMultiplier={1}
                weight="semibold"
                color={!held && form === last ? 'primary' : 'onHighlight'}
                style={styles.formText}>
                {form}
              </ThemedText>
            </Pressable>
          ))
        ) : (
          <ThemedText
            variant="caption"
            color="onHighlight"
            maxFontSizeMultiplier={1.2}
            style={styles.hint}>
            Tap a letter, then its form here
          </ThemedText>
        )}
      </View>
      {FIDEL_ROWS.map((row, index) => (
        <View key={row[0]} style={styles.row}>
          {row.map((letter) => (
            <Key
              key={letter}
              label={letter}
              width={widthOf(1)}
              height={keyHeight}
              // The row above belongs to this key.
              active={letter === (held ?? base)}
              corner={SAME_SOUND[letter]?.[0]}
              onPress={() => change(value + letter)}
              onLongPress={() => hold(letter)}
            />
          ))}
          {index === FIDEL_ROWS.length - 1 ? (
            <DeleteKey
              value={value}
              onChangeText={change}
              width={widthOf(COLUMNS - row.length)}
              height={keyHeight}
            />
          ) : null}
        </View>
      ))}
      <View style={styles.row}>
        <Key
          label="Phone keyboard"
          quiet
          width={widthOf(2)}
          height={keyHeight}
          onPress={onUsePhoneKeyboard}>
          <ThemedText variant="label" maxFontSizeMultiplier={1}>
            ABC
          </ThemedText>
        </Key>
        <Key
          label="Space"
          width={widthOf(5)}
          height={keyHeight}
          onPress={() => {
            if (value.length > 0 && !value.endsWith(' ')) change(`${value} `);
          }}>
          <View style={[styles.space, { borderColor: colors.textMuted }]} />
        </Key>
        <Key label="Hide keyboard" strong width={widthOf(2)} height={keyHeight} onPress={onHide}>
          <Ionicons
            name={value ? 'search' : 'chevron-down'}
            size={20}
            color={colors.onPrimary}
            aria-hidden
          />
        </Key>
      </View>
    </View>
  );
}

type KeyProps = {
  label: string;
  width: number;
  height: number;
  onPress?: () => void;
  onLongPress?: () => void;
  onPressOut?: () => void;
  /** Another letter, typed by holding the key. */
  corner?: string;
  active?: boolean;
  /** For keys that do not type. */
  quiet?: boolean;
  strong?: boolean;
  children?: ReactNode;
};

function Key({
  label,
  width,
  height,
  onPress,
  onLongPress,
  onPressOut,
  corner,
  active = false,
  quiet = false,
  strong = false,
  children,
}: KeyProps) {
  const { colors, radius } = useTheme();
  const [scale] = useState(() => new Animated.Value(1));
  const scaleTo = (toValue: number) =>
    Animated.spring(scale, {
      toValue,
      speed: 60,
      bounciness: 6,
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  const face = strong ? colors.primary : quiet ? colors.border : colors.surface;

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={corner ? `Hold for ${corner}` : undefined}
        // The gaps belong to the nearest key, so no tap is lost.
        hitSlop={GAP / 2}
        delayLongPress={280}
        onPress={onPress}
        onLongPress={onLongPress}
        onPressIn={() => scaleTo(0.9)}
        onPressOut={() => {
          scaleTo(1);
          onPressOut?.();
        }}
        style={({ pressed }) => [
          styles.key,
          {
            width,
            height,
            borderRadius: radius.sm,
            borderColor: active ? colors.accent : colors.border,
            borderBottomColor: active ? colors.accent : colors.textMuted,
            backgroundColor: pressed ? colors.accent : face,
          },
          strong && { borderColor: colors.primary, borderBottomColor: colors.primary },
        ]}>
        {children ?? (
          <ThemedText maxFontSizeMultiplier={1} weight="medium" style={styles.letter}>
            {label}
          </ThemedText>
        )}
        {corner ? (
          <ThemedText
            aria-hidden
            variant="caption"
            color="textMuted"
            maxFontSizeMultiplier={1}
            style={styles.corner}>
            {corner}
          </ThemedText>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

type DeleteKeyProps = {
  value: string;
  onChangeText: (text: string) => void;
  width: number;
  height: number;
};

/** Deletes one letter, or keeps deleting while held. */
function DeleteKey({ value, onChangeText, width, height }: DeleteKeyProps) {
  const { colors } = useTheme();
  const [holding, setHolding] = useState(false);
  const latest = useRef({ value, onChangeText });
  useEffect(() => {
    latest.current = { value, onChangeText };
  });
  useEffect(() => {
    if (!holding) return;
    const timer = setInterval(() => {
      latest.current.onChangeText(withoutLast(latest.current.value));
    }, DELETE_EVERY_MS);
    return () => clearInterval(timer);
  }, [holding]);

  return (
    <Key
      label="Delete"
      quiet
      width={width}
      height={height}
      onPress={() => onChangeText(withoutLast(value))}
      onLongPress={() => setHolding(true)}
      onPressOut={() => setHolding(false)}>
      <Ionicons name="backspace-outline" size={21} color={colors.text} />
    </Key>
  );
}

const styles = StyleSheet.create({
  keyboard: {
    borderTopWidth: 1,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    alignItems: 'center',
    paddingTop: EDGE,
    gap: GAP,
  },
  row: { flexDirection: 'row', gap: GAP },
  forms: { flexDirection: 'row', alignItems: 'stretch', padding: 3 },
  form: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  formText: { fontSize: 20, lineHeight: 28 },
  hint: { flex: 1, textAlign: 'center', alignSelf: 'center' },
  key: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: 2,
  },
  letter: { fontSize: 20, lineHeight: 28 },
  corner: { position: 'absolute', top: 0, right: 3, fontSize: 9, lineHeight: 14 },
  space: { width: 56, height: 6, borderWidth: 1.5, borderTopWidth: 0 },
});
