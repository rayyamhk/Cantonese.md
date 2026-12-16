import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  add,
  finish,
  getAnnouncement,
  getRows,
  giveUp,
  hasConfetti,
  midnight,
  moveTo,
  setUpLadderPage,
  user,
  wait,
} from '@/testing/ladderPage';
import { mockAudio } from '@/testing/mocks/audio';
import { render, screen, within } from '@/testing/test-utils';
import { JyutpingLadder } from './JyutpingLadder';

setUpLadderPage();

describe('LadderEnd', () => {
  it('should end one part from the target, adding it as the last step, with the result and no route once done in par steps', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    // 搞 gaau2 is one part from 狗 gau2
    for (const character of ['交', '搞']) {
      await add(character);
    }

    expect(getRows()).toEqual([
      '貓maau1起點',
      '交gaau1聲母 m → g',
      '搞gaau2聲調 1 → 2',
      '狗gau2韻母 aau → au',
    ]);
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.getByText('成功完成')).toBeInTheDocument();
    expect(screen.getByText('用咗最少步數')).toBeInTheDocument();
    expect(
      screen.queryByRole('list', { name: '最短路線' }),
    ).not.toBeInTheDocument();
  });

  it('should count a longer ladder against par, with a shortest route', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    // maau1 → gaau1 → maau1 → gaau1 → gaau2, then the target
    for (const character of ['交', '貓', '交', '搞']) {
      await add(character);
    }

    expect(screen.getByText('成功完成')).toBeInTheDocument();
    expect(screen.getByText('用咗 5 步（最少 3 步）')).toBeInTheDocument();
    expect(
      within(screen.getByRole('list', { name: '最短路線' }))
        .getAllByRole('listitem')
        .map((step) => step.textContent),
    ).toEqual(['貓 maau1', '交 gaau1', '搞 gaau2', '狗 gau2']);
  });

  it('should report a reading from the 粵拼錯誤 template', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    // 㐂, read gaau2, is on no route, so only the reader's steps show it
    await add('交');
    await add('㐂');
    await user.click(screen.getByRole('button', { name: /^gaau2/ }));

    const link = screen.getByRole('link', { name: /讀音有錯？話我哋知/ });
    const url = new URL(link.getAttribute('href')!);

    expect(url.searchParams.get('template')).toBe('jyutping_error.md');
    expect(url.searchParams.get('body')).toContain('出處：粵拼Ladder。');
    expect(url.searchParams.get('body')).toContain('㐂 gaau2');
    // Done in par steps, the route is not shown, so 搞 is not listed
    expect(url.searchParams.get('body')).not.toContain('搞');
  });

  it('should show a shortest route from the last step with 睇答案', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    await add('交');

    await giveUp();

    expect(screen.getByText('挑戰失敗')).toBeInTheDocument();
    expect(
      within(screen.getByRole('list', { name: '最短路線' }))
        .getAllByRole('listitem')
        .map((step) => step.textContent),
    ).toEqual(['交 gaau1', '搞 gaau2', '狗 gau2']);
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('should count the hints of a ladder done, but not of one given up', async () => {
    const { unmount } = render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    await finish();
    expect(screen.getByText(/提示次數/)).toBeInTheDocument();

    unmount();
    localStorage.clear();
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    await giveUp();
    expect(screen.queryByText(/提示次數/)).not.toBeInTheDocument();
  });

  it('should count no ladders done, in par steps or not', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    await finish();

    expect(screen.queryByText(/完成 \d+ 條/)).not.toBeInTheDocument();
  });

  it.each([
    ['in par steps', ['交', '搞']],
    ['in more steps', ['交', '貓', '交', '搞']],
  ])('should throw confetti for a ladder done %s', async (_, characters) => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    for (const character of characters) {
      await add(character);
    }

    expect(hasConfetti()).toBe(true);
  });

  it('should throw no confetti for a ladder given up', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    await giveUp();

    expect(screen.getByText('挑戰失敗')).toBeInTheDocument();
    expect(hasConfetti()).toBe(false);
  });

  it('should show the answer through common syllables, and not a rare one', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    await add('㐁');

    await giveUp();

    expect(getAnnouncement()).toHaveTextContent(
      '挑戰失敗。答案：㐁 maau3、冇 maau2、搞 gaau2、狗 gau2。',
    );
  });

  it('should copy the result to share, and say so', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    await user.click(screen.getByRole('button', { name: '提示' }));
    wait(83_000);
    await finish();
    // It is of the ladder's own day, however late
    moveTo(midnight);

    await user.click(screen.getByRole('button', { name: '分享成績' }));

    const text = await navigator.clipboard.readText();
    expect(text.split('\n').slice(1, 5)).toEqual([
      '第 345 題・2026年12月11日',
      '貓 → 狗',
      '🟦🟨🟩',
      '行咗 3 步（最少步數）・⏱️ 1:23・💡 1 次提示',
    ]);
    expect(screen.getByRole('button', { name: '已複製' })).toBeInTheDocument();
    expect(getAnnouncement()).toHaveTextContent('已複製');
  });

  describe('end-game audio', () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('should keep rung audio buttons on the finished board and play the shortest route when shown', async () => {
      const audio = mockAudio();
      render(<JyutpingLadder />);
      await screen.findByRole('textbox');
      await add('交');
      await giveUp();

      await user.click(
        screen.getByRole('button', { name: '聽「貓」maau1 讀音' }),
      );
      await user.click(screen.getByRole('button', { name: '聽最短路線讀音' }));

      expect(audio.getPlayed()).toEqual(['maau1', 'gaau1']);
    });
  });
});
