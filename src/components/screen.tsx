import { useEffect, useRef, type ComponentRef, type ReactElement, type ReactNode } from 'react';
import { FlatList, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useScrollToTop } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { headwordFont, maxContentWidth, useTheme } from '@/theme';

import { ThemedText } from './themed-text';
import { TibebBand } from './tibeb-band';

/** A long list that continues the page. Only the rows near the screen are drawn. */
type ScreenList<T> = {
  items: readonly T[];
  keyOf: (item: T) => string;
  renderItem: (item: T, index: number) => ReactElement;
  onEndReached?: () => void;
};

type ScreenProps<T> = {
  title: string;
  /** Amharic title, set under the English one. Its first letter fills the header. */
  amharic: string;
  /** A row above everything that never scrolls, such as a Back button. */
  top?: ReactNode;
  /** A round button that floats over the bottom left corner. */
  floating?: ReactNode;
  /** Replaces the two titles. */
  heading?: ReactNode;
  /** Controls that stay pinned to the top while the page scrolls. */
  header?: ReactNode;
  /** Hides the titles, to give results the room while searching. */
  compact?: boolean;
  /** The page returns to the top whenever this changes, e.g. for a new search. */
  scrollKey?: string;
  children?: ReactNode;
  list?: ScreenList<T>;
  /** Stays at the bottom, below the scrolling part, such as a keyboard. */
  footer?: ReactNode;
  onScrollStart?: () => void;
};

/** The two parts every page starts with; list rows follow them. */
type Row<T> = { part: 'controls' | 'content' } | { item: T; index: number };

/**
 * Page frame: a green header with a large fidel and woven border, then a
 * centered column. The titles scroll away, so a small phone keeps its room
 * for words; only the controls and the border stay.
 */
export function Screen<T>({
  title,
  amharic,
  top,
  floating,
  heading,
  header,
  compact = false,
  scrollKey = '',
  children,
  list,
  footer,
  onScrollStart,
}: ScreenProps<T>) {
  const { colors, spacing } = useTheme();
  const gutter = spacing.lg + spacing.xs;
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const flatList = useRef<FlatList<Row<T>>>(null);
  const hasList = list !== undefined;
  // Tapping the tab of the open screen goes back to the top.
  useScrollToTop(scroller);
  useScrollToTop(flatList);

  useEffect(() => {
    scroller.current?.scrollTo({ y: 0, animated: false });
    flatList.current?.scrollToOffset({ offset: 0, animated: false });
  }, [scrollKey]);

  const titles = (
    <View style={[styles.titles, { backgroundColor: colors.hero }]}>
      {compact ? null : (
        <View
          style={[
            styles.column,
            {
              paddingHorizontal: gutter,
              paddingTop: top ? 0 : spacing.sm,
              paddingBottom: spacing.md,
            },
          ]}>
          <View style={[styles.letterFrame, { right: gutter }]} pointerEvents="none" aria-hidden>
            <Text
              allowFontScaling={false}
              style={[styles.letter, { color: colors.heroRaised, fontFamily: headwordFont }]}>
              {[...amharic][0]}
            </Text>
          </View>
          {heading ?? (
            <>
              <ThemedText variant="display" color="onHero" accessibilityRole="header">
                {title}
              </ThemedText>
              <ThemedText variant="title" color="onHeroMuted" weight="medium">
                {amharic}
              </ThemedText>
            </>
          )}
        </View>
      )}
    </View>
  );
  const controls = (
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
  );
  const content = (
    <View
      style={[
        styles.column,
        hasList ? styles.row : styles.content,
        {
          paddingHorizontal: gutter,
          paddingTop: compact ? spacing.xs : spacing.lg + spacing.xs,
          paddingBottom: hasList ? spacing.sm : spacing.xxl,
          gap: spacing.xl,
        },
      ]}>
      {children}
    </View>
  );
  const rows: Row<T>[] = [
    { part: 'controls' },
    { part: 'content' },
    ...(list?.items ?? []).map((item, index) => ({ item, index })),
  ];
  const scrolling = {
    stickyHeaderIndices: [1],
    keyboardShouldPersistTaps: 'handled' as const,
    // On web any scroll counts as a drag, even the jump to the top while typing.
    keyboardDismissMode: Platform.OS === 'web' ? ('none' as const) : ('on-drag' as const),
    onScrollBeginDrag: Platform.OS === 'web' ? undefined : onScrollStart,
  };

  return (
    <View style={[styles.page, { backgroundColor: colors.background }]}>
      {/* Stays green behind the status bar while the titles scroll under it. */}
      <SafeAreaView edges={['top']} style={{ backgroundColor: colors.hero }}>
        {top ? (
          <View style={styles.center}>
            <View style={[styles.column, { paddingHorizontal: spacing.sm }]}>{top}</View>
          </View>
        ) : (
          <View style={{ height: spacing.sm }} />
        )}
      </SafeAreaView>
      <View style={styles.scroller}>
        {list ? (
          <FlatList
            ref={flatList}
            // The search field lives in this list. Its row is among the first, which
            // always stay mounted, so typing never loses the field.
            data={rows}
            keyExtractor={(row) => ('part' in row ? row.part : `word:${list.keyOf(row.item)}`)}
            renderItem={({ item: row }) => {
              if ('part' in row) return row.part === 'controls' ? controls : content;
              return (
                <View style={[styles.column, styles.row, { paddingHorizontal: gutter }]}>
                  {list.renderItem(row.item, row.index)}
                </View>
              );
            }}
            ListHeaderComponent={titles}
            ListFooterComponent={<View style={{ height: floating ? 96 : spacing.xxl }} />}
            onEndReached={list.onEndReached}
            onEndReachedThreshold={2}
            initialNumToRender={14}
            windowSize={9}
            contentContainerStyle={styles.scroll}
            {...scrolling}
          />
        ) : (
          <ScrollView ref={scroller} contentContainerStyle={styles.scroll} {...scrolling}>
            {titles}
            {controls}
            {content}
          </ScrollView>
        )}
        {floating ? (
          <View style={[styles.floating, { left: spacing.lg, bottom: spacing.lg }]}>
            {floating}
          </View>
        ) : null}
      </View>
      {footer}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  scroll: { flexGrow: 1 },
  titles: { alignItems: 'center', overflow: 'hidden' },
  center: { alignItems: 'center' },
  scroller: { flex: 1 },
  floating: { position: 'absolute' },
  letterFrame: { position: 'absolute', top: -66 },
  letter: { fontSize: 150, lineHeight: 208, includeFontPadding: false },
  column: { width: '100%', maxWidth: maxContentWidth },
  row: { alignSelf: 'center' },
  content: { flexGrow: 1, alignSelf: 'center' },
});
