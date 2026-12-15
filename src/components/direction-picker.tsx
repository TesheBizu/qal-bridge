import { Pressable, StyleSheet, View } from 'react-native';

import type { Direction } from '@/dictionary';
import { useTheme } from '@/theme';

import { ThemedText } from './themed-text';

const OPTIONS: { value: Direction; label: string; accessibilityLabel: string }[] = [
  { value: 'both', label: 'Both', accessibilityLabel: 'Search both languages' },
  { value: 'am-en', label: 'From Amharic', accessibilityLabel: 'Amharic to English' },
  { value: 'en-am', label: 'From English', accessibilityLabel: 'English to Amharic' },
];

type DirectionPickerProps = { value: Direction; onChange: (direction: Direction) => void };

/** Chooses which language the typed text is read as. */
export function DirectionPicker({ value, onChange }: DirectionPickerProps) {
  const { colors, radius } = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel="Search direction"
      style={[styles.track, { backgroundColor: colors.heroRaised, borderRadius: radius.md }]}>
      {OPTIONS.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityLabel={option.accessibilityLabel}
            accessibilityState={{ checked: selected }}
            aria-checked={selected}
            hitSlop={{ top: 3, bottom: 5 }}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [
              styles.option,
              { borderRadius: radius.sm },
              selected && { backgroundColor: colors.onHero },
              pressed && !selected && { opacity: 0.7 },
            ]}>
            <ThemedText
              variant="label"
              numberOfLines={2}
              maxFontSizeMultiplier={1.5}
              style={{ textAlign: 'center', color: selected ? colors.hero : colors.onHero }}>
              {option.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', padding: 3 },
  option: {
    flexGrow: 1,
    flexShrink: 1,
    minHeight: 40,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
