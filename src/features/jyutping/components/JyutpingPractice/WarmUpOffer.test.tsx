import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import userEvent from '@testing-library/user-event';
import { dataAddresses } from '@/lib/addresses';
import { setupFetchMock } from '@/testing/mocks/fetch';
import { createTestIdiom } from '@/testing/mocks/idioms';
import { render, screen, waitFor } from '@/testing/test-utils';
import { JyutpingPractice } from './JyutpingPractice';
import { storageKeys } from './storageKeys';

// Enough phrases that another round would hardly start with the same one
const summaries = ['一', '二', '三', '四'].map((character) =>
  createTestIdiom(`謎面${character}`, {
    term: `謎面${character}`,
    termJyutping: 'mai4 min6 jat1',
    answer: `謎底${character}`,
    answerJyutping: 'mai4 dai2 jat1',
  }),
);

const getButton = (name: string) => screen.getByRole('button', { name });
const queryDialog = () => screen.queryByRole('dialog');
const getDialog = () => screen.getByRole('dialog', { name: '第一次玩？' });
const getFirstField = () => screen.getAllByRole('textbox')[0];

// Everything behind the dialog is hidden from screen readers
const findRound = () => screen.findByText('第 1/8 題');
const getPhrase = () => screen.getByText(/^謎[面底].$/).textContent;

let user: ReturnType<typeof userEvent.setup>;

beforeEach(() => {
  localStorage.clear();
  user = userEvent.setup();
  setupFetchMock({ scenario: 'success', summaries });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('the offer of a warm-up', () => {
  it('should ask on a first visit, with 先熱身 ready to press', async () => {
    render(<JyutpingPractice />);

    expect(getDialog()).toHaveAccessibleDescription(
      '你講咗咁多年廣東話，識唔識拼？學校冇教，唔係你問題。 先熱下身：10 個香港姓氏，由淺入深，每題學一樣嘢。',
    );
    await waitFor(() => expect(getButton('先熱身')).toHaveFocus());
  });

  it('should start a warm-up with 先熱身, in its field', async () => {
    render(<JyutpingPractice />);
    await findRound();

    await user.click(getButton('先熱身'));

    expect(screen.getByText('第 1/10 題')).toBeInTheDocument();
    await waitFor(() => expect(queryDialog()).not.toBeInTheDocument());
    expect(getButton('熱身')).toHaveAttribute('aria-pressed', 'true');
    expect(getFirstField()).toHaveFocus();
  });

  it.each([
    { name: '直接開始', close: () => user.click(getButton('直接開始')) },
    { name: 'Escape', close: () => user.keyboard('{Escape}') },
    { name: 'Close', close: () => user.click(getButton('Close')) },
    {
      name: 'a press outside',
      close: () =>
        user.click(document.querySelector('[data-slot=dialog-overlay]')!),
    },
  ])(
    'should keep the round under way with $name, in its first field',
    async ({ close }) => {
      render(<JyutpingPractice />);
      await findRound();
      const phrase = getPhrase();

      await close();

      await waitFor(() => expect(queryDialog()).not.toBeInTheDocument());
      expect(getButton('全部題目')).toHaveAttribute('aria-pressed', 'true');
      expect(getPhrase()).toBe(phrase);
      expect(getFirstField()).toHaveFocus();
    },
  );

  it('should put the focus in the first field once the phrases load', async () => {
    let load = () => {};
    const loaded = new Promise<void>((resolve) => (load = resolve));
    const { fetch } = globalThis;
    vi.stubGlobal('fetch', async (...request: Parameters<typeof fetch>) => {
      if (String(request[0]) === dataAddresses.idiomSummaries) {
        await loaded;
      }
      return fetch(...request);
    });
    render(<JyutpingPractice />);

    await user.click(getButton('直接開始'));
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    load();

    await findRound();
    expect(getFirstField()).toHaveFocus();
  });

  it.each(['先熱身', '直接開始'])(
    'should ask only once, whatever the answer: %s',
    async (name) => {
      const { unmount } = render(<JyutpingPractice />);
      await user.click(getButton(name));
      unmount();

      render(<JyutpingPractice />);
      await findRound();

      expect(queryDialog()).not.toBeInTheDocument();
    },
  );

  it.each([
    { name: 'a best score', key: storageKeys.bestScore, value: '3' },
    {
      name: 'a mistake',
      key: storageKeys.mistakes,
      value: '{"謎面一 mai4 min6 jat1":0}',
    },
  ])('should not ask a reader with $name', async ({ key, value }) => {
    localStorage.setItem(key, value);
    render(<JyutpingPractice />);
    await findRound();

    expect(queryDialog()).not.toBeInTheDocument();
    // The focus is theirs, as on every visit
    expect(document.body).toHaveFocus();
  });

  it('should not ask where storage is blocked', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('Blocked');
    });
    render(<JyutpingPractice />);
    await findRound();

    expect(queryDialog()).not.toBeInTheDocument();
  });

  it('should still close where storage is full', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Full');
    });
    render(<JyutpingPractice />);

    await user.click(getButton('先熱身'));

    await waitFor(() => expect(queryDialog()).not.toBeInTheDocument());
    expect(screen.getByText('第 1/10 題')).toBeInTheDocument();
  });

  // Or it would flash for a reader who has been before
  it('should not be in the HTML of the page', () => {
    const html = renderToString(
      <QueryClientProvider client={new QueryClient()}>
        <JyutpingPractice />
      </QueryClientProvider>,
    );

    expect(html).not.toContain('第一次玩');
  });
});
