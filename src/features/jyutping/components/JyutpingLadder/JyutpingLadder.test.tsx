import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createTestIdiom } from '@/testing/mocks/idioms';
import { render, screen, within } from '@/testing/test-utils';
import { JyutpingLadder } from './JyutpingLadder';

// One phrase whose syllables make one ladder of 3 steps, 貓 maau1 to 狗 gau2,
// which the game gives one way and then the other
const createPhrase = (text: string, jyutping: string) =>
  createTestIdiom(text, {
    term: text,
    termJyutping: jyutping,
    answer: text,
    answerJyutping: jyutping,
  });
const summaries = [createPhrase('貓交搞狗', 'maau1 gaau1 gaau2 gau2')];
// Two more rungs past 狗, for ladders of 4 and 5 steps: 貓 maau1 to 走 zau2,
// and 貓 to 奏 zau3
const longerSummaries = [
  createPhrase('貓交搞狗走奏', 'maau1 gaau1 gaau2 gau2 zau2 zau3'),
];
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
  // Read by no phrase, so hidden unless common
  㐁: ['maau3'],
  冇: ['maau2'],
};
// The common characters, by school year: 冇 shows maau2
const commonCharacters = ['冇', '', '', '', '', ''];

type Reply = 'loaded' | 'failed' | 'loading';

// The idioms that the page loads
let idioms = summaries;

