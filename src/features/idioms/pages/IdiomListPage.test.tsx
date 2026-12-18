import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { onlineManager } from '@tanstack/react-query';
import userEvent from '@testing-library/user-event';
import { toIdiomIndex } from '@/features/idioms/lib/idiomIndex';
import { setupFetchMock } from '@/testing/mocks/fetch';
import { createTestIdiom } from '@/testing/mocks/idioms';
import { render, screen, waitFor, within } from '@/testing/test-utils';
import { IdiomListPage as ListPage } from './IdiomListPage';

const router = vi.hoisted(() => ({
  isReady: true,
  pathname: '/idioms',
  query: {} as Record<string, string>,
  replace: vi.fn(),
  push: vi.fn(),
}));

vi.mock('next/router', () => ({ useRouter: () => router }));

// The game has a placeholder and a failure message of its own, and its own tests
vi.mock(import('@/features/idioms/components/GuessingGame'), () => ({
  GuessingGame: () => <section id="guess" />,
}));

// 20 entries, newest first, whose Jyutping order is the reverse
const summaries = Array.from({ length: 20 }, (_, index) =>
  createTestIdiom(String(index + 1).padStart(3, '0'), {
    createdAt: new Date(Date.UTC(2026, 0, 20 - index)).toISOString(),
    termJyutping: `zi${String.fromCharCode(122 - index)}1`,
  }),
);

const getCardNames = () =>
  screen
    .getAllByRole('button', { name: /^歇後語咭片/ })
    .map((card) => card.getAttribute('aria-label')?.split(': ')[1]);

const waitForCards = () =>
  screen.findAllByRole('button', { name: /^歇後語咭片/ });

const firstPage = summaries.slice(0, 8);

const renderListPage = (
  query: Record<string, string> = {},
  entryCount = summaries.length,
) => {
  router.query = query;
  render(
    <ListPage
      firstPage={firstPage}
      entryCount={entryCount}
      idiomIndex={toIdiomIndex(summaries)}
    />,
  );
};

// Strict, because an undefined value would end up in the address as `page=`
const expectAddress = (query: Record<string, unknown>) =>
  expect(router.replace.mock.calls).toStrictEqual([
    [{ pathname: '/idioms', query }, undefined, { shallow: true }],
  ]);

const getSkeletons = () => document.querySelectorAll('[data-slot=skeleton]');

beforeEach(() => {
  router.replace.mockReset();
  router.isReady = true;
  setupFetchMock({ scenario: 'success', summaries });
});

describe('Address', () => {
  // How each address reads is tested in listAddress.test.ts
  it.each([
    ['newest first by default', {}, '001'],
    ['the oldest first', { sort: 'oldest' }, '020'],
    ['Jyutping from A to Z', { sort: 'jyutping-asc' }, '020'],
    ['Jyutping from Z to A', { sort: 'jyutping-desc' }, '001'],
    ['a page', { page: '2' }, '009'],
    ['the last page', { page: '3' }, '017'],
    ['a page of an order', { sort: 'jyutping-asc', page: '2' }, '012'],
    // Too high for the number of pages, which the page works out from the entries
    ['page 1 for a page that is too high', { page: '4' }, '001'],
  ])('should show %s', async (_, query, firstCard) => {
    renderListPage(query);
    await waitForCards();
    expect(getCardNames()[0]).toBe(firstCard);
  });

  it('should record the order and go back to page 1', async () => {
    const user = userEvent.setup();
    renderListPage({ page: '2' });
    await waitForCards();

    await user.click(screen.getByRole('combobox', { name: '排序' }));
    await user.click(await screen.findByRole('option', { name: '粵拼 (A-Z)' }));

    expectAddress({ sort: 'jyutping-asc' });
  });

  it('should leave out the default order', async () => {
    const user = userEvent.setup();
    renderListPage({ sort: 'oldest', page: '2' });
    await waitForCards();

    await user.click(screen.getByRole('combobox', { name: '排序' }));
    await user.click(await screen.findByRole('option', { name: '由新到舊' }));

    expectAddress({});
  });

  it('should record the page and keep the order', async () => {
    const user = userEvent.setup();
    renderListPage({ sort: 'oldest' });
    await waitForCards();

    const [pagination] = screen.getAllByRole('navigation', {
      name: 'pagination',
    });
    await user.click(within(pagination!).getByRole('button', { name: '3' }));

    expectAddress({ sort: 'oldest', page: 3 });
  });
});

// Both are always there, and the screen decides which one shows
describe.each([
  ['on a wide screen', 0],
  ['on a phone', 1],
])('Pagination %s', (_, index) => {
  const renderPagination = async (page: string) => {
    renderListPage({ page });
    await waitForCards();
    const name = { name: 'pagination' };
    return within(screen.getAllByRole('navigation', name)[index]!);
  };

  it.each([
    ['去上一頁', '2', {}],
    ['去上一頁', '3', { page: 2 }],
    ['去下一頁', '1', { page: 2 }],
    ['去下一頁', '2', { page: 3 }],
  ])('should follow "%s" from page %s', async (name, page, query) => {
    const user = userEvent.setup();
    const pagination = await renderPagination(page);
    await user.click(pagination.getByRole('button', { name }));

    expectAddress(query);
  });

  it.each([
    ['1', { previous: true, next: false }],
    ['2', { previous: false, next: false }],
    ['3', { previous: false, next: true }],
  ])(
    'should only disable what page %s does not have',
    async (page, expected) => {
      const pagination = await renderPagination(page);
      const isDisabled = (name: string) =>
        pagination
          .getByRole('button', { name })
          .getAttribute('aria-disabled') === 'true';

      expect({
        previous: isDisabled('去上一頁'),
        next: isDisabled('去下一頁'),
      }).toEqual(expected);
    },
  );
});

