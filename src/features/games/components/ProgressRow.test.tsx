import { describe, expect, it } from 'vitest';
import { render, screen } from '@/testing/test-utils';
import { ProgressRow } from './ProgressRow';

describe('ProgressRow', () => {
  it('should show the question, how many are answered, and the score', () => {
    render(
      <ProgressRow
        number={3}
        total={10}
        answeredCount={2}
        score={1}
        scoreLabel="估中"
      />,
    );

    expect(screen.getByText('第 3/10 題')).toBeInTheDocument();
    expect(
      screen.getByRole('progressbar', { name: '答題進度' }),
    ).toHaveAttribute('aria-valuenow', '2');
    expect(screen.getByText('估中 1 題')).toBeInTheDocument();
  });
});
