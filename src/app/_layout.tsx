import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import {
  NotoSansEthiopic_400Regular,
  NotoSansEthiopic_500Medium,
  NotoSansEthiopic_600SemiBold,
  NotoSansEthiopic_700Bold,
} from '@expo-google-fonts/noto-sans-ethiopic';
import { NotoSerifEthiopic_600SemiBold } from '@expo-google-fonts/noto-serif-ethiopic';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import Head from 'expo-router/head';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { Intro } from '@/components/intro';
import { DictionaryProvider } from '@/dictionary/provider';
import { useReminder } from '@/reminder';
import { useTheme } from '@/theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const theme = useTheme();
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    NotoSansEthiopic_400Regular,
    NotoSansEthiopic_500Medium,
    NotoSansEthiopic_600SemiBold,
    NotoSansEthiopic_700Bold,
    NotoSerifEthiopic_600SemiBold,
  });
  const ready = fontsLoaded || fontError !== null;

  // Also part of the static web page, before anything has loaded.
  const head = (
    <Head>
      <title>Qal Bridge: Amharic and English dictionary</title>
      {/* Colors the phone browser's address bar to match the header. */}
      <meta name="theme-color" content={theme.colors.hero} />
    </Head>
  );

  if (!ready) return head;

  const base = theme.scheme === 'dark' ? DarkTheme : DefaultTheme;
  const navigationTheme = {
    ...base,
    colors: {
      ...base.colors,
      primary: theme.colors.primary,
      background: theme.colors.background,
      card: theme.colors.surface,
      text: theme.colors.text,
      border: theme.colors.border,
    },
  };

  return (
    <ThemeProvider value={navigationTheme}>
      {head}
      {/* Every screen opens on the green header, in both themes. */}
      <StatusBar style="light" />
      <DictionaryProvider>
        <HideSplash />
        <Stack screenOptions={{ headerShown: false }} />
        <DailyReminder />
        <IntroOnStart />
      </DictionaryProvider>
    </ThemeProvider>
  );
}

/** After the Stack, so a tapped notification finds its page ready. */
function DailyReminder() {
  useReminder();
  return null;
}

const noChanges = () => () => undefined;

/**
 * The intro, over everything, every time the app opens and every time it
 * comes back from the background. Only after mounting: the static web page is
 * made without a phone around it and must not contain the intro.
 */
function IntroOnStart() {
  const mounted = useSyncExternalStore(
    noChanges,
    () => true,
    () => false,
  );
  const [showing, setShowing] = useState(true);
  const [round, setRound] = useState(0);
  useEffect(() => {
    let away = false;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') away = true;
      else if (state === 'active' && away) {
        away = false;
        setRound((current) => current + 1);
        setShowing(true);
      }
    });
    return () => subscription.remove();
  }, []);
  if (!mounted || !showing) return null;
  return <Intro key={round} onDone={() => setShowing(false)} />;
}

/** Rendered once the dictionary is open, so the splash never gives way to a blank screen. */
function HideSplash() {
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);
  return null;
}