describe('Page numbers', () => {
  // Enough pages for some of them to be left out
  const renderPageNumbers = (page: string) => {
    setupFetchMock({ scenario: 'loading' });
    renderListPage({ page }, 80);
    return screen.getAllByRole('button', { name: /^\d+$/ });
  };

  it('should leave out page 1', async () => {
    const user = userEvent.setup();
    const [first] = renderPageNumbers('5');
    await user.click(first!);

    expectAddress({});
  });

  it.each([
    ['1', ['1', '2', '10']],
    ['5', ['1', '4', '5', '6', '10']],
    ['10', ['1', '9', '10']],
  ])('should show the pages around page %s and mark it', (page, pages) => {
    const buttons = renderPageNumbers(page);
    const current = buttons.filter(
      (button) => button.getAttribute('aria-current') === 'page',
    );

    expect(buttons.map(({ textContent }) => textContent)).toEqual(pages);
    expect(current.map(({ textContent }) => textContent)).toEqual([page]);
  });
});

describe('Page menu', () => {
  it('should show the current page and go to another one', async () => {
    const user = userEvent.setup();
    renderListPage({ page: '2' });
    await waitForCards();

    const menu = screen.getByRole('combobox', { name: '揀第幾頁' });
    expect(menu).toHaveTextContent('第 2 頁');

    await user.click(menu);
    const option = await screen.findByRole('option', { selected: true });
    expect(option).toHaveTextContent('第 2 頁');
    await user.click(screen.getByRole('option', { name: '第 3 頁' }));

    expectAddress({ page: 3 });
  });
});

describe('First page, newest first', () => {
  it.each(['loading', 'error', 'network-error'] as const)(
    'should show its cards whatever happens to the request (%s)',
    async (scenario) => {
      setupFetchMock({ scenario });
      renderListPage();
      await waitFor(() => expect(fetch).toHaveBeenCalled());
      await new Promise((resolve) => setTimeout(resolve, 20));

      expect(getCardNames()).toEqual(firstPage.map(({ term }) => term));
      expect(getSkeletons()).toHaveLength(0);
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    },
  );

  it('should show the pagination before the request finishes', () => {
    setupFetchMock({ scenario: 'loading' });
    renderListPage();
    expect(screen.getByRole('button', { name: '3' })).toBeInTheDocument();
  });

  it('should show before the address is known', () => {
    router.isReady = false;
    renderListPage({ page: '2' });
    expect(getCardNames()[0]).toBe('001');
  });
});

describe.each([
  ['another page', { page: '2' }],
  ['another order', { sort: 'jyutping-asc' }],
])('%s', (_, query) => {
  it('should show 8 skeletons while loading', () => {
    setupFetchMock({ scenario: 'loading' });
    renderListPage(query);

    expect(getSkeletons()).toHaveLength(8);
    expect(document.querySelector('[aria-busy=true]')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('should report a failure and try again', async () => {
    const user = userEvent.setup();
    setupFetchMock({ scenario: 'error' });
    renderListPage(query);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      '載入失敗，遲啲再試下。',
    );
    expect(getSkeletons()).toHaveLength(0);

    setupFetchMock({ scenario: 'success', summaries });
    await user.click(screen.getByRole('button', { name: '再試' }));

    expect(await waitForCards()).toHaveLength(8);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it.each([404, 500])(
    'should not take the body of a failed response for entries (%i)',
    async (status) => {
      const message = JSON.stringify(summaries);
      setupFetchMock({ scenario: 'error', status, message });
      renderListPage(query);

      expect(await screen.findByRole('alert')).toBeInTheDocument();
    },
  );

  it('should keep the message and the focus while trying again', async () => {
    const user = userEvent.setup();
    setupFetchMock({ scenario: 'error' });
    renderListPage(query);
    const button = await screen.findByRole('button', { name: '再試' });

    setupFetchMock({ scenario: 'loading' });
    await user.click(button);

    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toHaveFocus();
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('should fail instead of waiting when offline', async () => {
    setupFetchMock({ scenario: 'network-error' });
    onlineManager.setOnline(false);
    onTestFinished(() => onlineManager.setOnline(true));
    renderListPage(query);

    expect(await screen.findByRole('alert')).toBeInTheDocument();
  });
});

describe('Index', () => {
  // The cards wait for the JSON; the index is in the HTML of the page
  it('should link to every idiom before the request finishes', () => {
    setupFetchMock({ scenario: 'loading' });
    renderListPage();
    const index = document.getElementById('index')!;

    expect(
      within(index)
        .getAllByRole('link', { name: /──/ })
        .map((link) => link.getAttribute('href')),
    ).toEqual(
      summaries.toReversed().map(({ fileName }) => `/idioms/${fileName}`),
    );
  });

  it('should lead from each letter to its idioms', () => {
    renderListPage();
    const letter = screen.getByRole('link', { name: 'Z' });

    expect(letter).toHaveAttribute('href', '#index-z');
    expect(
      within(document.getElementById('index-z')!).getByRole('heading', {
        name: 'Z',
      }),
    ).toBeInTheDocument();
  });
});
