import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { planReminders } from './plan';
import { reminder, type Reminder } from './store';

export * from './store';

export const REMINDER_SUPPORTED = true;

const CHANNEL = 'daily-word';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

/** Replaces the planned notifications with fresh ones. */
async function planAgain(choice: Reminder): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (choice === 'off') return;
  for (const { date, word, page, key } of planReminders(choice, new Date())) {
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Word of the day', body: word, data: { page, key } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL },
    });
  }
}

async function isAllowed(): Promise<boolean> {
  if (Platform.OS === 'android') {
    // Android 13 and later only ask for permission once a channel exists.
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Word of the day',
      // eslint-disable-next-line import/namespace -- the plugin cannot read this compiled enum
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  return current.granted || (await Notifications.requestPermissionsAsync()).granted;
}

/** Turns the daily notification on or off. False when the device does not allow it. */
export async function changeReminder(choice: Reminder): Promise<boolean> {
  try {
    if (choice !== 'off' && !(await isAllowed())) return false;
    await planAgain(choice);
    reminder.set(choice);
    return true;
  } catch {
    return false;
  }
}

function openWordOf(response: Notifications.NotificationResponse | null) {
  const { page, key } = response?.notification.request.content.data ?? {};
  if ((page !== '/english' && page !== '/word') || typeof key !== 'string') return;
  Notifications.clearLastNotificationResponse();
  router.push({ pathname: page, params: { key } });
}

/** Keeps the coming days planned, and opens the word when its notification is tapped. */
export function useReminder(): void {
  useEffect(() => {
    if (reminder.get() !== 'off') planAgain(reminder.get()).catch(() => undefined);
    openWordOf(Notifications.getLastNotificationResponse());
    const subscription = Notifications.addNotificationResponseReceivedListener(openWordOf);
    return () => subscription.remove();
  }, []);
}
