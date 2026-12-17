import { act, fireEvent, screen } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import { renderRouter } from 'expo-router/testing-library';
import { Text } from 'react-native';

import { DailyCard } from '@/components/daily-card';
import { DAILY_WORDS, pickForDay, type DailyPair } from '@/dictionary';
import { changeReminder, reminder } from '@/reminder';
import { PLANNED_DAYS, planReminders } from '@/reminder/plan';

jest.mock('expo-speech', () => ({ speak: jest.fn(), stop: jest.fn() }));
jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 5 },
  SchedulableTriggerInputTypes: { DATE: 'date' },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => null),
  getPermissionsAsync: jest.fn(async () => ({ granted: false })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true })),
  cancelAllScheduledNotificationsAsync: jest.fn(async () => undefined),
  scheduleNotificationAsync: jest.fn(async () => 'id'),
}));

const pair: DailyPair = {
  english: {
    id: 1,
    key: 'bridle|noun',
    word: 'bridle',
    partOfSpeech: 'noun',
    ipa: 'ˈbraɪdəl',
    amharic: 'ልጓም',
    definitions: [{ definition: 'headgear for a horse', example: '' }],
    relations: [],
    translations: [],
    sentences: [],
    nearest: [],
  },
  amharic: {
    id: 1,
    key: 'ልጓም|noun',
    amharic: 'ልጓም',
    transliteration: 'ligwam',
    english: 'bridle',
    partOfSpeech: 'noun',
  },
};

describe('daily card', () => {
  const show = () =>
    renderRouter(
      {
        index: () => (
          <DailyCard pair={pair} language="en" title="Word of the day" isToday width={300} />
        ),
        english: () => <Text>page</Text>,
      },
      { initialUrl: '/' },
    );

  it('shows only the word until it is tapped', async () => {
    jest.useFakeTimers();
    await show();
    expect(screen.getByText('bridle')).toBeTruthy();
    expect(screen.queryByText('ልጓም')).toBeNull();
    expect(screen.queryByText('headgear for a horse')).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: /Tap to see the meaning/ }));
    await act(async () => jest.advanceTimersByTime(1000));
    expect(screen.getByText('ልጓም')).toBeTruthy();
    expect(screen.getByText('headgear for a horse')).toBeTruthy();
    await fireEvent.press(screen.getByRole('link', { name: 'Open bridle' }));
    expect(screen).toHavePathname('/english');
    jest.useRealTimers();
  });
});

describe('daily notification', () => {
  const now = new Date(2026, 11, 16, 12);

  it('plans a month ahead at nine, each day with its own word', () => {
    const planned = planReminders('en', now);
    expect(planned).toHaveLength(PLANNED_DAYS);
    expect(planned[0].date).toEqual(new Date(2026, 11, 17, 9));
    expect(planned[0].key).toBe(pickForDay(DAILY_WORDS, planned[0].date).en);
    expect(new Set(planned.map(({ word }) => word)).size).toBe(PLANNED_DAYS);
    expect(planReminders('am', now)[0].word).toMatch(/^[ሀ-፿ ]+$/);
  });

  it('contains only the word', async () => {
    expect(await changeReminder('en')).toBe(true);
    expect(reminder.get()).toBe('en');
    const requests = jest.mocked(Notifications.scheduleNotificationAsync).mock.calls;
    expect(requests).toHaveLength(PLANNED_DAYS);
    for (const [{ content }] of requests) {
      expect(content.title).toBe('Word of the day');
      expect(DAILY_WORDS.map(({ en }) => en.split('|')[0])).toContain(content.body);
    }
  });

  it('stays off when the phone does not allow it', async () => {
    await changeReminder('off');
    jest.mocked(Notifications.requestPermissionsAsync).mockResolvedValueOnce({
      granted: false,
    } as Notifications.NotificationPermissionsStatus);
    expect(await changeReminder('am')).toBe(false);
    expect(reminder.get()).toBe('off');
  });
});
