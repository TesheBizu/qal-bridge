import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { speakEnglish } from '@/speech';
import { touchTarget, useTheme, type ThemeColors } from '@/theme';

type SpeakButtonProps = { text: string; size?: number; color?: keyof ThemeColors };

const ICONS = { idle: 'volume-medium', speaking: 'volume-high', failed: 'volume-mute' } as const;

/** Says an English word aloud. */
export function SpeakButton({ text, size = 22, color = 'textMuted' }: SpeakButtonProps) {
  const { colors } = useTheme();
  const [state, setState] = useState<keyof typeof ICONS>('idle');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        state === 'failed' ? `Could not play ${text}. Try again` : `Hear ${text} in English`
      }
      android_ripple={{ color: colors.border, borderless: true, radius: 24 }}
      onPress={() => {
        setState('speaking');
        speakEnglish(text, {
          onEnd: () => setState('idle'),
          onError: () => setState('failed'),
        });
      }}
      style={({ pressed }) => [styles.button, pressed && { opacity: 0.6 }]}>
      <Ionicons
        name={ICONS[state]}
        size={size}
        color={state === 'speaking' && color === 'textMuted' ? colors.primary : colors[color]}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: touchTarget,
    height: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
