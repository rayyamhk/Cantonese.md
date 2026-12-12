import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { LadderSyllables } from '@/features/jyutping/lib/ladderMap';
import type { LadderSchedule } from '@/features/jyutping/lib/ladderSchedule';
import { act, render, screen, within } from '@/testing/test-utils';
import { JyutpingLadder } from './JyutpingLadder';

// A small table in place of the real one, in which 貓 maau1 is 3 steps from 狗
// gau2
const syllables: LadderSyllables = {
  maau1: '貓',
  gaau1: '交',
  gaau2: '搞',
  gau2: '狗',
  tin1: '天',
  maau2: '冇',
  maau3: null,
  gaau3: null,
  zau2: null,
  zau3: null,
  gaai3: null,
};
vi.mock('@/features/jyutping/lib/ladderSyllables', () => ({
  get ladderSyllables() {
    return syllables;
  },
}));

const readings = {
  貓: ['maau1'],
  交: ['gaau1'],
  搞: ['gaau2'],
  狗: ['gau2'],
  天: ['tin1'],
  // Two readings one tone from gaau1
  㐂: ['gaau2', 'gaau3'],
  走: ['zau2'],
  奏: ['zau3'],
  冇: ['maau2'],
  // Rare: no ladder or route goes through it
  㐁: ['maau3'],
  // Rare, and from gaai3 only rare gaau3 leads on
  㐃: ['gaau3'],
  㐄: ['gaai3'],
};

// One ladder a day, there and then back
const schedule: LadderSchedule = {
  '2026-12-11': ['貓 maau1', '狗 gau2'],
  '2026-12-12': ['狗 gau2', '貓 maau1'],
};

const files: Record<string, unknown> = {
  '/api/accepted-readings.json': readings,
  '/api/ladder-schedule.json': schedule,
};

type Reply = 'loaded' | 'failed' | 'loading';

// The page loads only these files: any other request fails the test. A reply
// other than loaded can be for one of them alone.
const setReply = (reply: Reply, only?: string) => {
  globalThis.fetch = vi.fn<typeof fetch>().mockImplementation((input) => {
    const url = String(input);
    if (!Object.hasOwn(files, url)) {
      throw new Error(`Unexpected request for ${url}`);
    }
    const own = only === undefined || only === url ? reply : 'loaded';
    if (own === 'loading') return new Promise<Response>(() => {});
    return Promise.resolve(
      Response.json(files[url], { status: own === 'loaded' ? 200 : 500 }),
    );
  });
};

// The rows of the ladder as they show, each as its text. The row for the next
// step is not read out.
const getRows = () =>
  within(screen.getByRole('list', { name: '字梯' }))
    .getAllByRole('listitem', { hidden: true })
    .map((row) => row.textContent);

// What only screen readers hear, besides what the page shows
const hidden = 'script, style, [role=status]';

const getField = () => screen.getByRole('textbox', { name: '下一步嘅字' });

let user: ReturnType<typeof userEvent.setup>;

// Types a character and presses Enter, as a reader without an input method
const add = async (character: string) => {
  await user.clear(getField());
  await user.type(getField(), `${character}{Enter}`);
};

// Moves the clock on, which stands still otherwise
const wait = (time: number) => act(() => vi.advanceTimersByTime(time));
const moveTo = (time: string) => wait(Date.parse(time) - Date.now());

const midnight = '2026-12-12T00:00:00+08:00';

// From the end of the first day's ladder to the second day's
const startNextDay = async () => {
  moveTo(midnight);
  await user.click(screen.getByRole('button', { name: '展開新一日' }));
};

beforeEach(() => {
  // Only the clock's: the readings load and the reader types as they would
  vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
  vi.setSystemTime('2026-12-11T10:00:00+08:00');
  user = userEvent.setup();
  setReply('loaded');
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  localStorage.clear();
  history.replaceState(null, '', '/');
});

