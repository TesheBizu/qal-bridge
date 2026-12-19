import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

import { Intro } from '@/components/intro';
import { intro } from '@/user';

describe('intro', () => {
  it('shows the logo, what Qal Bridge is, and a way in', async () => {
    const done = jest.fn();
    await renderRouter({ index: () => <Intro onDone={done} /> }, { initialUrl: '/' });
    expect(screen.getByRole('header', { name: 'Qal Bridge' })).toBeTruthy();
    expect(screen.getByText('እያንዳንዱ ቃል ድልድይ ነው።')).toBeTruthy();
    expect(screen.getByText('Works without internet')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Start exploring' }));
    await waitFor(() => expect(done).toHaveBeenCalledTimes(1));
  });

  it('is shown once, until asked for again', () => {
    expect(intro.get()).toBe('new');
    intro.set('seen');
    expect(localStorage.getItem('intro')).toBe('"seen"');
    intro.set('new');
    expect(intro.get()).toBe('new');
  });
});
