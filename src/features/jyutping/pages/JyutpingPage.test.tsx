import { describe, expect, it, vi } from 'vitest';
import { addresses } from '@/lib/addresses';
import { render, screen } from '@/testing/test-utils';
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

  it('should show 粵拼對照表', () => {
    render(<JyutpingPage />);

    expect(
      screen.getByRole('heading', { level: 2, name: '粵拼對照表' }),
    ).toBeInTheDocument();
  });
});
