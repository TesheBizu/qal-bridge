import { router } from 'expo-router';
import { Keyboard } from 'react-native';

// Query parameters, so one static web page serves every word.

/** Opens the page of an Amharic entry. */
export function openWord(key: string) {
  Keyboard.dismiss();
  router.push({ pathname: '/word', params: { key } });
}

/** Opens the page of an English word. */
export function openEnglishWord(key: string) {
  Keyboard.dismiss();
  router.push({ pathname: '/english', params: { key } });
}
