import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useRef, useState, type ComponentProps } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { headwordFont, radius, spacing, useTheme } from '@/theme';

import { BrandMark } from './brand-mark';
import { ThemedText } from './themed-text';
import { NATIVE_DRIVER, useReduceMotion } from './use-reduce-motion';

const FEATURES: { icon: ComponentProps<typeof Ionicons>['name']; text: string }[] = [
  { icon: 'swap-horizontal', text: 'Amharic and English, both ways' },
  { icon: 'text', text: 'Type in ፊደል or in Latin letters' },
  { icon: 'cloud-offline-outline', text: 'Works without internet' },
  { icon: 'sparkles-outline', text: 'A new word and practice every day' },
];

/** Letters that drift slowly behind the logo. */
const DRIFTING = [
  { letter: 'ቃ', left: '-8%', top: '6%', size: 190 },
  { letter: 'ል', left: '62%', top: '30%', size: 230 },
  { letter: 'ፊ', left: '4%', top: '62%', size: 150 },
] as const;

/** When each part arrives, in milliseconds. */
const LOGO_AT = 150;
const TEXT_AT = 650;
const FEATURE_AT = 1050;
const FEATURE_STEP = 130;
/** The last part is in place at about 2.1 s; the intro stays a moment, then leaves by itself. */
const LEAVE_AT = 3300;
const LEAVE_AT_REDUCED_MOTION = 1800;
const FADE_MS = 380;

/**
 * Plays every time the app opens or comes back: the logo in full, the line
 * "every word is a bridge", and what the app does. The parts arrive one after
 * the other, then the intro fades into the app by itself. A tap skips it. With
 * reduced motion everything is simply there.
 */
