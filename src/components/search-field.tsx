import Ionicons from '@expo/vector-icons/Ionicons';
import { useState, type ComponentRef, type RefObject } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View, type TextStyle } from 'react-native';

import type { Language } from '@/dictionary';
import { fontFamily, hasEthiopic, touchTarget, useTheme } from '@/theme';

export type SearchInput = ComponentRef<typeof TextInput>;

type SearchFieldProps = {
  ref: RefObject<SearchInput | null>;
  language: Language;
  /** The app's Amharic keyboard is in use, so the phone's own must stay closed. */
  fidelKeys: boolean;
  /** The Amharic keyboard is open and types into this field. */
  active: boolean;
  onFocus: () => void;
  value: string;
  onChangeText: (text: string) => void;
};

/** The search box: follows the typed script, shows focus on the whole box, clears in one tap. */
export function SearchField({
  ref,
  language,
  fidelKeys,
  active,
  onFocus,
  value,
  onChangeText,
}: SearchFieldProps) {
  const { colors, spacing, radius } = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <View
      style={[
        styles.box,
        {
          backgroundColor: colors.surface,
          borderColor: focused || active ? colors.accent : colors.surface,
          borderRadius: radius.lg,
          paddingLeft: spacing.lg,
          gap: spacing.md,
        },
      ]}>
      <Ionicons name="search" size={20} color={colors.textMuted} aria-hidden />
      <TextInput
        ref={ref}
        inputMode={fidelKeys ? 'none' : 'text'}
        // The Amharic keyboard types at the end, so the cursor stays there.
        selection={fidelKeys ? { start: value.length, end: value.length } : undefined}
        accessibilityLabel="Search words"
        placeholder={language === 'en' ? 'Search English or Amharic' : 'ቃል ይፈልጉ'}
        placeholderTextColor={colors.textMuted}
        selectionColor={colors.primary}
        maxFontSizeMultiplier={1.3}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        value={value}
        onChangeText={onChangeText}
        onFocus={() => {
          setFocused(true);
          onFocus();
        }}
        onBlur={() => setFocused(false)}
        style={[
          styles.input,
          webInput,
          {
            color: colors.text,
            fontFamily:
              fontFamily[hasEthiopic(value) || (!value && language === 'am') ? 'ethiopic' : 'latin']
                .medium,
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
            ref.current?.focus();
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