describe('JyutpingLadder', () => {
  it('should show a placeholder until the readings arrive', () => {
    setReply('loading');
    render(<JyutpingLadder />);

    expect(document.querySelector('[data-slot=skeleton]')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it.each([
    ['readings', '/api/accepted-readings.json'],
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

  it('should show the start, a row for the next step, and the target with its par', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    expect(getRows()).toEqual([
      '貓maau1起點',
      '下一步',
      '狗gau2終點・最少 3 步',
    ]);
    expect(getField()).toHaveAttribute('autocorrect', 'off');
    expect(getField()).toHaveAttribute('autocapitalize', 'off');
    expect(getField()).toHaveAttribute('spellcheck', 'false');
  });

  it('should take a step, with what it changed, and empty the box', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    await add('交');

    expect(getRows()).toEqual([
      '貓maau1起點',
      '交gaau1聲母 m → g',
      '下一步',
      '狗gau2終點・最少 3 步',
    ]);
    expect(getField()).toHaveValue('');
  });

  it.each([
    ['交搞', '打一個中文字'],
    ['丼', '搵唔到呢個字嘅讀音'],
    ['天', '天讀 tin1，同 maau1 唔係只差一樣。'],
  ])('should refuse %o, keeping it in the box', async (typed, message) => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    await add(typed);

    expect(getField()).toHaveValue(typed);
    expect(getField()).toHaveAttribute('aria-invalid', 'true');
    expect(getField()).toHaveAccessibleDescription(message);
    expect(getRows()).toHaveLength(3);
  });

  it('should ask which reading is meant, and take the one picked', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    await add('交');

    await add('㐂');
    const choice = screen.getByRole('group', { name: '你諗緊邊個音？' });
    expect(
      within(choice)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(['gaau2（聲調 1 → 2）', 'gaau3（聲調 1 → 3）']);
    expect(getRows()).toHaveLength(4);

    // gaau3 is two parts from the target's gau2, so the ladder goes on
    await user.click(within(choice).getByRole('button', { name: /gaau3/ }));

    expect(getRows()[2]).toBe('㐂gaau3聲調 1 → 3');
    expect(
      screen.queryByRole('group', { name: '你諗緊邊個音？' }),
    ).not.toBeInTheDocument();
    expect(getField()).toHaveValue('');
  });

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

  it('should not let Enter add a step while an input method is composing', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    const field = getField();
    // Whether Enter goes on to submit: false once its default is prevented
    const pressEnter = (init: KeyboardEventInit = {}) =>
      fireEvent.keyDown(field, { key: 'Enter', ...init });

    fireEvent.compositionStart(field);
    fireEvent.change(field, { target: { value: '交' } });
    expect(pressEnter({ isComposing: true })).toBe(false);
    expect(pressEnter()).toBe(false);

    // Safari ends composing before the Enter that picks a candidate
    fireEvent.compositionEnd(field);
    expect(pressEnter({ keyCode: 229 })).toBe(false);
    expect(getRows()).toHaveLength(3);

    expect(pressEnter()).toBe(true);
    await user.type(field, '{Enter}');
    expect(getRows()).toHaveLength(4);
  });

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

  it.each([
    [[], '試下改聲母'],
    [['交'], '試下改聲調'],
  ])(
    'should name the part to change next with 提示, after %o',
    async (steps, hint) => {
      render(<JyutpingLadder />);
      await screen.findByRole('textbox');
      for (const character of steps) {
        await add(character);
      }

      await user.click(screen.getByRole('button', { name: '提示' }));

      expect(screen.getByText(hint, { ignore: hidden })).toBeVisible();
    },
  );

  it('should drop the hint after a step, until 提示 is pressed again', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    await user.click(screen.getByRole('button', { name: '提示' }));

    await add('交');

    expect(
      screen.queryByText(/^試下改/, { ignore: hidden }),
    ).not.toBeInTheDocument();
  });

  it('should show a shortest route from the last step with 睇答案', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    await add('交');

    await user.click(screen.getByRole('button', { name: '睇答案' }));

    expect(screen.getByText('答案')).toBeInTheDocument();
    expect(
      within(screen.getByRole('list', { name: '最短路線' }))
        .getAllByRole('listitem')
        .map((step) => step.textContent),
    ).toEqual(['交 gaau1', '搞 gaau2', '狗 gau2']);
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it.each([
    // One step from the target, where 提示 would name its last change
    ['done', ['交', '搞']],
    ['given up', ['睇答案']],
  ])(
    'should not offer 提示 or 睇答案 once the ladder is %s',
    async (_, moves) => {
      render(<JyutpingLadder />);
      await screen.findByRole('textbox');

      for (const move of moves) {
        if (move === '睇答案') {
          await user.click(screen.getByRole('button', { name: move }));
        } else {
          await add(move);
        }
      }

      expect(
        screen.queryByRole('button', { name: '提示' }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: '睇答案' }),
      ).not.toBeInTheDocument();
    },
  );

  const finish = async () => {
    for (const character of ['交', '搞']) {
      await add(character);
    }
  };

  it('should count no ladders done, in par steps or not', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    await finish();

    expect(screen.queryByText(/完成 \d+ 條/)).not.toBeInTheDocument();
  });

  const getRouteLine = () => screen.queryByText(/^開發模式/);

  it('should show no route while climbing, outside development', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    expect(getRouteLine()).not.toBeInTheDocument();
  });

  it('should show a shortest route from the last step in development, until the ladder ends', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    expect(getRouteLine()).toHaveTextContent(
      '開發模式・最短路線：交 gaau1 → 搞 gaau2 → 狗 gau2',
    );

    await add('交');

    expect(getRouteLine()).toHaveTextContent(
      '開發模式・最短路線：搞 gaau2 → 狗 gau2',
    );

    await add('搞');

    expect(getRouteLine()).not.toBeInTheDocument();
  });

  it('should say so in development where no common route leads back', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    for (const character of ['交', '㐃', '㐄']) {
      await add(character);
    }

    expect(getRouteLine()).toHaveTextContent('開發模式・由呢度冇常用路線');
  });

  // What a screen reader hears last
  const getAnnouncement = () => screen.getByRole('status');

  it('should announce nothing as the first ladder shows', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    expect(getAnnouncement()).toBeEmptyDOMElement();
  });

  it.each([
    ['a step', ['交'], '交，gaau1，改咗聲母。'],
    ['a refusal', ['天'], '天讀 tin1，同 maau1 唔係只差一樣。'],
    [
      'the question of a choice',
      ['交', '㐂'],
      '你諗緊邊個音？gaau2 定 gaau3？',
    ],
    [
      'the step added last, and the end of a ladder',
      ['交', '搞'],
      '搞，gaau2，改咗聲調。狗，gau2，改咗韻母。成功完成！用咗最少步數，所需時間 0 秒。',
    ],
  ])('should announce %s', async (_, characters, announcement) => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    for (const character of characters) {
      await add(character);
    }

    expect(getAnnouncement()).toHaveTextContent(announcement);
  });

  it('should announce the same refusal again once it is typed again', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    await add('天');

    await user.type(getField(), '{Backspace}');
    expect(getAnnouncement()).toBeEmptyDOMElement();
    await user.type(getField(), '天{Enter}');

    expect(getAnnouncement()).toHaveTextContent(
      '天讀 tin1，同 maau1 唔係只差一樣。',
    );
  });

  it.each([
    ['提示', [], '試下改聲母'],
    ['撤回', ['交'], '撤回咗交 gaau1。'],
    ['睇答案', [], '答案：貓 maau1、交 gaau1、搞 gaau2、狗 gau2。'],
  ])('should announce what %s does', async (name, characters, announcement) => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    for (const character of characters) {
      await add(character);
    }

    await user.click(screen.getByRole('button', { name }));

    expect(getAnnouncement()).toHaveTextContent(announcement);
  });

  it('should leave the focus alone as the first ladder shows', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    expect(document.body).toHaveFocus();
  });

  it.each([
    ['a step', '交'],
    ['a refusal', '天'],
  ])(
    'should keep the focus in the box after %s added with 加入',
    async (_, character) => {
      render(<JyutpingLadder />);
      await screen.findByRole('textbox');
      await user.type(getField(), character);

      await user.click(screen.getByRole('button', { name: '加入' }));

      expect(getField()).toHaveFocus();
    },
  );

  it('should move the focus to the first reading to pick, then back to the box', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    await add('交');

    await add('㐂');
    expect(screen.getByRole('button', { name: /^gaau2/ })).toHaveFocus();

    // To gaau3, two parts from the target, so the ladder goes on
    await user.keyboard('{Tab}{Enter}');
    expect(getRows()[2]).toBe('㐂gaau3聲調 1 → 3');
    expect(getField()).toHaveFocus();
  });

  it('should end after a reading picked one part from the target, with the focus on the result', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    await add('交');
    await add('㐂');

    await user.keyboard('{Enter}');

    expect(getRows().slice(2)).toEqual([
      '㐂gaau2聲調 1 → 2',
      '狗gau2韻母 aau → au',
    ]);
    expect(getAnnouncement()).toHaveTextContent(
      '㐂，gaau2，改咗聲調。狗，gau2，改咗韻母。成功完成！用咗最少步數，所需時間 0 秒。',
    );
    expect(screen.getByText('成功完成')).toHaveFocus();
  });

  it('should move the focus to the result once a ladder is done', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    await finish();

    expect(screen.getByText('成功完成')).toHaveFocus();
  });

  it('should move the focus to the answer after 睇答案', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    await user.click(screen.getByRole('button', { name: '睇答案' }));

    expect(screen.getByText('答案')).toHaveFocus();
  });

  it('should keep the focus on 提示, and a refusal as it shows', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    await add('天');
    const hint = screen.getByRole('button', { name: '提示' });

    await user.click(hint);

    expect(hint).toHaveFocus();
    expect(getField()).toHaveValue('天');
    expect(getField()).toHaveAccessibleDescription(
      '天讀 tin1，同 maau1 唔係只差一樣。',
    );
  });

  it('should keep the focus on 撤回 while it can take back more, then move it to the box', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    await add('交');
    await add('貓');
    const undo = screen.getByRole('button', { name: '撤回' });

    await user.click(undo);
    expect(undo).toHaveFocus();

    await user.click(undo);
    expect(getField()).toHaveFocus();
  });

  const hasConfetti = () => document.querySelector('[data-confetti]') !== null;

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

    await user.click(screen.getByRole('button', { name: '睇答案' }));

    expect(screen.getByText('答案')).toBeInTheDocument();
    expect(hasConfetti()).toBe(false);
  });

  it('should show the answer through common syllables, and not a rare one', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    await add('㐁');

    await user.click(screen.getByRole('button', { name: '睇答案' }));

    expect(getAnnouncement()).toHaveTextContent(
      '答案：㐁 maau3、冇 maau2、搞 gaau2、狗 gau2。',
    );
  });

  const getClock = () => screen.getByRole('timer', { name: '時間' });

  it('should time the ladder from when it shows', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    expect(getClock()).toHaveTextContent('0:00');

    wait(83_000);

    expect(getClock()).toHaveTextContent('1:23');
  });

  it('should stop the clock once the ladder is done, and show its time', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    wait(83_000);
    for (const character of ['交', '搞']) {
      await add(character);
    }

    wait(10_000);

    expect(screen.queryByRole('timer')).not.toBeInTheDocument();
    expect(screen.getByText('所需時間：1:23')).toBeInTheDocument();
    expect(getAnnouncement()).toHaveTextContent('所需時間 1 分 23 秒。');
  });

  it('should show no time for a ladder given up', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    wait(83_000);

    await user.click(screen.getByRole('button', { name: '睇答案' }));

    expect(screen.queryByRole('timer')).not.toBeInTheDocument();
    expect(screen.queryByText(/時間/)).not.toBeInTheDocument();
  });

  it('should start the clock again for the next day', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    wait(83_000);
    await user.click(screen.getByRole('button', { name: '睇答案' }));

    await startNextDay();

    expect(getClock()).toHaveTextContent('0:00');
  });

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

  const getCountdown = () => screen.queryByText(/^下一條題目會喺/);
  const getNextDay = () => screen.queryByRole('button', { name: '展開新一日' });

  it.each([
    ['done', finish],
    ['given up', () => user.click(screen.getByText('睇答案'))],
  ])(
    'should count down to the next ladder once %s, then offer it',
    async (_, end) => {
      vi.setSystemTime('2026-12-11T22:58:57+08:00');
      render(<JyutpingLadder />);
      await screen.findByRole('textbox');
      expect(getCountdown()).not.toBeInTheDocument();

      await end();

      expect(getCountdown()).toHaveTextContent('下一條題目會喺01:01:03後出現');
      expect(getNextDay()).not.toBeInTheDocument();

      wait(1000);
      expect(getCountdown()).toHaveTextContent('下一條題目會喺01:01:02後出現');

      moveTo(midnight);
      expect(getCountdown()).not.toBeInTheDocument();
      expect(screen.getByText('今日嘅Ladder出咗喇！')).toBeInTheDocument();
      expect(getNextDay()).toBeInTheDocument();
    },
  );

  it("should start the new day's ladder with 展開新一日, saying so, with the focus in the box", async () => {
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

  it.each([
    // In more steps than par, so with the time and a shortest route
    ['done', ['提示', '交', '貓', '交', '搞']],
    ['given up', ['提示', '交', '睇答案']],
  ])(
    'should show the same end on a visit after it is %s, and count down',
    async (_, moves) => {
      const { unmount } = render(<JyutpingLadder />);
      await screen.findByRole('textbox');
      wait(83_000);
      for (const move of moves) {
        await (['提示', '睇答案'].includes(move)
          ? user.click(screen.getByRole('button', { name: move }))
          : add(move));
      }
      const getPage = () =>
        screen.getByRole('list', { name: '字梯' }).parentElement!.textContent;
      const end = getPage();
      expect(end).toContain('最短路線');
      expect(end).toContain('使用提示：1');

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

  const getShare = () => screen.getByRole('button', { name: '分享成績' });

  it('should copy the result to share, and say so', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    await user.click(screen.getByRole('button', { name: '提示' }));
    wait(83_000);
    await finish();
    // It is of the ladder's own day, however late
    moveTo(midnight);

    await user.click(getShare());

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

  describe('where the device has a menu for sharing', () => {
    const share = vi.fn<typeof navigator.share>();
    // A phone, or a computer
    const setPointer = (pointer: 'coarse' | 'fine') =>
      vi.stubGlobal('matchMedia', (query: string) => ({
        matches: query === `(pointer: ${pointer})`,
      }));

    beforeEach(() => {
      share.mockReset().mockResolvedValue();
      Object.defineProperty(navigator, 'share', {
        configurable: true,
        value: share,
      });
      setPointer('coarse');
    });

    afterEach(() => {
      Reflect.deleteProperty(navigator, 'share');
      vi.unstubAllGlobals();
    });

    const open = async () => {
      render(<JyutpingLadder />);
      await screen.findByRole('textbox');
      await user.click(screen.getByRole('button', { name: '睇答案' }));
    };

    it('should open it with the result on a phone', async () => {
      await open();
      const copy = vi.spyOn(navigator.clipboard, 'writeText');

      await user.click(getShare());

      expect(share).toHaveBeenCalledExactlyOnceWith({
        text: expect.stringContaining('🏳️ 睇咗答案・💡 冇用提示') as string,
      });
      expect(copy).not.toHaveBeenCalled();
    });

    it('should copy on a computer all the same', async () => {
      setPointer('fine');
      await open();

      await user.click(getShare());

      expect(share).not.toHaveBeenCalled();
      expect(await navigator.clipboard.readText()).toContain('睇咗答案');
    });

    it('should stay as it is once the reader closes it', async () => {
      share.mockRejectedValue(new DOMException('Closed', 'AbortError'));
      await open();

      await user.click(getShare());
      await user.click(getShare());

      expect(share).toHaveBeenCalledTimes(2);
    });

    it('should copy from then on where it fails', async () => {
      share.mockRejectedValue(new DOMException('Denied', 'NotAllowedError'));
      await open();

      await user.click(getShare());
      await user.click(getShare());

      expect(share).toHaveBeenCalledTimes(1);
      expect(await navigator.clipboard.readText()).toContain('睇咗答案');
    });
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
});
