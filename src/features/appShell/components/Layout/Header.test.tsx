import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { setupFetchMock } from '@/testing/mocks/fetch';
import { createTestIdioms } from '@/testing/mocks/idioms';
import { render, screen } from '@/testing/test-utils';
import { Header } from './Header';

vi.mock('next/router', () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

let user: ReturnType<typeof userEvent.setup>;

const querySearchBox = () =>
  screen.queryByRole('combobox', { name: '搜尋 Cantonese.md' });

beforeEach(() => {
  setupFetchMock({ scenario: 'success', summaries: createTestIdioms(3) });
  user = userEvent.setup();
});

afterEach(() => {
  vi.restoreAllMocks();
});

// Finding and opening an entry is tested in a browser
describe('Header search shortcut', () => {
  // Windows and Linux have Control, and a Mac has Meta
  it.each(['{Control>}k{/Control}', '{Meta>}K{/Meta}'])(
    'should open the search with %s, ready to type',
    async (shortcut) => {
      render(<Header />);
      expect(querySearchBox()).not.toBeInTheDocument();

      await user.keyboard(shortcut);

      expect(querySearchBox()).toHaveFocus();
    },
  );

  // These belong to the browser or to other shortcuts
  it.each([
    'k',
    '{Control>}{Shift>}k{/Shift}{/Control}',
    '{Control>}{Alt>}k{/Alt}{/Control}',
  ])('should not open the search with %s', async (keys) => {
    render(<Header />);

    await user.keyboard(keys);

    expect(querySearchBox()).not.toBeInTheDocument();
  });
});
