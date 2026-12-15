import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { reasonFor, RETRY_DELAYS, RetryBoundary } from '@/components/retry-boundary';

let failures = 0;

function Opens() {
  if (failures > 0) throw new Error('locked');
  return <Text>open</Text>;
}

async function waitForRetries(count: number) {
  for (const delay of RETRY_DELAYS.slice(0, count)) {
    await act(async () => jest.advanceTimersByTime(delay));
  }
}

describe('RetryBoundary', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('recovers by itself when the dictionary opens on a later try', async () => {
    failures = 1;
    await render(
      <RetryBoundary>
        <Opens />
      </RetryBoundary>,
    );
    expect(screen.queryByText('open')).toBeNull();
    failures = 0;
    await waitForRetries(1);
    expect(screen.getByText('open')).toBeTruthy();
  });

  it('offers a button once the automatic tries are used up', async () => {
    failures = 1;
    await render(
      <RetryBoundary>
        <Opens />
      </RetryBoundary>,
    );
    await waitForRetries(RETRY_DELAYS.length);
    expect(screen.getByText('The dictionary didn’t open')).toBeTruthy();
    failures = 0;
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByText('open')).toBeTruthy();
  });
});

describe('reasonFor', () => {
  afterEach(() => {
    delete (globalThis as { isSecureContext?: boolean }).isSecureContext;
  });

  it('names the insecure address instead of blaming another tab', () => {
    (globalThis as { isSecureContext?: boolean }).isSecureContext = false;
    expect(reasonFor('web')).toMatch('https://');
    (globalThis as { isSecureContext?: boolean }).isSecureContext = true;
    expect(reasonFor('web')).toMatch('another tab');
    expect(reasonFor('android')).toMatch('free storage');
  });
});
