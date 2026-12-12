import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { LadderSyllables } from '@/features/jyutping/lib/jyutpingLadder';
import { act, render, screen, within } from '@/testing/test-utils';
import { JyutpingLadder } from './JyutpingLadder';

// A small table in place of the real one: one ladder of 3 steps, 貓 maau1 to
// 狗 gau2, which the game gives one way and then the other, as the table puts
// 貓 first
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
// Two more rungs past 狗, for ladders of 4 and 5 steps: 貓 maau1 to 走 zau2,
// and 貓 to 奏 zau3
const longerSyllables = { ...syllables, zau2: '走', zau3: '奏' };
const table = vi.hoisted(() => ({ syllables: {} as LadderSyllables }));
vi.mock('@/features/jyutping/lib/ladderSyllables', () => ({
  get ladderSyllables() {
    return table.syllables;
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

type Reply = 'loaded' | 'failed' | 'loading';

// The page loads only the readings: any other request fails the test
const setReply = (reply: Reply) => {
  globalThis.fetch = vi.fn<typeof fetch>().mockImplementation((input) => {
    const url = String(input);
    if (url !== '/api/accepted-readings.json') {
      throw new Error(`Unexpected request for ${url}`);
    }
    if (reply === 'loading') return new Promise<Response>(() => {});
    return Promise.resolve(
      Response.json(readings, { status: reply === 'loaded' ? 200 : 500 }),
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

beforeEach(() => {
  // Only the clock's: the readings load and the reader types as they would
  vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
  user = userEvent.setup();
  table.syllables = syllables;
  setReply('loaded');
  // The first of each pick: from 貓 maau1 to 狗 gau2
  vi.spyOn(Math, 'random').mockReturnValue(0);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  localStorage.clear();
});

describe('JyutpingLadder', () => {
  it('should show a placeholder until the readings arrive', () => {
    setReply('loading');
    render(<JyutpingLadder />);

    expect(document.querySelector('[data-slot=skeleton]')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('should say so when the readings fail to load, and load them on 再試', async () => {
    setReply('failed');
    render(<JyutpingLadder />);

    expect(await screen.findByRole('alert')).toHaveTextContent('載入失敗');

    setReply('loaded');
    await user.click(screen.getByRole('button', { name: '再試' }));

    expect(await screen.findByRole('textbox')).toBeInTheDocument();
  });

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
      .queryAllByRole('button', { name: /^(另一條|行過)：/ })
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
      '貓maau1起點行過：交 gaau1・2 步',
      '下一步',
      '狗gau2終點・最少 3 步',
    ]);
    expect(getAnnouncement()).toHaveTextContent('返咗去貓 maau1。');
    expect(getField()).toHaveFocus();

    await user.click(screen.getByRole('button', { name: /^行過：交 gaau1/ }));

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

    expect(getBranches()).toEqual(['另一條：交 gaau1']);
    await user.click(screen.getByRole('button', { name: '另一條：交 gaau1' }));

    expect(getRows()[1]).toBe('交gaau1聲母 m → g');
    // And back by the other
    expect(getBranches()).toEqual(['另一條：冇 maau2']);
  });

  it('should keep a step taken back with 撤回', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    await add('交');

    await user.click(screen.getByRole('button', { name: '撤回' }));

    expect(getBranches()).toEqual(['行過：交 gaau1']);
  });

  it('should go back no more once over, and forget the paths for the next ladder', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    await add('交');
    await user.click(screen.getByRole('button', { name: '撤回' }));
    await add('交');
    await add('搞');

    expect(getGoBacks()).toEqual([]);
    expect(getBranches()).toEqual([]);

    await user.click(screen.getByRole('button', { name: '下一條' }));
    await add('搞');
    await user.click(screen.getByRole('button', { name: '撤回' }));
    expect(getBranches()).toEqual(['行過：搞 gaau2']);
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

  it('should start another ladder with 下一條, not the one just played', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    for (const character of ['交', '搞']) {
      await add(character);
    }

    await user.click(screen.getByRole('button', { name: '下一條' }));

    expect(getRows()).toEqual([
      '狗gau2起點',
      '下一步',
      '貓maau1終點・最少 3 步',
    ]);
    expect(getField()).toHaveValue('');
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

  it('should show a shortest route from the last step with 睇答案, and 下一條', async () => {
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
    expect(screen.getByRole('button', { name: '下一條' })).toBeInTheDocument();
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

  // The difficulty buttons, as 「3 步」 pressed or not
  const getDifficulties = () =>
    within(screen.getByRole('group', { name: '難度' }))
      .getAllByRole('button')
      .map(
        (button) =>
          `${button.textContent}${button.getAttribute('aria-pressed') === 'true' ? ' ✓' : ''}`,
      );

  it('should start at 3 steps', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    expect(getDifficulties()).toEqual(['3 步 ✓', '4 步', '5 步']);
  });

  it('should start at 3 steps on the next visit, whatever was chosen before', async () => {
    table.syllables = longerSyllables;
    const { unmount } = render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    await user.click(screen.getByRole('button', { name: '5 步' }));
    unmount();

    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    expect(getDifficulties()).toEqual(['3 步 ✓', '4 步', '5 步']);
  });

  it('should keep the ladder under way, and give the chosen difficulty from the next', async () => {
    table.syllables = longerSyllables;
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    const rows = getRows();

    await user.click(screen.getByRole('button', { name: '4 步' }));

    expect(getDifficulties()).toEqual(['3 步', '4 步 ✓', '5 步']);
    expect(getRows()).toEqual(rows);
    expect(screen.getByText('下一條開始改做 4 步')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '睇答案' }));
    await user.click(screen.getByRole('button', { name: '下一條' }));

    expect(getRows().at(-1)).toMatch(/最少 4 步$/);
    expect(screen.queryByText(/^下一條開始/)).not.toBeInTheDocument();
  });

  it("should say nothing when the difficulty chosen is the ladder's", async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    await user.click(screen.getByRole('button', { name: '4 步' }));
    await user.click(screen.getByRole('button', { name: '3 步' }));

    expect(getDifficulties()).toEqual(['3 步 ✓', '4 步', '5 步']);
    expect(screen.queryByText(/^下一條開始/)).not.toBeInTheDocument();
  });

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

  it("should keep nothing in the browser's storage", async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    await user.click(screen.getByRole('button', { name: '4 步' }));
    await finish();

    expect(localStorage).toHaveLength(0);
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

  it('should announce the next ladder', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    await user.click(screen.getByRole('button', { name: '睇答案' }));

    await user.click(screen.getByRole('button', { name: '下一條' }));

    expect(getAnnouncement()).toHaveTextContent(
      '由狗 gau2 行到貓 maau1，最少 3 步。',
    );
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

  it('should end after a reading picked one part from the target, with the focus on 下一條', async () => {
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
    expect(screen.getByRole('button', { name: '下一條' })).toHaveFocus();
  });

  it('should move the focus to 下一條 once a ladder is done, so that Enter starts the next', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    await finish();
    expect(screen.getByRole('button', { name: '下一條' })).toHaveFocus();

    await user.keyboard('{Enter}');
    expect(getRows()[0]).toBe('狗gau2起點');
    expect(getField()).toHaveFocus();
  });

  it('should move the focus to 下一條 after 睇答案', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    await user.click(screen.getByRole('button', { name: '睇答案' }));

    expect(screen.getByRole('button', { name: '下一條' })).toHaveFocus();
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

    expect(screen.getByRole('button', { name: '下一條' })).toBeInTheDocument();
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

  it('should start the clock again for the next ladder', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    wait(83_000);
    await user.click(screen.getByRole('button', { name: '睇答案' }));

    await user.click(screen.getByRole('button', { name: '下一條' }));

    expect(getClock()).toHaveTextContent('0:00');
  });
});
