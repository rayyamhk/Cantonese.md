import { describe, expect, it } from 'vitest';
import { addresses } from '@/lib/addresses';
import { render, screen, within } from '@/testing/test-utils';
import { JyutpingGames } from './JyutpingGames';

describe('JyutpingGames', () => {
  it('should lead to each game of 粵拼, with Jyutdle first and no tool', () => {
    render(<JyutpingGames />);

    expect(
      screen.getByRole('heading', { level: 2, name: '玩下粵拼' }),
    ).toBeInTheDocument();
    expect(
      screen
        .getAllByRole('link')
        .map((link) => [
          within(link).getByRole('heading', { level: 3 }).textContent,
          link.getAttribute('href'),
        ]),
    ).toEqual([
      ['粵拼Jyutdle', addresses.jyutdle.path],
      ['粵拼練習', addresses.jyutpingPractice.path],
      ['粵拼Ladder', addresses.jyutpingLadder.path],
    ]);
  });
});
