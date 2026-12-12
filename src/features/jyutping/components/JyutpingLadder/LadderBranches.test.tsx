import { describe, expect, it, vi } from 'vitest';
import {
  add,
  getAnnouncement,
  getField,
  getRows,
  setUpLadderPage,
  startNextDay,
  user,
} from '@/testing/ladderPage';
import { render, screen } from '@/testing/test-utils';
import { JyutpingLadder } from './JyutpingLadder';

vi.mock(
  '@/features/jyutping/lib/ladderSyllables',
  () => import('@/testing/mocks/ladderPage'),
);

setUpLadderPage();

describe('LadderBranches', () => {
  it('should take back the last step with 撤回, which is off without steps', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    const undo = screen.getByRole('button', { name: '撤回' });
    expect(undo).toBeDisabled();

    await add('交');
    await user.click(undo);

    expect(getRows()).toHaveLength(3);
    expect(undo).toBeDisabled();
  });

  // The rungs that go back, by their names
  const getGoBacks = () =>
    screen
      .queryAllByRole('button', { name: /^返去/ })
      .map((button) => button.getAttribute('aria-label'));

  // The branches to the paths tried, by their text
  const getBranches = () =>
    screen
      .queryAllByRole('button', { name: /^\p{Script=Han} [a-z]+[1-6]/u })
      .map((button) => button.textContent);

  it('should go back to any rung above the last, but not to the last or the target', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    expect(getGoBacks()).toEqual([]);

    await add('交');
    await add('貓');

    expect(getGoBacks()).toEqual(['返去貓 maau1', '返去交 gaau1']);
  });

  it('should go back to a rung, keeping the steps after it to take up again', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    await add('交');
    await add('貓');

    await user.click(screen.getByRole('button', { name: '返去貓 maau1' }));

    expect(getRows()).toEqual([
      '貓maau1起點交 gaau1・2 步',
      '下一步',
      '狗gau2終點・最少 3 步',
    ]);
    expect(getAnnouncement()).toHaveTextContent('返咗去貓 maau1。');
    expect(getField()).toHaveFocus();

    await user.click(screen.getByRole('button', { name: '交 gaau1・2 步' }));

    expect(getRows()).toEqual([
      '貓maau1起點',
      '交gaau1聲母 m → g',
      '貓maau1聲母 g → m',
      '下一步',
      '狗gau2終點・最少 3 步',
    ]);
    expect(getAnnouncement()).toHaveTextContent(
      '轉咗去另一條路，行到貓 maau1。',
    );
    expect(getField()).toHaveFocus();
  });

  it('should show where each path tried leaves the steps, and follow it', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    await add('交');
    await user.click(screen.getByRole('button', { name: '返去貓 maau1' }));
    await add('冇');

    expect(getBranches()).toEqual(['交 gaau1']);
    await user.click(screen.getByRole('button', { name: '交 gaau1' }));

    expect(getRows()[1]).toBe('交gaau1聲母 m → g');
    // And back by the other
    expect(getBranches()).toEqual(['冇 maau2']);
  });

  it('should keep a step taken back with 撤回', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    await add('交');

    await user.click(screen.getByRole('button', { name: '撤回' }));

    expect(getBranches()).toEqual(['交 gaau1']);
  });

  it('should go back no more once over, and forget the paths for the next day', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    await add('交');
    await user.click(screen.getByRole('button', { name: '撤回' }));
    await add('交');
    await add('搞');

    expect(getGoBacks()).toEqual([]);
    expect(getBranches()).toEqual([]);

    await startNextDay();
    await add('搞');
    await user.click(screen.getByRole('button', { name: '撤回' }));
    expect(getBranches()).toEqual(['搞 gaau2']);
  });
});
