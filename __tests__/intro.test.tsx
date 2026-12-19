import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

import { Intro } from '@/components/intro';

jest.useFakeTimers();

const show = (onDone: () => void) =>
  renderRouter({ index: () => <Intro onDone={onDone} /> }, { initialUrl: '/' });

describe('intro', () => {
  it('shows the logo and what Qal Bridge is, without a button or a description', async () => {
    await show(jest.fn());
    expect(screen.getByRole('header', { name: 'Qal Bridge' })).toBeTruthy();
    expect(screen.getByText('እያንዳንዱ ቃል ድልድይ ነው።')).toBeTruthy();
    expect(screen.getByText('Works without internet')).toBeTruthy();
    expect(screen.queryByText('Start exploring')).toBeNull();
    expect(screen.queryByText(/in your pocket/)).toBeNull();
  });

  it('enters the app by itself', async () => {
    const done = jest.fn();
    await show(done);
    await act(async () => jest.advanceTimersByTime(2000));
    expect(done).not.toHaveBeenCalled();
    await act(async () => jest.advanceTimersByTime(3000));
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('can be skipped with a tap, and leaves only once', async () => {
    const done = jest.fn();
    await show(done);
    await fireEvent.press(screen.getByRole('button', { name: 'Skip the intro' }));
    await act(async () => jest.advanceTimersByTime(10000));
    expect(done).toHaveBeenCalledTimes(1);
  });
});
