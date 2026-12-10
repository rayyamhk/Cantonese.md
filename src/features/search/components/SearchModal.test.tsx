import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import userEvent from '@testing-library/user-event';
import { setupFetchMock } from '@/testing/mocks/fetch';
import { createTestIdiom, createTestIdioms } from '@/testing/mocks/idioms';
import { act, render, screen, waitFor } from '@/testing/test-utils';
import { SearchModal } from './SearchModal';

const mockPush = vi.fn();

vi.mock('next/router', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

// 'mou5' and '冇' each match the last two
const summaries = [
  createTestIdiom('啞仔食黃蓮', {
    termJyutping: 'aa2 zai2 sik6 wong4 lin4',
    answer: '有苦自己知',
    answerJyutping: 'jau5 fu2 zi6 gei2 zi1',
  }),
  createTestIdiom('阿茂整餅', {
    termJyutping: 'aa3 mau6 zing2 beng2',
    answer: '冇嗰樣整嗰樣',
    answerJyutping: 'mou5 go2 joeng6 zing2 go2 joeng6',
  }),
  createTestIdiom('賣魚佬沖涼', {
    termJyutping: 'maai6 jyu4 lou2 cung1 loeng4',
    answer: '冇聲氣',
    answerJyutping: 'mou5 seng1 hei3',
  }),
];

const renderSearchModal = (open = true) => {
  const onOpenChange = vi.fn();
  render(<SearchModal open={open} onOpenChange={onOpenChange} />);
};

describe('SearchModal', () => {
  let user: ReturnType<typeof userEvent.setup>;

  beforeEach(() => {
    mockPush.mockReset();
    setupFetchMock({ scenario: 'success', summaries });
    user = userEvent.setup();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Component States', () => {
    it('shows initial prompt when query is empty', async () => {
      renderSearchModal();

      expect(screen.getByText('輸入文字或者粵拼開始搜尋')).toBeInTheDocument();
    });

    it('shows loading state while fetch is pending', async () => {
      setupFetchMock({ scenario: 'loading' });
      renderSearchModal();

      await user.type(
        screen.getByPlaceholderText('搜尋文字或粵拼...'),
        'testing',
      );

      expect(screen.getByText('搜尋中...')).toBeInTheDocument();
    });

    it('shows error state when fetch fails', async () => {
      setupFetchMock({ scenario: 'network-error' });
      renderSearchModal();

      await user.type(
        screen.getByPlaceholderText('搜尋文字或粵拼...'),
        'testing',
      );

      expect(screen.getByText('搜尋失敗，遲啲再試下。')).toBeInTheDocument();
    });

    it('shows no results state when query matches nothing', async () => {
      setupFetchMock({ scenario: 'empty' });
      renderSearchModal();

      await user.type(
        screen.getByPlaceholderText('搜尋文字或粵拼...'),
        'testing',
      );

      expect(screen.getByText('揾唔到任何嘢')).toBeInTheDocument();
    });
  });

  describe('One state', () => {
    const getStatus = () => screen.getByRole('status').textContent;

    // Types like a browser does, without waiting for React to finish its work
    const typeWithoutWaiting = (value: string) => {
      const input = screen.getByPlaceholderText('搜尋文字或粵拼...');
      const prototype = HTMLInputElement.prototype;
      const { set } = Object.getOwnPropertyDescriptor(prototype, 'value')!;
      set!.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    };

    it('never shows anything else between the prompt and the results', async () => {
      renderSearchModal();
      const input = screen.getByPlaceholderText('搜尋文字或粵拼...');
      await user.type(input, 'mou5');
      await screen.findAllByRole('option');
      await user.clear(input);

      const states: (string | null)[] = [];
      const observer = new MutationObserver(() => states.push(getStatus()));
      observer.observe(screen.getByRole('dialog'), {
        childList: true,
        characterData: true,
        subtree: true,
      });

      vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', false);
      typeWithoutWaiting('冇');
      await screen.findAllByRole('option');
      vi.unstubAllGlobals();
      observer.disconnect();

      expect(states.length).toBeGreaterThan(0);
      expect(new Set(states)).toEqual(new Set(['揾到 2 個結果']));
    });

    it('does not show a heading when nothing was found', async () => {
      renderSearchModal();
      await user.type(
        screen.getByPlaceholderText('搜尋文字或粵拼...'),
        'testing',
      );

      expect(await screen.findByText('揾唔到任何嘢')).toBeInTheDocument();
      expect(screen.queryByText(/搜尋結果/)).not.toBeInTheDocument();
    });

    it('starts over when it is opened again', async () => {
      const onOpenChange = vi.fn();
      const { rerender } = render(
        <SearchModal open onOpenChange={onOpenChange} />,
      );
      await user.type(
        screen.getByPlaceholderText('搜尋文字或粵拼...'),
        'mou5{Escape}',
      );
      rerender(<SearchModal open={false} onOpenChange={onOpenChange} />);
      rerender(<SearchModal open onOpenChange={onOpenChange} />);

      expect(
        await screen.findByPlaceholderText('搜尋文字或粵拼...'),
      ).toHaveValue('');
    });

    it('selects one result at a time, even when they look the same', async () => {
      setupFetchMock({
        scenario: 'success',
        summaries: createTestIdioms(2).map((summary) => ({
          ...summary,
          term: '水',
        })),
      });
      renderSearchModal();
      await user.type(screen.getByPlaceholderText('搜尋文字或粵拼...'), '水');
      await screen.findAllByRole('option');

      expect(screen.getAllByRole('option', { selected: true })).toHaveLength(1);
    });

    it.each(['，', '　', '──'])(
      'shows the initial prompt for "%s"',
      async (text) => {
        renderSearchModal();
        await user.type(screen.getByPlaceholderText('搜尋文字或粵拼...'), text);
        expect(getStatus()).toBe('輸入文字或者粵拼開始搜尋');
      },
    );

    it('shows the initial prompt after the query is cleared', async () => {
      renderSearchModal();
      const input = screen.getByPlaceholderText('搜尋文字或粵拼...');
      await user.type(input, 'mou5');
      await screen.findAllByRole('option');
      await user.clear(input);

      expect(getStatus()).toBe('輸入文字或者粵拼開始搜尋');
      expect(screen.queryByRole('option')).not.toBeInTheDocument();
    });
  });

  describe('Retry', () => {
    const failThenSearch = async () => {
      setupFetchMock({ scenario: 'error' });
      renderSearchModal();
      await user.type(screen.getByPlaceholderText('搜尋文字或粵拼...'), 'mou5');
      return screen.findByRole('button', { name: '再試' });
    };

    it.each(['{Enter}', ' '])('tries again with "%s"', async (key) => {
      const button = await failThenSearch();
      setupFetchMock({ scenario: 'success', summaries });
      act(() => button.focus());
      await user.keyboard(key);

      expect(await screen.findAllByRole('option')).toHaveLength(2);
      expect(button).not.toBeInTheDocument();
      expect(screen.getByPlaceholderText('搜尋文字或粵拼...')).toHaveFocus();
    });

    it('keeps the message and the focus while trying again', async () => {
      const button = await failThenSearch();
      setupFetchMock({ scenario: 'loading' });
      await user.click(button);

      expect(button).toHaveAttribute('aria-disabled', 'true');
      expect(button).toHaveFocus();
      expect(screen.getByText('搜尋失敗，遲啲再試下。')).toBeInTheDocument();
    });

    it('can fail again', async () => {
      const button = await failThenSearch();
      await user.click(button);

      await waitFor(() =>
        expect(button).not.toHaveAttribute('aria-disabled', 'true'),
      );
      expect(screen.getByText('搜尋失敗，遲啲再試下。')).toBeInTheDocument();
      expect(button).toHaveFocus();
    });

    it('closes the modal with Escape', async () => {
      const onOpenChange = vi.fn();
      setupFetchMock({ scenario: 'error' });
      render(<SearchModal open onOpenChange={onOpenChange} />);
      await user.type(screen.getByPlaceholderText('搜尋文字或粵拼...'), 'mou5');
      const button = await screen.findByRole('button', { name: '再試' });
      act(() => button.focus());
      await user.keyboard('{Escape}');

      expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    it('is not offered in any other state', async () => {
      renderSearchModal();
      const input = screen.getByPlaceholderText('搜尋文字或粵拼...');
      expect(screen.queryByText('再試')).not.toBeInTheDocument();
      await user.type(input, 'mou5');
      await screen.findAllByRole('option');
      expect(screen.queryByText('再試')).not.toBeInTheDocument();
    });
  });

  describe('Announcements', () => {
    const announce = async (
      config: Parameters<typeof setupFetchMock>[0],
      query = '水',
    ) => {
      setupFetchMock(config);
      renderSearchModal();
      await user.type(screen.getByPlaceholderText('搜尋文字或粵拼...'), query);
      return screen.getByRole('status');
    };

    const createWater = (count: number) =>
      createTestIdioms(count).map((summary) => ({
        ...summary,
        term: `水${summary.fileName}`,
      }));

    it.each([
      [2, '揾到 2 個結果'],
      [50, '揾到 50 個結果'],
      [51, '揾到 51 個結果，顯示首 50 個'],
    ])('tells the number of %i results', async (count, text) => {
      const status = await announce({
        scenario: 'success',
        summaries: createWater(count),
      });
      expect(status).toHaveTextContent(new RegExp(`^${text}$`));
    });

    it('tells that nothing was found', async () => {
      const status = await announce({ scenario: 'empty' });
      expect(status).toHaveTextContent('揾唔到任何嘢');
    });

    it('tells that it is loading', async () => {
      const status = await announce({ scenario: 'loading' });
      expect(status).toHaveTextContent('搜尋中...');
    });

    it('tells each failure and each retry', async () => {
      const status = await announce({ scenario: 'error' });
      const failure = await screen.findByText('搜尋失敗，遲啲再試下。');
      expect(status).toContainElement(failure);
      expect(failure).not.toHaveAttribute('aria-hidden');

      setupFetchMock({ scenario: 'loading' });
      await user.click(screen.getByRole('button', { name: '再試' }));

      expect(status).toContainElement(screen.getByText('搜尋中...'));
      expect(screen.getByText('搜尋失敗，遲啲再試下。')).toHaveAttribute(
        'aria-hidden',
        'true',
      );
      expect(failure).not.toBeInTheDocument();
    });

    it('uses an element that is there from the start', () => {
      renderSearchModal();
      expect(screen.getByRole('status')).toBeInTheDocument();
    });
  });

  describe('Results', () => {
    // Which entries match is tested in useSearch/entrySearch.test.ts
    it('lists the entries that match the query, and no others', async () => {
      renderSearchModal();

      await user.type(screen.getByPlaceholderText('搜尋文字或粵拼...'), 'mou5');

      expect(await screen.findAllByRole('option')).toHaveLength(2);
      expect(screen.getByRole('option', { name: /阿茂整餅/ })).toBeVisible();
      expect(screen.getByRole('option', { name: /賣魚佬沖涼/ })).toBeVisible();
    });
  });

  describe('Number of results', () => {
    const searchFor = async (count: number) => {
      setupFetchMock({
        scenario: 'success',
        summaries: createTestIdioms(count).map((summary) => ({
          ...summary,
          term: `水${summary.fileName}`,
        })),
      });
      renderSearchModal();
      await user.type(screen.getByPlaceholderText('搜尋文字或粵拼...'), '水');
    };

    it.each([1, 50])('shows all of %i results and their number', async (n) => {
      await searchFor(n);

      expect(screen.getAllByRole('option')).toHaveLength(n);
      expect(screen.getByText(`搜尋結果（${n}）`)).toBeInTheDocument();
    });

    it('shows the first 50 of more results', async () => {
      await searchFor(51);

      const options = screen.getAllByRole('option');
      expect(options).toHaveLength(50);
      expect(options[0]).toHaveTextContent('水001');
      expect(options[49]).toHaveTextContent('水050');
      expect(
        screen.getByText('搜尋結果（51，顯示首 50 個）'),
      ).toBeInTheDocument();
    });
  });

  describe('Keyboard', () => {
    const getSelected = () =>
      screen
        .getAllByRole('option')
        .findIndex((option) => option.getAttribute('data-selected') === 'true');

    it('moves through the results from the search box and opens one', async () => {
      renderSearchModal();
      await user.type(screen.getByPlaceholderText('搜尋文字或粵拼...'), 'mou5');
      await screen.findAllByRole('option');
      expect(getSelected()).toBe(0);

      await user.keyboard('{ArrowDown}');
      expect(getSelected()).toBe(1);

      await user.keyboard('{Enter}');
      expect(mockPush).toHaveBeenCalledOnce();
    });
  });

  describe('Navigation', () => {
    it('opens the entry of the result that is chosen', async () => {
      renderSearchModal();

      await user.type(
        screen.getByPlaceholderText('搜尋文字或粵拼...'),
        '啞仔食黃蓮',
      );
      await user.click(screen.getByRole('option', { name: /啞仔食黃蓮/ }));

      expect(mockPush).toHaveBeenCalledWith(
        `/idioms/${encodeURIComponent('啞仔食黃蓮')}`,
      );
    });
  });

  describe('Accessibility', () => {
    it('focuses the search input on open', () => {
      renderSearchModal();

      expect(screen.getByPlaceholderText('搜尋文字或粵拼...')).toHaveFocus();
    });

    it('marks the result list as aria-busy while loading', async () => {
      setupFetchMock({ scenario: 'loading' });
      renderSearchModal();

      await user.type(
        screen.getByPlaceholderText('搜尋文字或粵拼...'),
        'testing',
      );

      expect(screen.getByRole('listbox')).toHaveAttribute('aria-busy', 'true');
    });
  });
});
