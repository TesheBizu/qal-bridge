import type { Language } from '@/dictionary';
import { createStore } from '@/user/store';

/** Which language the daily notification uses, or "off". */
export type Reminder = 'off' | Language;

export const reminder = createStore<Reminder>('reminder', 'off', (saved) =>
  saved === 'en' || saved === 'am' ? saved : 'off',
);
