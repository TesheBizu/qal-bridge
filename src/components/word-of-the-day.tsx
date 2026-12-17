import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState, type ComponentRef } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';

import { useDailyWords, type Language } from '@/dictionary';
import { maxContentWidth, spacing, touchTarget, useTheme } from '@/theme';

import { DAILY_CARD_HEIGHT, DailyCard } from './daily-card';

/** The side margins of a screen. */
const GUTTER = spacing.lg + spacing.xs;
const GAP = 12;
/** How much of yesterday's card shows beside today's, as an invitation to swipe. */
const PEEK = 22;

const DAYS = ['yesterday', 'today'] as const;
type Day = (typeof DAYS)[number];

/** Yesterday's and today's word, side by side. It opens on today; swiping right goes back. */
export function WordOfTheDay({ language }: { language: Language }) {
  const { colors } = useTheme();
  const [date, setDate] = useState(() => new Date());
  // A good guess until it is measured. The static web page has no window to ask.
  const guess = Math.min(useWindowDimensions().width, maxContentWidth) - 2 * GUTTER;
  const [measured, setWidth] = useState(0);
  const width = measured || (Platform.OS === 'web' ? 0 : guess);
  const [shown, setShown] = useState<Day>('today');
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const words = useDailyWords(date);

  // The app may stay open past midnight.
  useFocusEffect(
    useCallback(() => {
      setDate((before) => {
        const now = new Date();
        return before.toDateString() === now.toDateString() ? before : now;
      });
    }, []),
  );

  const cardWidth = width - PEEK - GAP;
  const todayAt = Math.max(0, cardWidth + GAP - PEEK);
  const show = (day: Day, animated = true) => {
    setShown(day);
    scroller.current?.scrollTo({ x: day === 'today' ? todayAt : 0, animated });
  };

  return (
    <View>
      <View
        style={styles.frame}
        onLayout={({ nativeEvent }) => setWidth(Math.round(nativeEvent.layout.width))}>
        {width > 0 ? (
          <ScrollView
            ref={scroller}
            horizontal
            showsHorizontalScrollIndicator={false}
            decelerationRate="fast"
            snapToOffsets={[0, todayAt]}
            contentOffset={{ x: todayAt, y: 0 }}
            onContentSizeChange={() => show('today', false)}
            onScroll={({ nativeEvent }) =>
              setShown(nativeEvent.contentOffset.x < todayAt / 2 ? 'yesterday' : 'today')
            }
            // The throttled events can miss the last one, which is the one that counts.
            onMomentumScrollEnd={({ nativeEvent }) =>
              setShown(nativeEvent.contentOffset.x < todayAt / 2 ? 'yesterday' : 'today')
            }
            scrollEventThrottle={32}
            contentContainerStyle={styles.cards}>
            {DAYS.map((day) => (
              <DailyCard
                // A new day or language starts with its meaning hidden again.
                key={`${day}:${language}:${words?.[day].amharic.key ?? ''}`}
                pair={words?.[day] ?? null}
                language={language}
                title={day === 'today' ? 'Word of the day' : 'Yesterday’s word'}
                isToday={day === 'today'}
                width={cardWidth}
              />
            ))}
          </ScrollView>
        ) : null}
      </View>
      <View style={styles.dots}>
        {DAYS.map((day) => (
          <Pressable
            key={day}
            accessibilityRole="button"
            accessibilityLabel={day === 'today' ? 'Show today’s word' : 'Show yesterday’s word'}
            accessibilityState={{ selected: shown === day }}
            onPress={() => show(day)}
            style={styles.dotArea}>
            <View
              style={[
                styles.dot,
                shown === day
                  ? { width: 22, backgroundColor: colors.primary }
                  : { width: 8, backgroundColor: colors.textMuted },
              ]}
            />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Reserves the height, so the page does not jump when the words load.
  frame: { height: DAILY_CARD_HEIGHT },
  cards: { gap: GAP },
  dots: { flexDirection: 'row', justifyContent: 'center', height: 24 },
  dotArea: {
    minWidth: touchTarget,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: { height: 8, borderRadius: 4 },
});
