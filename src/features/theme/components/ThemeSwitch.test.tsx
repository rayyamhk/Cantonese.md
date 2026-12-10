import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import userEvent from '@testing-library/user-event';
import type { ThemeChoice } from '@/features/theme/lib/theme';
import { render, screen, waitFor } from '@/testing/test-utils';
import { ThemeSwitch } from './ThemeSwitch';

let user: ReturnType<typeof userEvent.setup>;

// What the switch asks for, which theme.ts carries out
const chosen: ThemeChoice[] = [];
const noteChoice = (event: Event) => {
  chosen.push((event as CustomEvent<ThemeChoice>).detail);
};

const getSwitch = () => screen.getByRole('combobox', { name: '切換顏色模式' });

beforeEach(() => {
  user = userEvent.setup();
  addEventListener('themechoose', noteChoice);
});

afterEach(() => {
  delete document.documentElement.dataset['theme'];
  removeEventListener('themechoose', noteChoice);
  chosen.length = 0;
});

// How the page looks once chosen is tested in a browser
describe('ThemeSwitch by keyboard', () => {
  it('should open on the current choice, and choose another', async () => {
    render(<ThemeSwitch />);
    getSwitch().focus();

    await user.keyboard('{Enter}');
    // Base UI moves the focus a moment after it opens
    await waitFor(() =>
      expect(screen.getByRole('option', { name: '系統' })).toHaveFocus(),
    );

    await user.keyboard('{ArrowUp}{Enter}');
    expect(chosen).toEqual(['dark']);
    expect(getSwitch()).toHaveFocus();
  });

  it('should open on the reader’s own choice', async () => {
    // As theme.ts marks it
    document.documentElement.dataset['theme'] = 'light';
    render(<ThemeSwitch />);
    getSwitch().focus();

    await user.keyboard('{Enter}');
    // Base UI moves the focus a moment after it opens
    await waitFor(() =>
      expect(screen.getByRole('option', { name: '淺色' })).toHaveFocus(),
    );
  });
});
