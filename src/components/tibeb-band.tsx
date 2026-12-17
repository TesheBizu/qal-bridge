import { useFocusEffect } from 'expo-router';
import { useCallback, useId, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Defs, Path, Pattern, Rect } from 'react-native-svg';

import { useTheme } from '@/theme';

import { NATIVE_DRIVER, useReduceMotion } from './use-reduce-motion';

const UNIT = 28;
const HEIGHT = 14;
/** Time to move by one diamond. Slow, so it never competes with the words. */
const STEP_MS = 2600;

/**
 * The woven border (tibeb) of a habesha kemis: linked diamonds in gold and
 * white. It closes the header of every screen and glides slowly to the right,
 * like cloth leaving the loom. Purely decorative.
 */
export function TibebBand() {
  const { colors } = useTheme();
  // Tabs stay mounted, and an SVG pattern in a hidden tab cannot be shared.
  const id = `tibeb-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const reduceMotion = useReduceMotion();
  const [shift] = useState(() => new Animated.Value(0));

  // Only the open screen moves, to spare the battery.
  useFocusEffect(
    useCallback(() => {
      if (reduceMotion) return;
      shift.setValue(0);
      const glide = Animated.loop(
        Animated.timing(shift, {
          toValue: 1,
          duration: STEP_MS,
          easing: Easing.linear,
          useNativeDriver: NATIVE_DRIVER,
        }),
      );
      glide.start();
      return () => glide.stop();
    }, [reduceMotion, shift]),
  );

  const translateX = shift.interpolate({ inputRange: [0, 1], outputRange: [0, UNIT] });
  return (
    <View aria-hidden style={[styles.band, { backgroundColor: colors.hero }]}>
      {/* One diamond wider than the screen, so the next one slides in from the left. */}
      <Animated.View style={[styles.cloth, { transform: [{ translateX }] }]}>
        <Svg width="100%" height={HEIGHT}>
          <Defs>
            <Pattern id={id} width={UNIT} height={HEIGHT} patternUnits="userSpaceOnUse">
              <Path d="M14 0 L25 7 L14 14 L3 7Z" fill={colors.accent} />
              <Path d="M14 3.6 L19.4 7 L14 10.4 L8.6 7Z" fill={colors.hero} />
              <Path d="M14 5.6 L16.2 7 L14 8.4 L11.8 7Z" fill={colors.onHero} />
              <Path d="M0 3.4 L5.6 0 L0 0Z M28 3.4 L22.4 0 L28 0Z" fill={colors.onHero} />
              <Path d="M0 10.6 L5.6 14 L0 14Z M28 10.6 L22.4 14 L28 14Z" fill={colors.onHero} />
            </Pattern>
          </Defs>
          <Rect width="100%" height={HEIGHT} fill={`url(#${id})`} />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  band: { height: HEIGHT, overflow: 'hidden' },
  cloth: { position: 'absolute', top: 0, bottom: 0, left: -UNIT, right: 0 },
});
