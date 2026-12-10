import { describe, expect, it, vi } from 'vitest';
import { addresses } from '@/lib/addresses';
import { render, screen, within } from '@/testing/test-utils';
import { JyutpingPage } from './JyutpingPage';

vi.mock('next/router', () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

describe('JyutpingPage', () => {
  it('should be the hub of 粵拼, not a game', () => {
    render(<JyutpingPage />);

    expect(
      screen.getByRole('heading', { level: 1, name: '粵拼' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('should lead to 粵拼練習 from its card', () => {
    render(<JyutpingPage />);

    expect(screen.getByRole('link', { name: /粵拼練習/ })).toHaveAttribute(
      'href',
      addresses.jyutpingPractice.path,
    );
  });

  it('should lead to 粵拼轉換器 from its card, after 粵拼練習', () => {
    render(<JyutpingPage />);
    // The list of cards, which holds the card of 粵拼練習
    const cards = screen.getByRole('link', { name: /粵拼練習/ }).closest('ul')!;

    expect(
      within(cards)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href')),
    ).toEqual([
      addresses.jyutpingPractice.path,
      addresses.jyutpingConverter.path,
    ]);
  });

  it('should show 粵拼對照表', () => {
    render(<JyutpingPage />);

    expect(
      screen.getByRole('heading', { level: 2, name: '粵拼對照表' }),
    ).toBeInTheDocument();
  });
});
