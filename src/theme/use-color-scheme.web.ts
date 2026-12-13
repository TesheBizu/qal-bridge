import { useSyncExternalStore } from 'react';
import { Appearance } from 'react-native';

function subscribe(onChange: () => void) {
  const subscription = Appearance.addChangeListener(onChange);
  return () => subscription.remove();
}

/**
 * The static web build is pre-rendered in light mode. Reading the scheme
 * through `useSyncExternalStore` keeps hydration consistent and then
 * switches to the browser's real preference.
 */
export function useColorScheme() {
  return useSyncExternalStore(subscribe, Appearance.getColorScheme, () => 'light' as const);
}
