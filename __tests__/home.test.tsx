import { render, screen } from '@testing-library/react-native';

import Home from '@/app/index';

describe('Home', () => {
  it('shows the app name', async () => {
    await render(<Home />);
    expect(screen.getByText('Qal Bridge')).toBeTruthy();
  });
});
