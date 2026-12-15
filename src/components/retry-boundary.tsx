import * as SplashScreen from 'expo-splash-screen';
import { Component, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { touchTarget, useTheme } from '@/theme';

import { ThemedText } from './themed-text';

/** Waits before each automatic retry, in milliseconds. */
export const RETRY_DELAYS = [300, 700, 1500];

type Props = { children: ReactNode };
type State = { status: 'ok' | 'waiting' | 'failed'; retries: number };

/**
 * Opens the dictionary again when it fails to open. On the web only one page
 * at a time can hold the database file, and a page that is being reloaded
 * lets go of it a moment late. If it stays locked, says what to do.
 */
export class RetryBoundary extends Component<Props, State> {
  state: State = { status: 'ok', retries: 0 };
  private timer: ReturnType<typeof setTimeout> | undefined;

  static getDerivedStateFromError(): Partial<State> {
    return { status: 'waiting' };
  }

  componentDidCatch() {
    const delay = RETRY_DELAYS[this.state.retries];
    if (delay === undefined) {
      SplashScreen.hideAsync();
      this.setState({ status: 'failed' });
      return;
    }
    this.timer = setTimeout(
      () => this.setState(({ retries }) => ({ status: 'ok', retries: retries + 1 })),
      delay,
    );
  }

  componentWillUnmount() {
    clearTimeout(this.timer);
  }

  render() {
    if (this.state.status === 'ok') return this.props.children;
    if (this.state.status === 'waiting') return null;
    return <OpenFailed onRetry={() => this.setState({ status: 'ok', retries: 0 })} />;
  }
}

/** The likely cause, in words the reader can act on. */
export function reasonFor(os: string): string {
  if (os !== 'web') return 'Make sure the device has free storage, then try again.';
  // Browsers only give a page file storage over https, or on localhost.
  if (globalThis.isSecureContext === false) {
    return 'This address is not secure, so the browser blocks offline storage. Open the site with https:// instead.';
  }
  return 'Qal Bridge may be open in another tab. Close that tab, then try again.';
}

function OpenFailed({ onRetry }: { onRetry: () => void }) {
  const { colors, spacing, radius } = useTheme();
  return (
    <View
      style={[
        styles.page,
        { backgroundColor: colors.background, padding: spacing.xl, gap: spacing.sm },
      ]}>
      <ThemedText variant="title" style={styles.centered}>
        The dictionary didn’t open
      </ThemedText>
      <ThemedText color="textMuted" style={styles.centered}>
        {reasonFor(Platform.OS)}
      </ThemedText>
      <Pressable
        accessibilityRole="button"
        onPress={onRetry}
        style={[
          styles.button,
          {
            backgroundColor: colors.primary,
            borderRadius: radius.md,
            paddingHorizontal: spacing.xl,
            marginTop: spacing.lg,
          },
        ]}>
        <ThemedText color="onPrimary" weight="semibold">
          Try again
        </ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  centered: { textAlign: 'center', maxWidth: 360 },
  button: { minHeight: touchTarget, justifyContent: 'center' },
});
