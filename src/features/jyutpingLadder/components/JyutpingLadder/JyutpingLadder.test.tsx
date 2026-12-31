import { describe, expect, it, vi } from 'vitest';
import { addresses } from '@/lib/addresses';
import {
  add,
  finish,
  getAnnouncement,
  getClock,
  getField,
  getRows,
  giveUp,
  hasConfetti,
  midnight,
  moveTo,
  setReply,
  setUpLadderPage,
  startNextDay,
  user,
  wait,
} from '@/testing/ladderPage';
import { mockLiveSite } from '@/testing/mocks/liveSite';
import { act, render, screen } from '@/testing/test-utils';
import { JyutpingLadder } from './JyutpingLadder';

setUpLadderPage();

describe('JyutpingLadder', () => {
  it('should show a placeholder until the readings arrive', () => {
    setReply('loading');
    render(<JyutpingLadder />);

    expect(document.querySelector('[data-slot=skeleton]')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it.each([
    ['readings', '/api/syllables.json'],
    ['schedule', '/api/ladder-schedule.json'],
  ])(
    'should say so when the %s fail to load, and load them on 再試',
    async (_, file) => {
      setReply('failed', file);
      render(<JyutpingLadder />);

      expect(await screen.findByRole('alert')).toHaveTextContent('載入失敗');

      setReply('loaded');
      await user.click(screen.getByRole('button', { name: '再試' }));

      expect(await screen.findByRole('textbox')).toBeInTheDocument();
    },
  );

  // Today's ladder, its number and how hard it is
  it("should show the day's number, date and difficulty", async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    expect(
      screen.getByText('第 345 題・2026年12月11日・難度：3 步'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: '難度' })).toBeNull();
  });

  it.each([
    ['2026-12-11T23:59:59+08:00', '貓maau1起點'],
    [midnight, '狗gau2起點'],
    // The evening of the 11th for a reader in London
    ['2026-12-11T17:00:00Z', '狗gau2起點'],
  ])("should show, at %s, the ladder of Hong Kong's day", async (time, row) => {
    vi.setSystemTime(time);
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    expect(getRows()[0]).toBe(row);
  });

  it('should show the ladder of an earlier year past the end of the schedule', async () => {
    vi.setSystemTime('2029-12-12T10:00:00+08:00');
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    expect(getRows()[0]).toBe('狗gau2起點');
    expect(screen.getByText(/^第 346 題・2029年12月12日/)).toBeInTheDocument();
  });

  const getCountdown = () => screen.queryByText(/^下一題仲有/);
  const getNextDay = () => screen.queryByRole('button', { name: '即刻玩' });

  it.each([
    ['done', finish],
    ['given up', giveUp],
  ])(
    'should count down to the next ladder once %s, then offer it',
    async (_, end) => {
      vi.setSystemTime('2026-12-11T22:58:57+08:00');
      render(<JyutpingLadder />);
      await screen.findByRole('textbox');
      expect(getCountdown()).not.toBeInTheDocument();

      await end();

      expect(getCountdown()).toHaveTextContent('下一題仲有 01:01:03');
      expect(getNextDay()).not.toBeInTheDocument();

      wait(1000);
      expect(getCountdown()).toHaveTextContent('下一題仲有 01:01:02');

      moveTo(midnight);
      expect(getCountdown()).not.toBeInTheDocument();
      expect(screen.getByText('今日嘅Ladder出咗喇！')).toBeInTheDocument();
      expect(getNextDay()).toBeInTheDocument();
    },
  );

  it("should start the new day's ladder with 即刻玩, saying so, with the focus in the box", async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    await finish();

    await startNextDay();

    expect(getRows()).toEqual([
      '狗gau2起點',
      '下一步',
      '貓maau1終點・最少 3 步',
    ]);
    expect(screen.getByText(/^第 346 題/)).toBeInTheDocument();
    expect(getAnnouncement()).toHaveTextContent(
      '由狗 gau2 行到貓 maau1，最少 3 步。',
    );
    expect(getField()).toHaveValue('');
    expect(getField()).toHaveFocus();
  });

  it.each([
    ['done', finish],
    ['given up', giveUp],
  ])(
    'should lead on to 粵拼練習 once a ladder is %s, after sharing and what is next',
    async (_, end) => {
      const getLink = () =>
        screen.queryByRole('link', { name: '想自己拼？試下粵拼練習' });
      const expectAfter = (element: HTMLElement | null) =>
        expect(element!.compareDocumentPosition(getLink()!)).toBe(
          Node.DOCUMENT_POSITION_FOLLOWING,
        );
      render(<JyutpingLadder />);
      await screen.findByRole('textbox');
      expect(getLink()).not.toBeInTheDocument();

      await end();

      expect(getLink()).toHaveAttribute(
        'href',
        addresses.jyutpingPractice.path,
      );
      expectAfter(screen.getByRole('button', { name: '分享成績' }));
      expectAfter(getCountdown());

      moveTo(midnight);

      expectAfter(getNextDay());
    },
  );

  // What the browser keeps of the ladder finished last
  const getKept = () =>
    JSON.parse(localStorage.getItem('jyutping-ladder:finished')!) as unknown;

  it('should keep the ladder under way past midnight, and offer the new one at its end', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    await add('交');

    moveTo(midnight);

    expect(getRows()).toHaveLength(4);
    expect(screen.getByText(/^第 345 題/)).toBeInTheDocument();
    expect(getNextDay()).not.toBeInTheDocument();

    await add('搞');

    expect(screen.getByText('成功完成')).toBeInTheDocument();
    expect(getCountdown()).not.toBeInTheDocument();
    expect(getNextDay()).toBeInTheDocument();
    // So that the new day's is still to play after a reload
    expect(getKept()).toMatchObject({ day: '2026-12-11' });
  });

  it("should keep only the day's finished ladder in the browser's storage", async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    await add('交');
    expect(localStorage).toHaveLength(0);

    wait(83_000);
    await add('搞');

    expect(localStorage).toHaveLength(1);
    expect(getKept()).toEqual({
      day: '2026-12-11',
      steps: ['交 gaau1', '搞 gaau2', '狗 gau2'],
      time: 83_000,
      hints: 0,
    });
  });

  // As after a reload
  const visitAgain = (unmount: () => void) => {
    unmount();
    render(<JyutpingLadder />);
  };

  it('should start over on a visit before the end', async () => {
    const { unmount } = render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    await add('交');
    wait(83_000);

    visitAgain(unmount);

    await screen.findByRole('textbox');
    expect(getRows()).toHaveLength(3);
    expect(getClock()).toHaveTextContent('0:00');
  });

  it('should log one start and one end on cantonese.md, also after a reload before the end', async () => {
    const tallied = mockLiveSite();
    const { unmount } = render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    await add('交');
    const started = expect.objectContaining({ event: 'ladder-started' });
    const ended = expect.objectContaining({ event: 'ladder-ended' });
    expect(tallied).toEqual([started]);

    visitAgain(unmount);
    await screen.findByRole('textbox');
    await finish();

    expect(tallied).toEqual([started, ended]);
  });

  it.each([
    // In more steps than par, so with the time and a shortest route
    ['done', ['提示', '交', '貓', '交', '搞'], '提示次數：1'],
    ['given up', ['提示', '交', '睇答案'], '挑戰失敗'],
  ])(
    'should show the same end on a visit after it is %s, and count down',
    async (_, moves, shown) => {
      const { unmount } = render(<JyutpingLadder />);
      await screen.findByRole('textbox');
      wait(83_000);
      for (const move of moves) {
        if (move === '睇答案') {
          await giveUp();
        } else if (move === '提示') {
          await user.click(screen.getByRole('button', { name: move }));
        } else {
          await add(move);
        }
      }
      const getPage = () =>
        screen.getByRole('list', { name: '字梯' }).parentElement!.textContent;
      const end = getPage();
      expect(end).toContain('最短路線');
      expect(end).toContain(shown);

      visitAgain(unmount);
      await screen.findByRole('list', { name: '字梯' });

      expect(getPage()).toBe(end);
      expect(getCountdown()).toBeInTheDocument();
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
      // As the page opens: nothing is said, thrown or focused
      expect(getAnnouncement()).toBeEmptyDOMElement();
      expect(hasConfetti()).toBe(false);
      expect(document.body).toHaveFocus();

      await startNextDay();

      expect(getRows()[0]).toBe('狗gau2起點');
      expect(getField()).toHaveFocus();
    },
  );

  it('should show the end that a second tab kept, without confetti or saying anything', async () => {
    const { unmount } = render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    await finish();
    expect(hasConfetti()).toBe(true);
    const key = 'jyutping-ladder:finished';
    const kept = localStorage.getItem(key)!;
    localStorage.clear();
    visitAgain(unmount);
    await screen.findByRole('textbox');
    await user.type(getField(), '天');

    localStorage.setItem(key, kept);
    act(() => {
      dispatchEvent(new StorageEvent('storage', { key, newValue: kept }));
    });

    expect(screen.getByText('成功完成')).toBeInTheDocument();
    expect(hasConfetti()).toBe(false);
    expect(getAnnouncement()).toBeEmptyDOMElement();
  });

  it('should still play where storage is blocked, and start over on a visit', async () => {
    for (const method of ['getItem', 'setItem'] as const) {
      vi.spyOn(Storage.prototype, method).mockImplementation(() => {
        throw new Error('Blocked');
      });
    }
    const { unmount } = render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    await finish();
    expect(screen.getByText('成功完成')).toBeInTheDocument();

    visitAgain(unmount);

    expect(await screen.findByRole('textbox')).toBeInTheDocument();
  });

  it.each([
    ['in development', 'development', '?date=2026-12-12', '狗gau2起點'],
    ['in development', 'development', '?date=2026-02-30', '貓maau1起點'],
    ['in the built site', 'production', '?date=2026-12-12', '貓maau1起點'],
  ])('should, %s (%s), show for %s: %s', async (_, env, search, row) => {
    vi.stubEnv('NODE_ENV', env);
    history.replaceState(null, '', `/${search}`);
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    expect(getRows()[0]).toBe(row);
  });

  it('should hide the replay button outside development', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    expect(
      screen.queryByRole('button', { name: '重玩' }),
    ).not.toBeInTheDocument();
  });

  it('should clear the saved finish and restart the ladder on replay in development', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    await finish();
    expect(screen.getByText('成功完成')).toBeInTheDocument();
    expect(localStorage.getItem('jyutping-ladder:finished')).not.toBeNull();

    await user.click(screen.getByRole('button', { name: '重玩' }));

    expect(localStorage.getItem('jyutping-ladder:finished')).toBeNull();
    expect(getField()).toHaveFocus();
    expect(getRows()).toEqual([
      '貓maau1起點',
      '下一步',
      '狗gau2終點・最少 3 步',
    ]);
  });
});
