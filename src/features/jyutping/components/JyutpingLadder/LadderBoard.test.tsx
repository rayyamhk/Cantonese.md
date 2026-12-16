import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, waitFor } from '@testing-library/react';
import {
  add,
  finish,
  getAnnouncement,
  getClock,
  getField,
  getRows,
  giveUp,
  setUpLadderPage,
  startNextDay,
  user,
  wait,
} from '@/testing/ladderPage';
import { mockAudio } from '@/testing/mocks/audio';
import { render, screen, within } from '@/testing/test-utils';
import { JyutpingLadder } from './JyutpingLadder';

setUpLadderPage();

// What only screen readers hear, besides what the page shows
const hidden = 'script, style, [role=status]';

describe('LadderBoard', () => {
  it('should show the start, a row for the next step, and the target with its par', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    expect(getRows()).toEqual([
      '貓maau1起點',
      '下一步',
      '狗gau2終點・最少 3 步',
    ]);
    expect(getField()).toHaveAttribute('placeholder', '打一個中文字');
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
    ['gaau1', '要打中文字，唔係打粵拼'],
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
          await giveUp();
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
  ])('should announce what %s does', async (name, characters, announcement) => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    for (const character of characters) {
      await add(character);
    }

    await user.click(screen.getByRole('button', { name }));

    expect(getAnnouncement()).toHaveTextContent(announcement);
  });

  it('should announce the answer after 睇答案', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    await giveUp();

    expect(getAnnouncement()).toHaveTextContent(
      '挑戰失敗。答案：貓 maau1、交 gaau1、搞 gaau2、狗 gau2。',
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

  // A stray press, as the button is beside 提示, would end the day's ladder
  it.each([
    [
      '繼續玩',
      () => user.click(screen.getByRole('button', { name: '繼續玩' })),
    ],
    ['Escape', () => user.keyboard('{Escape}')],
    // As the dialog opens on the answer that loses nothing
    ['Enter pressed again', () => user.keyboard('{Enter}')],
  ])(
    'should ask before 睇答案 ends the ladder, and go on with %s',
    async (_, goOn) => {
      render(<JyutpingLadder />);
      await screen.findByRole('textbox');
      await add('交');
      const rows = getRows();
      const button = screen.getByRole('button', { name: '睇答案' });

      button.focus();
      await user.keyboard('{Enter}');
      expect(
        screen.getByRole('dialog', { name: '真係要睇答案？' }),
      ).toHaveAccessibleDescription('睇咗答案，呢題就會結束，唔可以再玩落去。');
      expect(screen.queryByText('挑戰失敗')).not.toBeInTheDocument();

      await goOn();

      await waitFor(() =>
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
      );
      expect(getRows()).toEqual(rows);
      expect(getField()).toBeInTheDocument();
      expect(button).toHaveFocus();
    },
  );

  // The dialog can open with its own 睇答案 right under the pointer
  it('should not take a double press of 睇答案 as meaning it', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    await user.click(screen.getByRole('button', { name: '睇答案' }));
    const dialog = screen.getByRole('dialog', { name: '真係要睇答案？' });

    fireEvent.click(within(dialog).getByRole('button', { name: '睇答案' }), {
      detail: 2,
    });

    expect(dialog).toBeInTheDocument();
    expect(screen.queryByText('挑戰失敗')).not.toBeInTheDocument();
  });

  it('should move the focus to the answer after 睇答案', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');

    await giveUp();

    expect(screen.getByText('挑戰失敗')).toHaveFocus();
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

    await giveUp();

    expect(screen.queryByRole('timer')).not.toBeInTheDocument();
    expect(screen.queryByText(/時間/)).not.toBeInTheDocument();
  });

  it('should start the clock again for the next day', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    wait(83_000);
    await giveUp();

    await startNextDay();

    expect(getClock()).toHaveTextContent('0:00');
  });

  describe('rung audio', () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('should play start, step, and target syllables without triggering go-back', async () => {
      const audio = mockAudio();
      render(<JyutpingLadder />);
      await screen.findByRole('textbox');
      await add('交');

      await user.click(
        screen.getByRole('button', { name: '聽「貓」maau1 讀音' }),
      );
      await user.click(
        screen.getByRole('button', { name: '聽「交」gaau1 讀音' }),
      );
      await user.click(
        screen.getByRole('button', { name: '聽「狗」gau2 讀音' }),
      );

      expect(audio.getPlayed()).toEqual(['maau1', 'gaau1', 'gau2']);
      // Pressing the start rung's audio button did not undo 交
      expect(getRows()).toHaveLength(4);
    });
  });
});
