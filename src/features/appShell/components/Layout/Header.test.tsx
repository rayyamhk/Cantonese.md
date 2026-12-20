import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import userEvent from '@testing-library/user-event';
import { addresses } from '@/lib/addresses';
import { setupFetchMock } from '@/testing/mocks/fetch';
import { createTestIdioms } from '@/testing/mocks/idioms';
import { isInaccessible, render, screen, within } from '@/testing/test-utils';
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

// What is shown on which screen is tested in a browser
describe('Header links', () => {
  const getNames = (items: Iterable<Element>) =>
    Array.from(items, (item) => item.textContent.trim());

  it('should put the menu of 粵拼 after the menu of 粵語文化, on a wide screen', () => {
    render(<Header />);
    const [nav] = screen.getAllByRole('navigation');

    // Leaves out the links of the closed menus, which are hidden
    const items = Array.from(nav!.querySelectorAll('a, button')).filter(
      (item) => !isInaccessible(item),
    );
    expect(getNames(items)).toEqual([
      '首頁',
      '粵語文化',
      '粵拼',
      '關於我哋',
      '點樣貢獻',
    ]);
    expect(within(nav!).queryByRole('link', { name: '粵拼' })).toBeNull();
  });

  it('should open the menu of 粵拼, with 粵拼Ladder, 粵拼Jyutdle, 粵拼練習 and 粵拼轉換器', async () => {
    render(<Header />);
    const [nav] = screen.getAllByRole('navigation');

    await user.click(within(nav!).getByRole('button', { name: '粵拼' }));

    expect(
      await screen.findByRole('link', { name: '粵拼練習' }),
    ).toHaveAttribute('href', addresses.jyutpingPractice.path);
    expect(screen.getByRole('link', { name: '粵拼轉換器' })).toHaveAttribute(
      'href',
      addresses.jyutpingConverter.path,
    );
    expect(screen.getByRole('link', { name: '粵拼Ladder' })).toHaveAttribute(
      'href',
      addresses.jyutpingLadder.path,
    );
    expect(screen.getByRole('link', { name: '粵拼Jyutdle' })).toHaveAttribute(
      'href',
      addresses.jyutdle.path,
    );
  });

  // Search engines don't open the menus
  it('should have the links of the closed menus in the HTML', () => {
    const html = renderToString(
      <QueryClientProvider client={new QueryClient()}>
        <Header />
      </QueryClientProvider>,
    );

    const hrefs = Array.from(
      new DOMParser().parseFromString(html, 'text/html').links,
      (link) => link.getAttribute('href'),
    );
    expect(hrefs).toEqual(
      expect.arrayContaining([
        addresses.idioms.path,
        addresses.jyutpingLadder.path,
        addresses.jyutdle.path,
        addresses.jyutpingPractice.path,
        addresses.jyutpingConverter.path,
      ]),
    );
  });

  it('should put the tools of 粵拼 after 歇後語, in the menu of a phone', async () => {
    render(<Header />);
    await user.click(screen.getByRole('button', { name: '打開選單' }));
    const menu = screen.getByRole('dialog');

    expect(getNames(within(menu).getAllByRole('link'))).toEqual([
      'Cantonese.md',
      '首頁',
      '歇後語',
      '粵拼Ladder',
      '粵拼Jyutdle',
      '粵拼練習',
      '粵拼轉換器',
      '關於我哋',
      '點樣貢獻',
    ]);
    expect(within(menu).getByText('粵拼')).toBeInTheDocument();
    expect(
      within(menu).getByRole('link', { name: '粵拼練習' }),
    ).toHaveAttribute('href', addresses.jyutpingPractice.path);
  });
});