export function Intro({ onDone }: { onDone: () => void }) {
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReduceMotion();
  const leaving = useRef(false);
  const [screen] = useState(() => new Animated.Value(1));
  const [logo] = useState(() => new Animated.Value(0));
  const [float] = useState(() => new Animated.Value(0));
  const [drift] = useState(() => new Animated.Value(0));
  const [title] = useState(() => new Animated.Value(0));
  const [features] = useState(() => FEATURES.map(() => new Animated.Value(0)));

  const leave = () => {
    if (leaving.current) return;
    leaving.current = true;
    if (reduceMotion) return onDone();
    Animated.timing(screen, {
      toValue: 0,
      duration: FADE_MS,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: NATIVE_DRIVER,
    }).start(() => onDone());
  };
  // The timer must call the latest version, not the one of the first render.
  const leaveNow = useRef(leave);
  useEffect(() => {
    leaveNow.current = leave;
  });

  useEffect(() => {
    const timer = setTimeout(
      () => leaveNow.current(),
      reduceMotion ? LEAVE_AT_REDUCED_MOTION : LEAVE_AT,
    );
    if (reduceMotion) {
      [logo, title, ...features].forEach((value) => value.setValue(1));
      return () => clearTimeout(timer);
    }
    const rise = (value: Animated.Value, delay: number) =>
      Animated.timing(value, {
        toValue: 1,
        delay,
        duration: 520,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: NATIVE_DRIVER,
      });
    const loop = (value: Animated.Value, duration: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(value, {
            toValue: 1,
            duration,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: NATIVE_DRIVER,
          }),
          Animated.timing(value, {
            toValue: 0,
            duration,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: NATIVE_DRIVER,
          }),
        ]),
      );
    const all = Animated.parallel([
      Animated.spring(logo, {
        toValue: 1,
        delay: LOGO_AT,
        speed: 7,
        bounciness: 9,
        useNativeDriver: NATIVE_DRIVER,
      }),
      rise(title, TEXT_AT),
      ...features.map((value, index) => rise(value, FEATURE_AT + index * FEATURE_STEP)),
      loop(float, 2400),
      loop(drift, 7000),
    ]);
    all.start();
    return () => {
      clearTimeout(timer);
      all.stop();
    };
  }, [reduceMotion, logo, float, drift, title, features]);

  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      leaveNow.current();
      return true;
    });
    return () => listener.remove();
  }, []);

  const arrive = (value: Animated.Value, distance = 18) => ({
    opacity: value,
    transform: [
      { translateY: value.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) },
    ],
  });
  // Small phones get a smaller logo.
  const logoWidth = Math.min(width * 0.62, height * (height < 620 ? 0.22 : 0.3), 280);

  return (
    <Animated.View
      accessibilityViewIsModal
      style={[
        StyleSheet.absoluteFill,
        {
          backgroundColor: colors.hero,
          opacity: screen,
          transform: [
            { scale: screen.interpolate({ inputRange: [0, 1], outputRange: [1.06, 1] }) },
          ],
        },
      ]}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none" aria-hidden>
        {DRIFTING.map(({ letter, left, top, size }, index) => (
          <Animated.View
            key={letter}
            style={{
              position: 'absolute',
              left,
              top,
              opacity: logo,
              transform: [
                {
                  translateY: drift.interpolate({
                    inputRange: [0, 1],
                    outputRange: index % 2 ? [14, -14] : [-10, 12],
                  }),
                },
                {
                  rotate: drift.interpolate({
                    inputRange: [0, 1],
                    outputRange: index % 2 ? ['4deg', '-3deg'] : ['-4deg', '3deg'],
                  }),
                },
              ],
            }}>
            <Text
              allowFontScaling={false}
              style={{
                color: colors.heroRaised,
                fontFamily: headwordFont,
                fontSize: size,
                lineHeight: size * 1.35,
              }}>
              {letter}
            </Text>
          </Animated.View>
        ))}
      </View>
      <SafeAreaView style={styles.fill}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Skip the intro"
          onPress={leave}
          style={styles.page}>
          <View style={styles.column}>
            <Animated.View
              style={[
                styles.logo,
                {
                  opacity: logo,
                  transform: [
                    { scale: logo.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) },
                    { translateY: float.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }) },
                  ],
                },
              ]}>
              <BrandMark width={logoWidth} title={false} />
            </Animated.View>

            <Animated.View style={[styles.centered, arrive(title)]}>
              <ThemedText
                variant="display"
                color="onHero"
                accessibilityRole="header"
                style={styles.title}>
                Qal Bridge
              </ThemedText>
              <ThemedText variant="title" color="accent" weight="semibold">
                እያንዳንዱ ቃል ድልድይ ነው።
              </ThemedText>
              <ThemedText color="onHeroMuted" style={styles.text}>
                Every word is a bridge.
              </ThemedText>
            </Animated.View>

            <View style={styles.features}>
              {FEATURES.map(({ icon, text }, index) => (
                <Animated.View
                  key={text}
                  style={[
                    styles.feature,
                    { backgroundColor: colors.heroRaised },
                    {
                      opacity: features[index],
                      transform: [
                        {
                          translateX: features[index].interpolate({
                            inputRange: [0, 1],
                            outputRange: [index % 2 ? 28 : -28, 0],
                          }),
                        },
                      ],
                    },
                  ]}>
                  <Ionicons name={icon} size={18} color={colors.accent} aria-hidden />
                  <ThemedText variant="label" color="onHero" style={styles.fill}>
                    {text}
                  </ThemedText>
                </Animated.View>
              ))}
            </View>
          </View>
        </Pressable>
      </SafeAreaView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  page: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.xl },
  column: { width: '100%', maxWidth: 420, alignItems: 'center', gap: spacing.xl },
  logo: { marginBottom: spacing.xs },
  centered: { alignItems: 'center', gap: spacing.xs },
  title: { fontSize: 32, lineHeight: 40 },
  text: { textAlign: 'center' },
  features: { alignSelf: 'stretch', gap: spacing.sm },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
  },
});
