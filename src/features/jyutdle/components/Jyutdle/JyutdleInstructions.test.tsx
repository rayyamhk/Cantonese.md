import { beforeEach, describe, expect, it } from 'vitest';
import userEvent from '@testing-library/user-event';
import { render, screen } from '@/testing/test-utils';
import { JyutdleInstructions } from './JyutdleInstructions';

beforeEach(() => {
  localStorage.clear();
});

describe('JyutdleInstructions', () => {
  it('should open automatically on a first visit and walk through the 2-step interactive tutorial', async () => {
    const user = userEvent.setup();
    render(<JyutdleInstructions />);

    expect(
      await screen.findByRole('heading', { name: '玩法（1 / 2）' }),
    ).toBeVisible();
    expect(screen.getByText(/輔助鍵盤/)).toBeVisible();

    await user.click(screen.getByRole('button', { name: '試玩一題' }));
    expect(
      screen.getByRole('heading', { name: '試玩一題（2 / 2）' }),
    ).toBeVisible();

    // Try wrong yang tone 4 → explains Yin vs Yang
    await user.click(screen.getByRole('button', { name: '4 殘' }));
    expect(screen.getByText(/第 4 聲係灰色（陽調 4–6）/)).toBeVisible();

    // Try correct tone 1 → wins practice
    await user.click(screen.getByRole('button', { name: '1 餐' }));
    expect(screen.getByText(/估中咗！餐 caan1/)).toBeVisible();

    await user.click(screen.getByRole('button', { name: '開始今日挑戰' }));
    expect(
      screen.queryByRole('heading', { name: /試玩一題/ }),
    ).not.toBeInTheDocument();
  });

  it('should stay closed on repeat visits and reopen from 點樣玩', async () => {
    localStorage.setItem('jyutdle:instructions-seen', '1');
    const user = userEvent.setup();
    render(<JyutdleInstructions />);

    expect(
      screen.queryByRole('heading', { name: /玩法/ }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '點樣玩' }));
    expect(
      await screen.findByRole('heading', { name: '玩法（1 / 2）' }),
    ).toBeVisible();
    expect(screen.getByText(/輔助鍵盤/)).toBeVisible();

    // Skippable immediately on step 1
    await user.click(screen.getByRole('button', { name: '直接開始' }));
    expect(
      screen.queryByRole('heading', { name: /玩法/ }),
    ).not.toBeInTheDocument();
  });
});
