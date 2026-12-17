import type { Reminder } from './store';

export * from './store';

/** Browsers cannot show a notification later without a server. */
export const REMINDER_SUPPORTED = false;

export async function changeReminder(_choice: Reminder): Promise<boolean> {
  return false;
}

export function useReminder(): void {}
