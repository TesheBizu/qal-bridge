import { addDays, DAILY_WORDS, pickForDay, type Language } from '@/dictionary';

export const REMINDER_HOUR = 9;
/**
 * Every day has its own word, so each day is its own notification. They are
 * planned again whenever the app opens. iOS allows 64 at a time.
 */
export const PLANNED_DAYS = 30;

export type PlannedReminder = { date: Date; word: string; page: '/english' | '/word'; key: string };

/** The coming notifications. Each has only the word: the meaning is in the app. */
export function planReminders(language: Language, now: Date): PlannedReminder[] {
  return Array.from({ length: PLANNED_DAYS + 1 }, (_, ahead) => {
    const day = addDays(now, ahead);
    const key = pickForDay(DAILY_WORDS, day)[language];
    return {
      date: new Date(day.getFullYear(), day.getMonth(), day.getDate(), REMINDER_HOUR),
      word: key.split('|')[0],
      page: language === 'en' ? ('/english' as const) : ('/word' as const),
      key,
    };
  })
    .filter(({ date }) => date > now)
    .slice(0, PLANNED_DAYS);
}
