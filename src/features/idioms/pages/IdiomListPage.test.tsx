import { describe, expect, it, vi } from 'vitest';
import { toIdiomIndex } from '@/features/idioms/lib/idiomIndex';
import { setupFetchMock } from '@/testing/mocks/fetch';
import { createTestIdiom } from '@/testing/mocks/idioms';
import { render, screen, within } from '@/testing/test-utils';
import { IdiomListPage as ListPage } from './IdiomListPage';

// The header's search uses the router
vi.mock('next/router', () => ({
  useRouter: () => ({ isReady: true, pathname: '/idioms', query: {} }),
}));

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

const newest = summaries.slice(0, 8);

const renderListPage = () =>
  render(<ListPage newest={newest} idiomIndex={toIdiomIndex(summaries)} />);

describe('Newest', () => {
  it('should show the newest idioms as cards', () => {
    renderListPage();
    const cards = within(document.getElementById('newest')!).getAllByRole(
      'button',
      { name: /^歇後語咭片/ },
    );

    expect(
      cards.map((card) => card.getAttribute('aria-label')?.split(': ')[1]),
    ).toEqual(newest.map(({ term }) => term));
  });

  // Every idiom is in the index, so the cards have no other order or page
  it('should offer no order or page of the cards', () => {
    renderListPage();

    expect(
      screen.queryByRole('combobox', { name: '排序' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: '去下一頁' }),
    ).not.toBeInTheDocument();
  });

  it('should not wait for the JSON', () => {
    setupFetchMock({ scenario: 'loading' });
    renderListPage();

    expect(fetch).not.toHaveBeenCalled();
  });
});

describe('Index', () => {
  it('should link to every idiom', () => {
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
