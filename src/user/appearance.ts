import { createStore } from './store';

/** "system" follows the phone's own light or dark setting. */
export type Appearance = 'system' | 'light' | 'dark';

export const appearance = createStore<Appearance>('appearance', 'system', (saved) =>
  saved === 'light' || saved === 'dark' ? saved : 'system',
);
