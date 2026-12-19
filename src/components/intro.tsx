import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState, type ComponentProps } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { headwordFont, palette, radius, spacing, touchTarget, useTheme } from '@/theme';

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
const BUTTON_AT = FEATURE_AT + FEATURES.length * FEATURE_STEP + 150;

/**
 * The first screen after installing: the logo in full, what Qal Bridge is, and
 * a way in. The parts arrive one after the other; with reduced motion they are
 * simply there.
 */
export function Intro({ onDone }: { onDone: () => void }) {
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReduceMotion();
  const [leaving, setLeaving] = useState(false);
  const [screen] = useState(() => new Animated.Value(1));
  const [logo] = useState(() => new Animated.Value(0));
  const [float] = useState(() => new Animated.Value(0));
  const [drift] = useState(() => new Animated.Value(0));
  const [parts] = useState(() =>
    Array.from({ length: FEATURES.length + 3 }, () => new Animated.Value(0)),
  );
  const [title, tagline, ...rest] = parts;
  const features = rest.slice(0, FEATURES.length);
  const button = rest[FEATURES.length];

  useEffect(() => {
    if (reduceMotion) {
      [logo, ...parts].forEach((value) => value.setValue(1));
      return;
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
      rise(tagline, TEXT_AT + 160),
      ...features.map((value, index) => rise(value, FEATURE_AT + index * FEATURE_STEP)),
      rise(button, BUTTON_AT),
      loop(float, 2400),
      loop(drift, 7000),
    ]);
    all.start();
    return () => all.stop();
  }, [reduceMotion, logo, float, drift, parts, title, tagline, features, button]);

  const leave = () => {
    if (leaving) return;
    setLeaving(true);
    if (reduceMotion) return onDone();
    Animated.timing(screen, {
      toValue: 0,
      duration: 380,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: NATIVE_DRIVER,
    }).start(() => onDone());
  };

  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      leave();
      return true;
    });
    return () => listener.remove();
  });

  const arrive = (value: Animated.Value, distance = 18) => ({
    opacity: value,
    transform: [
      { translateY: value.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) },
    ],
  });
  // Small phones keep the button on screen.
  const short = height < 700;
  const logoWidth = Math.min(width * 0.62, height * (height < 620 ? 0.2 : short ? 0.24 : 0.3), 280);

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
        <ScrollView
          contentContainerStyle={[styles.page, short && styles.tightPage]}
          bounces={false}>
          <View style={[styles.column, short && styles.tight]}>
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

            <Animated.View style={arrive(tagline)}>
              <ThemedText color="onHero" style={styles.text}>
                A free Amharic and English dictionary in your pocket. Qal (ቃል) means “word”.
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

            <Animated.View style={[styles.stretch, arrive(button, 24)]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Start exploring"
                onPress={leave}
                style={({ pressed }) => [
                  styles.button,
                  { backgroundColor: colors.accent },
                  pressed && { transform: [{ scale: 0.97 }] },
                ]}>
                <ThemedText weight="semibold" style={{ color: palette.ink }}>
                  Start exploring
                </ThemedText>
                <Ionicons name="arrow-forward" size={18} color={palette.ink} aria-hidden />
              </Pressable>
            </Animated.View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  page: { flexGrow: 1, justifyContent: 'center', padding: spacing.xl },
  column: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    alignItems: 'center',
    gap: spacing.lg,
  },
  tight: { gap: spacing.sm + 2 },
  tightPage: { paddingVertical: spacing.md },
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
  stretch: { alignSelf: 'stretch', marginTop: spacing.sm },
  button: {
    minHeight: touchTarget + 4,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
});