const setReplies = (replies: {
  readings: Reply;
  idioms: Reply;
  common?: Reply;
}) => {
  const statuses: Record<string, Reply> = {
    '/api/accepted-readings.json': replies.readings,
    '/api/idioms.json': replies.idioms,
    '/api/common-characters.json': replies.common ?? 'loaded',
  };
  // Read as each request comes, since a test may change the idioms first
  const getBody = (url: string) =>
    ({
      '/api/accepted-readings.json': readings,
      '/api/idioms.json': idioms,
      '/api/common-characters.json': commonCharacters,
    })[url];
  globalThis.fetch = vi.fn<typeof fetch>().mockImplementation((input) => {
    const url = String(input);
    const reply = statuses[url];
    if (!reply) throw new Error(`Unexpected request for ${url}`);
    if (reply === 'loading') return new Promise<Response>(() => {});
    return Promise.resolve(
      Response.json(getBody(url), {
        status: reply === 'loaded' ? 200 : 500,
      }),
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

beforeEach(() => {
  user = userEvent.setup();
  idioms = summaries;
  setReplies({ readings: 'loaded', idioms: 'loaded' });
  // The first of each pick: from 貓 maau1 to 狗 gau2
  vi.spyOn(Math, 'random').mockReturnValue(0);
});

afterEach(() => {
  localStorage.clear();
});

describe('JyutpingLadder', () => {
  it('should show a placeholder until the readings and idioms arrive', () => {
    setReplies({ readings: 'loading', idioms: 'loaded' });
    render(<JyutpingLadder />);

    expect(document.querySelector('[data-slot=skeleton]')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('should show a placeholder until the common characters arrive', () => {
    setReplies({ readings: 'loaded', idioms: 'loaded', common: 'loading' });
    render(<JyutpingLadder />);

    expect(document.querySelector('[data-slot=skeleton]')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it.each([
    [{ readings: 'failed', idioms: 'loaded' }],
    [{ readings: 'loaded', idioms: 'failed' }],
    [{ readings: 'loaded', idioms: 'loaded', common: 'failed' }],
  ] as const)(
    'should say so when any fails to load, and load it on 再試: %o',
    async (replies) => {
      setReplies(replies);
      render(<JyutpingLadder />);

      expect(await screen.findByRole('alert')).toHaveTextContent('載入失敗');

      setReplies({ readings: 'loaded', idioms: 'loaded' });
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

  it('should end one part from the target, adding it as the last step, with the result and a shortest route', async () => {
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
    expect(screen.getByText('最少步數！')).toBeInTheDocument();
    expect(
      within(screen.getByRole('list', { name: '最短路線' }))
        .getAllByRole('listitem')
        .map((step) => step.textContent),
    ).toEqual(['貓 maau1', '交 gaau1', '搞 gaau2', '狗 gau2']);
  });

  it('should count a longer ladder against par', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    // maau1 → gaau1 → maau1 → gaau1 → gaau2, then the target
    for (const character of ['交', '貓', '交', '搞']) {
      await add(character);
    }

    expect(screen.getByText('5 步（最少 3 步）')).toBeInTheDocument();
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
    expect(url.searchParams.get('body')).toContain('出處：粵拼字梯。');
    expect(url.searchParams.get('body')).toContain('㐂 gaau2');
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

  it('should give a ladder of the saved difficulty', async () => {
    idioms = longerSummaries;
    localStorage.setItem('jyutping-ladder-difficulty', '5');
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    expect(getDifficulties()).toEqual(['3 步', '4 步', '5 步 ✓']);
    expect(getRows().at(-1)).toMatch(/最少 5 步$/);
  });

  it('should ignore a saved difficulty that is not 3, 4 or 5', async () => {
    localStorage.setItem('jyutping-ladder-difficulty', '7');
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    expect(getDifficulties()).toEqual(['3 步 ✓', '4 步', '5 步']);
  });

  it('should keep the ladder under way, and give the chosen difficulty from the next', async () => {
    idioms = longerSummaries;
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    const rows = getRows();

    await user.click(screen.getByRole('button', { name: '4 步' }));

    expect(getDifficulties()).toEqual(['3 步', '4 步 ✓', '5 步']);
    expect(getRows()).toEqual(rows);
    expect(screen.getByText('下一條開始改做 4 步')).toBeInTheDocument();
    expect(localStorage.getItem('jyutping-ladder-difficulty')).toBe('4');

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

  const getRecords = () => screen.queryByText(/^完成/);
  const finish = async () => {
    for (const character of ['交', '搞']) {
      await add(character);
    }
  };

  it('should not show the records before a ladder is done', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    expect(getRecords()).not.toBeInTheDocument();
  });

  it('should show the saved records', async () => {
    localStorage.setItem('jyutping-ladder-records', '{"done":7,"fewest":2}');
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    expect(getRecords()).toHaveTextContent('完成 7 條・最少步數 2 條');
  });

  it('should count a ladder done in par steps without 提示', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    await finish();

    expect(getRecords()).toHaveTextContent('完成 1 條・最少步數 1 條');
  });

  it('should count a ladder done with 提示 only as done', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    await user.click(screen.getByRole('button', { name: '提示' }));
    await finish();

    expect(getRecords()).toHaveTextContent('完成 1 條・最少步數 0 條');
  });

  it('should not count a ladder given up with 睇答案', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    await finish();
    await user.click(screen.getByRole('button', { name: '下一條' }));

    await user.click(screen.getByRole('button', { name: '睇答案' }));

    expect(getRecords()).toHaveTextContent('完成 1 條・最少步數 1 條');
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
      '搞，gaau2，改咗聲調。狗，gau2，改咗韻母。行到終點！用咗 3 步，係最少步數。',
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
      '㐂，gaau2，改咗聲調。狗，gau2，改咗韻母。行到終點！用咗 3 步，係最少步數。',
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

  it('should throw confetti for a ladder done in par steps', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    await finish();

    expect(hasConfetti()).toBe(true);
  });

  it.each([
    ['done in more steps', ['交', '貓', '交', '搞']],
    ['given up', ['睇答案']],
  ])('should throw no confetti for a ladder %s', async (_, moves) => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    for (const move of moves) {
      if (move === '睇答案') {
        await user.click(screen.getByRole('button', { name: move }));
      } else {
        await add(move);
      }
    }

    expect(screen.getByRole('button', { name: '下一條' })).toBeInTheDocument();
    expect(hasConfetti()).toBe(false);
  });

  it('should show the answer with a common character, and not a hidden one', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    await add('㐁');

    await user.click(screen.getByRole('button', { name: '睇答案' }));

    expect(getAnnouncement()).toHaveTextContent(
      '答案：㐁 maau3、冇 maau2、搞 gaau2、狗 gau2。',
    );
  });
});
