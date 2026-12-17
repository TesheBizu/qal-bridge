import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Animated, Easing, Linking, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { DailyPair, Language } from '@/dictionary';
import { changeReminder, reminder, REMINDER_SUPPORTED } from '@/reminder';
import { touchTarget, useTheme } from '@/theme';
import { useStored } from '@/user';

import { SpeakButton } from './speak-button';
import { ThemedText } from './themed-text';
import { NATIVE_DRIVER, useReduceMotion } from './use-reduce-motion';
import { openEnglishWord, openWord } from './word-link';

export const DAILY_CARD_HEIGHT = 184;
/** Longer words than this need the smaller size on a phone. */
const LARGE_WORD = { en: 10, am: 8 };

type DailyCardProps = {
  /** Null while loading. */
  pair: DailyPair | null;
  language: Language;
  title: string;
  isToday: boolean;
  width: number;
};

/**
 * A gold card with one word. It asks before it tells: the word comes first, and
 * a tap turns the card over to its meaning.
 */
export function DailyCard({ pair, language, title, isToday, width }: DailyCardProps) {
  const { colors, spacing, radius } = useTheme();
  const reduceMotion = useReduceMotion();
  const [turned, setTurned] = useState(false);
  const [edge] = useState(() => new Animated.Value(1));
  const [press] = useState(() => new Animated.Value(1));

  const turn = () => {
    if (!pair) return;
    if (reduceMotion) {
      setTurned(!turned);
      return;
    }
    const half = (toValue: number) =>
      Animated.timing(edge, {
        toValue,
        duration: 150,
        easing: toValue === 0 ? Easing.in(Easing.quad) : Easing.out(Easing.quad),
        useNativeDriver: NATIVE_DRIVER,
      });
    half(0).start(() => {
      setTurned(!turned);
      half(1).start();
    });
  };
  const pressTo = (toValue: number) =>
    Animated.spring(press, {
      toValue,
      speed: 40,
      bounciness: 8,
      useNativeDriver: NATIVE_DRIVER,
    }).start();

  const english = pair?.english;
  const amharic = pair?.amharic;
  const word = (language === 'en' ? english?.word : amharic?.amharic) ?? '';
  const other = (language === 'en' ? amharic?.amharic : english?.word) ?? '';
  const aside = language === 'en' ? english?.ipa && `/${english.ipa}/` : amharic?.transliteration;
  const strong = isToday ? 'onHighlight' : 'text';
  const soft = isToday ? 'onHighlight' : 'textMuted';

  const open = () => {
    if (!pair) return;
    if (language === 'en') openEnglishWord(pair.english.key);
    else openWord(pair.amharic.key);
  };

  return (
    <Animated.View
      style={[
        styles.card,
        {
          width,
          backgroundColor: isToday ? colors.highlight : colors.surfaceMuted,
          borderRadius: radius.xl,
          transform: [{ scaleX: edge }, { scale: press }],
        },
      ]}>
      <TurningDiamonds color={isToday ? colors.highlightRaised : colors.border} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title}: ${word}. ${
          turned ? `It means ${other}. Tap to turn back` : 'Tap to see the meaning'
        }`}
        onPress={turn}
        onPressIn={() => pressTo(0.97)}
        onPressOut={() => pressTo(1)}
        style={[StyleSheet.absoluteFill, styles.face, { padding: spacing.lg + spacing.xs }]}>
        <ThemedText variant="label" color={soft}>
          {title}
        </ThemedText>
        <View style={styles.middle}>
          {turned ? (
            <>
              <ThemedText variant="featureLong" color={strong} numberOfLines={1}>
                {other}
              </ThemedText>
              <ThemedText color={strong} numberOfLines={3}>
                {english?.definitions[0]?.definition ?? amharic?.english ?? ''}
              </ThemedText>
            </>
          ) : (
            <>
              <ThemedText
                variant={[...word].length > LARGE_WORD[language] ? 'featureLong' : 'feature'}
                color={strong}
                numberOfLines={1}>
                {word}
              </ThemedText>
              <ThemedText color={soft}>{aside ?? ''}</ThemedText>
            </>
          )}
        </View>
        <ThemedText variant="label" color={soft}>
          {turned ? ' ' : 'Tap to see the meaning'}
        </ThemedText>
      </Pressable>
      {turned ? (
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={`Open ${word}`}
          onPress={open}
          style={[styles.details, { left: spacing.lg + spacing.xs }]}>
          <ThemedText variant="label" weight="semibold" color={isToday ? 'onHighlight' : 'primary'}>
            See details
          </ThemedText>
          <Ionicons
            name="arrow-forward"
            size={18}
            color={isToday ? colors.onHighlight : colors.primary}
          />
        </Pressable>
      ) : null}
      {isToday && REMINDER_SUPPORTED ? <Bell language={language} /> : null}
      {english ? (
        <View style={styles.speaker}>
          <SpeakButton text={english.word} color={isToday ? 'onHighlight' : 'primary'} />
        </View>
      ) : null}
    </Animated.View>
  );
}

/** Turns the daily notification on, in the language of the card, or off. */
function Bell({ language }: { language: Language }) {
  const { colors } = useTheme();
  const on = useStored(reminder) !== 'off';
  const [blocked, setBlocked] = useState(false);

  const change = async () => {
    if (blocked) {
      setBlocked(false);
      Linking.openSettings();
      return;
    }
    setBlocked(!(await changeReminder(on ? 'off' : language)));
  };

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: on }}
      accessibilityLabel={
        blocked ? 'Notifications are blocked. Open the phone’s settings' : 'Daily word notification'
      }
      onPress={change}
      style={({ pressed }) => [styles.bell, pressed && { opacity: 0.6 }]}>
      {blocked || on ? (
        <ThemedText variant="caption" weight="medium" color="onHighlight">
          {blocked ? 'Allow in settings' : 'Daily at 9:00'}
        </ThemedText>
      ) : null}
      <Ionicons
        name={on ? 'notifications' : 'notifications-outline'}
        size={22}
        color={colors.onHighlight}
      />
    </Pressable>
  );
}

const DIAMOND =
  'M60 0 L120 60 L60 120 L0 60 Z M60 26 L94 60 L60 94 L26 60 Z M60 46 L74 60 L60 74 L46 60 Z';

/** Tibeb diamonds that turn slowly behind the word. */
function TurningDiamonds({ color }: { color: string }) {
  const reduceMotion = useReduceMotion();
  const [angle] = useState(() => new Animated.Value(0));

  useFocusEffect(
    useCallback(() => {
      if (reduceMotion) return;
      angle.setValue(0);
      const turning = Animated.loop(
        Animated.timing(angle, {
          toValue: 1,
          duration: 24000,
          easing: Easing.linear,
          useNativeDriver: NATIVE_DRIVER,
        }),
      );
      turning.start();
      return () => turning.stop();
    }, [angle, reduceMotion]),
  );

  const turn = (to: string) => ({
    transform: [{ rotate: angle.interpolate({ inputRange: [0, 1], outputRange: ['0deg', to] }) }],
  });
  return (
    <View aria-hidden pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.View style={[styles.large, turn('360deg')]}>
        <Svg width={190} height={190} viewBox="0 0 120 120">
          <Path d={DIAMOND} fill={color} fillRule="evenodd" />
        </Svg>
      </Animated.View>
      <Animated.View style={[styles.small, turn('-360deg')]}>
        <Svg width={84} height={84} viewBox="0 0 120 120">
          <Path d={DIAMOND} fill={color} fillRule="evenodd" />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { height: DAILY_CARD_HEIGHT, overflow: 'hidden' },
  face: { justifyContent: 'space-between' },
  middle: { flex: 1, justifyContent: 'center' },
  details: {
    position: 'absolute',
    bottom: 4,
    minHeight: touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  bell: {
    position: 'absolute',
    top: 6,
    right: 8,
    minWidth: touchTarget,
    minHeight: touchTarget,
    paddingHorizontal: 12,
    gap: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  speaker: { position: 'absolute', bottom: 6, right: 8 },
  large: { position: 'absolute', right: -62, top: 14 },
  small: { position: 'absolute', right: 96, top: -44 },
});
