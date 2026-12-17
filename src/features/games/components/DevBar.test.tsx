import { describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { render, screen } from '@/testing/test-utils';
import { DevBar } from './DevBar';

describe('DevBar', () => {
  it('should show the hint when given and call onReplay when 重玩 is clicked', async () => {
    const onReplay = vi.fn();
    const user = userEvent.setup();

    render(<DevBar hint="開發模式・答案：餐 caan1" onReplay={onReplay} />);

    expect(screen.getByText('開發模式・答案：餐 caan1')).toBeVisible();
    await user.click(screen.getByRole('button', { name: '重玩' }));
    expect(onReplay).toHaveBeenCalledTimes(1);
  });

  it('should render just the replay button when no hint is given', () => {
    render(<DevBar onReplay={vi.fn()} />);

    expect(screen.queryByText(/^開發模式/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '重玩' })).toBeVisible();
  });
});
