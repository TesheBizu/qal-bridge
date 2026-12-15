import Ionicons from '@expo/vector-icons/Ionicons';
import { useRef, useState, type ComponentRef } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View, type TextStyle } from 'react-native';

import { fontFamily, hasEthiopic, touchTarget, useTheme } from '@/theme';

type SearchFieldProps = {
  value: string;
  onChangeText: (text: string) => void;
};

/** The search box: follows the typed script, shows focus on the whole box, clears in one tap. */
export function SearchField({ value, onChangeText }: SearchFieldProps) {
  const { colors, spacing, radius } = useTheme();
  const [focused, setFocused] = useState(false);
  const input = useRef<ComponentRef<typeof TextInput>>(null);

  return (
    <View
      style={[
        styles.box,
        {
          backgroundColor: colors.surface,
          borderColor: focused ? colors.accent : colors.surface,
          borderRadius: radius.lg,
          paddingLeft: spacing.lg,
          gap: spacing.md,
        },
      ]}>
      <Ionicons name="search" size={20} color={colors.textMuted} aria-hidden />
      <TextInput
        ref={input}
        accessibilityLabel="Search words"
        placeholder="English or Amharic"
        placeholderTextColor={colors.textMuted}
        selectionColor={colors.primary}
        maxFontSizeMultiplier={1.3}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[
          styles.input,
          webInput,
          {
            color: colors.text,
            fontFamily: fontFamily[hasEthiopic(value) ? 'ethiopic' : 'latin'].medium,
          },
        ]}
      />
      {value.length > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          android_ripple={{ color: colors.border, borderless: true, radius: 22 }}
          onPress={() => {
            onChangeText('');
            input.current?.focus();
          }}
          style={({ pressed }) => [styles.clear, pressed && { opacity: 0.6 }]}>
          <Ionicons name="close-circle" size={22} color={colors.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

/** The box itself shows focus, so the browser's inner outline is redundant. */
const webInput = (Platform.OS === 'web' ? { outlineStyle: 'none' } : null) as TextStyle | null;

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', borderWidth: 2, height: 54 },
  input: { flex: 1, minWidth: 0, height: '100%', fontSize: 18, paddingVertical: 0 },
  clear: {
    width: touchTarget,
    height: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
