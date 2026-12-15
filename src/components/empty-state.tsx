import { Link, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { headwordFont, touchTarget, useTheme } from '@/theme';

import { ThemedText } from './themed-text';

type EmptyStateProps = {
  /** Three fidel, drawn as a fan of word cards. */
  letters: readonly [string, string, string];
  title: string;
  message: string;
  action: { label: string; href: Href };
};

export function EmptyState({ letters, title, message, action }: EmptyStateProps) {
  const { colors, spacing, radius } = useTheme();
  const cards = [
    { letter: letters[0], fill: colors.hero, ink: colors.onHero, place: styles.left },
    { letter: letters[2], fill: colors.surfaceMuted, ink: colors.primary, place: styles.right },
    { letter: letters[1], fill: colors.highlight, ink: colors.onHighlight, place: styles.middle },
  ];
  return (
    <View style={[styles.container, { gap: spacing.sm, paddingVertical: spacing.xl }]}>
      <View style={[styles.fan, { marginBottom: spacing.xl }]} aria-hidden>
        {cards.map((card) => (
          <View
            key={card.letter}
            style={[
              styles.card,
              card.place,
              {
                backgroundColor: card.fill,
                borderRadius: radius.lg,
                borderColor: colors.background,
              },
            ]}>
            <Text
              allowFontScaling={false}
              style={[styles.letter, { color: card.ink, fontFamily: headwordFont }]}>
              {card.letter}
            </Text>
          </View>
        ))}
      </View>
      <ThemedText variant="title" style={styles.centered}>
        {title}
      </ThemedText>
      <ThemedText color="textMuted" style={[styles.centered, styles.message]}>
        {message}
      </ThemedText>
      <Link href={action.href} asChild>
        <Pressable
          android_ripple={{ color: colors.heroRaised, foreground: true }}
          accessibilityRole="link"
          style={StyleSheet.flatten([
            styles.button,
            {
              backgroundColor: colors.primary,
              borderRadius: radius.md,
              paddingHorizontal: spacing.xl,
              marginTop: spacing.lg,
            },
          ])}>
          <ThemedText color="onPrimary" weight="semibold">
            {action.label}
          </ThemedText>
        </Pressable>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  fan: { width: 240, height: 156 },
  card: {
    position: 'absolute',
    width: 104,
    height: 136,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  left: { left: 10, top: 16, transform: [{ rotate: '-10deg' }] },
  middle: { left: 68, top: 0 },
  right: { right: 10, top: 16, transform: [{ rotate: '10deg' }] },
  letter: { fontSize: 56, lineHeight: 84, includeFontPadding: false },
  centered: { textAlign: 'center' },
  message: { maxWidth: 320 },
  button: { overflow: 'hidden', minHeight: touchTarget, justifyContent: 'center' },
});
