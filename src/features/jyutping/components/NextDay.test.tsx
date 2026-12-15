import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextDay } from './NextDay';

describe('NextDay', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('should show a countdown while still on the same Hong Kong day', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-11T15:00:00.000Z')); // 23:00 HKT

    render(
      <NextDay
        day="2026-12-11"
        readyMessage="今日嘅題目出咗喇！"
        onNewDay={vi.fn()}
      />,
    );

    expect(screen.getByText('下一條題目會喺01:00:00後出現')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: '展開新一日' }),
    ).not.toBeInTheDocument();
  });

  it('should announce the new puzzle and call onNewDay once the day rolls over', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date('2026-12-11T16:00:01.000Z')); // 00:00:01 HKT next day
    const onNewDay = vi.fn();

    render(
      <NextDay
        day="2026-12-11"
        readyMessage="今日嘅Jyutdle出咗喇！"
        onNewDay={onNewDay}
      />,
    );

    expect(screen.getByText('今日嘅Jyutdle出咗喇！')).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: '展開新一日' }));
    expect(onNewDay).toHaveBeenCalledTimes(1);
  });
});
