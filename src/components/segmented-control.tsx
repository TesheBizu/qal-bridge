import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import { ThemedText } from './themed-text';

export type Segment<T extends string> = { value: T; label: string; accessibilityLabel?: string };

type SegmentedControlProps<T extends string> = {
  label: string;
  options: readonly Segment<T>[];
  value: T;
  onChange: (value: T) => void;
  /** `hero` sits on the green header, `page` on the page itself. */
  tone?: 'hero' | 'page';
};

/** A row of choices where exactly one is on. */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  tone = 'page',
}: SegmentedControlProps<T>) {
  const { colors, radius } = useTheme();
  const look =
    tone === 'hero'
      ? { track: colors.heroRaised, text: colors.onHero, on: colors.onHero, onText: colors.hero }
      : { track: colors.border, text: colors.text, on: colors.primary, onText: colors.onPrimary };
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={[styles.track, { backgroundColor: look.track, borderRadius: radius.sm + 1 }]}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityLabel={option.accessibilityLabel ?? option.label}
            accessibilityState={{ checked: selected }}
            aria-checked={selected}
            hitSlop={{ top: 6, bottom: 8 }}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [
              styles.option,
              { borderRadius: radius.sm - 1 },
              selected && { backgroundColor: look.on },
              pressed && !selected && { opacity: 0.7 },
            ]}>
            <ThemedText
              variant="label"
              weight="semibold"
              maxFontSizeMultiplier={1.5}
              style={{ color: selected ? look.onText : look.text }}>
              {option.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', padding: 2 },
  option: { flex: 1, minHeight: 30, alignItems: 'center', justifyContent: 'center' },
});
