import { describe, expect, it, vi } from 'vitest';
import { toIdiomIndex } from '@/features/idioms/lib/idiomIndex';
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

const renderListPage = () =>
  render(<ListPage idiomIndex={toIdiomIndex(summaries)} />);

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
