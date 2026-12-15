import { useEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useScrollToTop } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { headwordFont, maxContentWidth, useTheme } from '@/theme';

import { ThemedText } from './themed-text';
import { TibebBand } from './tibeb-band';

type ScreenProps = {
  title: string;
  /** Amharic title, set under the English one. Its first letter fills the header. */
  amharic: string;
  /** Controls that stay pinned to the top while the page scrolls. */
  header?: ReactNode;
  /** Hides the titles, to give results the room while searching. */
  compact?: boolean;
  /** The page returns to the top whenever this changes, e.g. for a new search. */
  scrollKey?: string;
  children?: ReactNode;
};

/**
 * Page frame: a green header with a large fidel and woven border, then a
 * centered column. The titles scroll away, so a small phone keeps its room
 * for words; only the controls and the border stay.
 */
export function Screen({
  title,
  amharic,
  header,
  compact = false,
  scrollKey = '',
  children,
}: ScreenProps) {
  const { colors, spacing } = useTheme();
  const gutter = spacing.lg + spacing.xs;
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  // Tapping the tab of the open screen goes back to the top.
  useScrollToTop(scroller);

  useEffect(() => {
    scroller.current?.scrollTo({ y: 0, animated: false });
  }, [scrollKey]);

  return (
    <View style={[styles.page, { backgroundColor: colors.background }]}>
      {/* Stays green behind the status bar while the titles scroll under it. */}
      <SafeAreaView edges={['top']} style={{ backgroundColor: colors.hero }}>
        <View style={{ height: spacing.sm }} />
      </SafeAreaView>
      <ScrollView
        ref={scroller}
        stickyHeaderIndices={[1]}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        // On web any scroll counts as a drag, even the jump to the top while typing.
        keyboardDismissMode={Platform.OS === 'web' ? 'none' : 'on-drag'}>
        <View style={[styles.titles, { backgroundColor: colors.hero }]}>
          {compact ? null : (
            <View
              style={[
                styles.column,
                {
                  paddingHorizontal: gutter,
                  paddingTop: spacing.md,
                  paddingBottom: spacing.lg,
                },
              ]}>
              <View
                style={[styles.letterFrame, { right: gutter }]}
                pointerEvents="none"
                aria-hidden>
                <Text
                  allowFontScaling={false}
                  style={[styles.letter, { color: colors.heroRaised, fontFamily: headwordFont }]}>
                  {[...amharic][0]}
                </Text>
              </View>
              <ThemedText variant="display" color="onHero" accessibilityRole="header">
                {title}
              </ThemedText>
              <ThemedText variant="title" color="onHeroMuted" weight="medium">
                {amharic}
              </ThemedText>
            </View>
          )}
        </View>
        <View>
          {header ? (
            <View style={[styles.center, { backgroundColor: colors.hero }]}>
              <View
                style={[
                  styles.column,
                  { paddingHorizontal: gutter, paddingBottom: spacing.md, gap: spacing.sm },
                ]}>
                {header}
              </View>
            </View>
          ) : null}
          <TibebBand />
        </View>
        <View
          style={[
            styles.column,
            styles.content,
            {
              paddingHorizontal: gutter,
              paddingTop: compact ? spacing.xs : spacing.lg + spacing.xs,
              paddingBottom: spacing.xxl,
              gap: spacing.xl,
            },
          ]}>
          {children}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  scroll: { flexGrow: 1 },
  titles: { alignItems: 'center', overflow: 'hidden' },
  center: { alignItems: 'center' },
  letterFrame: { position: 'absolute', top: -84 },
  letter: { fontSize: 190, lineHeight: 264, includeFontPadding: false },
  column: { width: '100%', maxWidth: maxContentWidth },
  content: { flexGrow: 1, alignSelf: 'center' },
});
