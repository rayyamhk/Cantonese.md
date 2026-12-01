import { onlineManager } from '@tanstack/react-query';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import ListPage from '@/pages/[contentType]';
import { setupFetchMock } from '../mocks/fetch';
import { createSummary } from '../mocks/summaries';
import { render, screen, waitFor, within } from '../components/test-utils';

const router = vi.hoisted(() => ({
  isReady: true,
  pathname: '/[contentType]',
  query: {} as Record<string, string>,
  replace: vi.fn(),
  push: vi.fn(),
}));

vi.mock('next/router', () => ({ useRouter: () => router }));

// 20 entries, newest first, whose Jyutping order is the reverse
const summaries = Array.from({ length: 20 }, (_, index) =>
  createSummary(String(index + 1).padStart(3, '0'), {
    updatedAt: new Date(Date.UTC(2026, 0, 20 - index)).toISOString(),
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

const renderListPage = (query: Record<string, string> = {}) => {
  router.query = { contentType: 'idioms', ...query };
  render(
    <ListPage
      contentType="idioms"
      firstPage={firstPage}
      entryCount={summaries.length}
    />,
  );
};

const getSkeletons = () => document.querySelectorAll('[data-slot=skeleton]');

beforeEach(() => {
  router.replace.mockReset();
  router.isReady = true;
  setupFetchMock({ scenario: 'success', summaries });
});

describe('Address', () => {
  it.each([
    ['newest first by default', {}, '001'],
    ['the oldest first', { sort: 'oldest' }, '020'],
    ['Jyutping from A to Z', { sort: 'jyutping-asc' }, '020'],
    ['Jyutping from Z to A', { sort: 'jyutping-desc' }, '001'],
    ['a page', { page: '2' }, '009'],
    ['a page of an order', { sort: 'jyutping-asc', page: '2' }, '012'],
    ['newest first for an unknown order', { sort: 'searchJyutping' }, '001'],
    ['page 1 for a page that is too high', { page: '4' }, '001'],
    ['page 1 for a page that is not a number', { page: 'x' }, '001'],
    ['page 1 for a page that is not whole', { page: '1.5' }, '001'],
    ['page 1 for a negative page', { page: '-1' }, '001'],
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

    expect(router.replace).toHaveBeenCalledWith(
      {
        pathname: '/[contentType]',
        query: { contentType: 'idioms', sort: 'jyutping-asc' },
      },
      undefined,
      { shallow: true },
    );
  });

  it('should record the page and keep the order', async () => {
    const user = userEvent.setup();
    renderListPage({ sort: 'oldest' });
    await waitForCards();

    const [pagination] = screen.getAllByRole('navigation', {
      name: 'pagination',
    });
    await user.click(within(pagination!).getByRole('button', { name: '3' }));

    expect(router.replace).toHaveBeenCalledWith(
      {
        pathname: '/[contentType]',
        query: { contentType: 'idioms', sort: 'oldest', page: 3 },
      },
      undefined,
      { shallow: true },
    );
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
