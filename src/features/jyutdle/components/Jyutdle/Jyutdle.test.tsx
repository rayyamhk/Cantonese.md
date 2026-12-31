import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { describeDate } from '@/features/games/lib/dailySchedule';
import type { JyutdleSchedule } from '@/features/jyutdle/lib/jyutdleSchedule';
import type { SyllableDictionary } from '@/features/jyutping/lib/syllables';
import { addresses, dataAddresses } from '@/lib/addresses';
import { addDays, getDay } from '@/lib/hongKongDay';
import { getAssistKeyboard } from '@/testing/assistKeyboard';
import { mockVoice } from '@/testing/mocks/voice';
import { act, fireEvent, render, screen, within } from '@/testing/test-utils';
import { Jyutdle } from './Jyutdle';

const sampleSyllables: SyllableDictionary = {
  caan1: { shown: '餐', characters: '餐' },
  saan1: { shown: '山', characters: '山' },
  saan2: { shown: '散', characters: '散' },
  caan4: { shown: '殘', characters: '殘' },
  zou2: { shown: '早', characters: '早' },
};

const today = getDay(Date.now());
const tomorrow = addDays(today, 1);
const sampleSchedule: JyutdleSchedule = {
  [today]: '餐 caan1',
  [tomorrow]: '早 zou2',
};

const mockFetchData = (
  overrides?: Partial<Record<string, () => Promise<Response>>>,
) => {
  vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
    const url = typeof input === 'string' ? input : String(input);
    if (overrides?.[url]) {
      return overrides[url]();
    }
    if (url === dataAddresses.syllables) {
      return Promise.resolve(
        new Response(JSON.stringify(sampleSyllables), { status: 200 }),
      );
    }
    if (url === dataAddresses.jyutdleSchedule) {
      return Promise.resolve(
        new Response(JSON.stringify(sampleSchedule), { status: 200 }),
      );
    }
    return Promise.resolve(new Response('Not found', { status: 404 }));
  });
};

beforeEach(() => {
  localStorage.clear();
  mockFetchData();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('Jyutdle', () => {
  it('should render the daily board, keyboard tone anchors, and nudge when tapping q', async () => {
    const user = userEvent.setup();
    render(<Jyutdle />);

    expect(
      await screen.findByRole('group', { name: /Jyutdle 拼字格，共 5 格/ }),
    ).toBeVisible();
    for (const letter of ['q', 'r', 'v', 'x']) {
      expect(screen.getByRole('button', { name: letter })).toBeEnabled();
    }
    expect(
      screen.getByRole('button', { name: '第 1 聲（詩，陰調）' }),
    ).toBeEnabled();
    expect(
      screen.getByRole('button', { name: '第 6 聲（事，陽調）' }),
    ).toBeEnabled();

    await user.click(screen.getByRole('button', { name: 'q' }));
    expect(screen.getByRole('status')).toHaveTextContent(
      '粵拼冇 q，試下用 c 或者 k。',
    );
  });

  it('should play via keyboard, colour the tone keys, win, and persist across reload', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Jyutdle />);

    await screen.findByRole('group', { name: /Jyutdle 拼字格/ });

    // Submit a wrong guess
    await user.keyboard('caan4{Enter}');
    expect(
      screen.getByRole('button', {
        name: '第 4 聲（時，陽調，唔係呢組聲調）',
      }),
    ).toBeVisible();
    // Untried tones in the eliminated yang group are also marked absent; yin tones stay uncolored
    expect(
      screen.getByRole('button', {
        name: '第 5 聲（市，陽調，唔係呢組聲調）',
      }),
    ).toBeVisible();
    expect(
      screen.getByRole('button', {
        name: '第 6 聲（事，陽調，唔係呢組聲調）',
      }),
    ).toBeVisible();
    expect(
      screen.getByRole('button', { name: '第 1 聲（詩，陰調）' }),
    ).toBeVisible();

    // Reload mid-game preserves guess 1
    unmount();
    render(<Jyutdle />);
    await screen.findByRole('group', { name: /Jyutdle 拼字格/ });
    expect(
      screen.getByRole('button', {
        name: '第 4 聲（時，陽調，唔係呢組聲調）',
      }),
    ).toBeVisible();

    // Guess exact target caan1 to win
    await user.keyboard('caan1{Enter}');
    expect(screen.getByText('估中咗！用咗 2 次')).toBeVisible();
    expect(
      within(screen.getByRole('group', { name: '第 1 次估' })).getByText('殘'),
    ).toBeVisible();
    expect(
      within(screen.getByRole('group', { name: '第 2 次估' })).getByText('餐'),
    ).toBeVisible();
    expect(screen.getAllByText('餐')).toHaveLength(2);
  });

  it('should show two-stage live character preview and digraph underlines while typing', async () => {
    const user = userEvent.setup();
    const { container } = render(<Jyutdle />);

    await screen.findByRole('group', { name: /Jyutdle 拼字格/ });

    // No digraph underlines on empty board
    expect(container.querySelectorAll('[data-digraph]')).toHaveLength(0);

    // Typing caan shows live digraph underline for 'aa' and stage-1 tone preview chips
    await user.keyboard('caan');
    expect(container.querySelectorAll('[data-digraph]')).toHaveLength(2);
    expect(screen.getByRole('button', { name: '選第 1 聲：餐' })).toBeVisible();
    expect(screen.getByRole('button', { name: '選第 4 聲：殘' })).toBeVisible();

    // Tapping a preview tone chip enters that tone and switches to stage-2 preview
    await user.click(screen.getByRole('button', { name: '選第 4 聲：殘' }));
    expect(screen.getByLabelText('拼字預覽：殘 caan4')).toBeVisible();
  });

  it('should pre-fill a starter word before guess 1 and hide the button after submitting', async () => {
    const user = userEvent.setup();
    render(<Jyutdle />);

    await screen.findByRole('group', { name: /Jyutdle 拼字格/ });

    const starterBtn = screen.getByRole('button', {
      name: '唔知點開波？試個起手字',
    });
    await user.click(starterBtn);

    // Pre-fills 'saan1' (山), never today's target 'caan1'
    expect(screen.getByLabelText('拼字預覽：山 saan1')).toBeVisible();

    // Submitting guess 1 hides the starter button
    await user.keyboard('{Enter}');
    expect(
      screen.queryByRole('button', { name: '唔知點開波？試個起手字' }),
    ).not.toBeInTheDocument();
  });

  it('should announce guess evaluation, and expose tiles and preview by role and name', async () => {
    const user = userEvent.setup();
    render(<Jyutdle />);

    await screen.findByRole('group', { name: /Jyutdle 拼字格/ });

    // Opening the page must not move focus
    expect(document.body).toHaveFocus();

    // Full-syllable preview is exposed by role and accessible name
    await user.keyboard('saan2');
    expect(
      screen.getByRole('img', { name: '拼字預覽：散 saan2' }),
    ).toBeVisible();

    // Submitting a non-ending guess announces how each letter and tone did
    await user.keyboard('{Enter}');
    expect(screen.getByRole('status')).toHaveTextContent(
      'saan2：s，唔喺入面；a，啱位；a，啱位；n，啱位；第 2 聲（陰調），同組聲調。',
    );

    // Rows can be told apart and each submitted tile and guess character is exposed
    const row1 = screen.getByRole('group', { name: '第 1 次估' });
    expect(within(row1).getByText('散')).toBeVisible();
    expect(
      within(row1).getByRole('img', { name: 's，唔喺入面' }),
    ).toBeVisible();
    expect(within(row1).getAllByRole('img', { name: 'a，啱位' })).toHaveLength(
      2,
    );
    expect(
      within(row1).getByRole('img', { name: '第 2 聲（陰調），同組聲調' }),
    ).toBeVisible();
  });

  it('should move focus to the new board after 即刻玩 and let physical typing work right away', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date(`${today}T23:59:59+08:00`));
    const user = userEvent.setup();
    render(<Jyutdle />);

    await screen.findByRole('group', { name: /Jyutdle 拼字格/ });
    await user.keyboard('caan1{Enter}');
    expect(screen.getByText('估中咗！用咗 1 次')).toBeVisible();

    // Cross Hong Kong midnight
    vi.setSystemTime(new Date(`${tomorrow}T00:00:01+08:00`));
    const nextButton = await screen.findByRole('button', {
      name: '即刻玩',
    });
    await user.click(nextButton);

    const newBoard = screen.getByRole('group', {
      name: /Jyutdle 拼字格，共 4 格/,
    });
    expect(newBoard).toHaveFocus();

    // Physical keyboard works immediately after 即刻玩
    await user.keyboard('zou2{Enter}');
    expect(screen.getByText('估中咗！用咗 1 次')).toBeVisible();
    vi.useRealTimers();
  });

  it('should move focus to the result heading when 即刻玩 opens an already-finished day', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date(`${today}T23:59:59+08:00`));
    const user = userEvent.setup();
    render(<Jyutdle />);

    await screen.findByRole('group', { name: /Jyutdle 拼字格/ });
    await user.keyboard('caan1{Enter}');
    expect(screen.getByText('估中咗！用咗 1 次')).toBeVisible();

    // Pre-save tomorrow's puzzle as already won (e.g. played in another tab)
    localStorage.setItem(
      'jyutdle:daily',
      JSON.stringify({ day: tomorrow, target: '早 zou2', guesses: ['zou2'] }),
    );

    vi.setSystemTime(new Date(`${tomorrow}T00:00:01+08:00`));
    const nextButton = await screen.findByRole('button', {
      name: '即刻玩',
    });
    await user.click(nextButton);

    expect(screen.getByText('估中咗！用咗 1 次')).toHaveFocus();
    vi.useRealTimers();
  });

  it('should throw confetti when winning, but not when reloading a game already won', async () => {
    const user = userEvent.setup();
    const { container, unmount } = render(<Jyutdle />);

    await screen.findByRole('group', { name: /Jyutdle 拼字格/ });
    await user.keyboard('caan1{Enter}');
    expect(container.querySelector('[data-confetti="true"]')).not.toBeNull();

    // Reloading the already-won puzzle must not replay confetti
    unmount();
    const reloaded = render(<Jyutdle />);
    expect(await reloaded.findByText('估中咗！用咗 1 次')).toBeVisible();
    expect(
      reloaded.container.querySelector('[data-confetti="true"]'),
    ).toBeNull();
  });

  it('should show the end that a second tab kept, without confetti or saying anything', async () => {
    const user = userEvent.setup();
    const { container } = render(<Jyutdle />);
    await screen.findByRole('group', { name: /Jyutdle 拼字格/ });
    await user.keyboard('ca');

    const key = 'jyutdle:daily';
    const kept = JSON.stringify({
      day: today,
      target: '餐 caan1',
      guesses: ['caan1'],
    });
    localStorage.setItem(key, kept);
    act(() => {
      dispatchEvent(new StorageEvent('storage', { key, newValue: kept }));
    });

    expect(screen.getByText('估中咗！用咗 1 次')).toBeVisible();
    expect(container.querySelector('[data-confetti="true"]')).toBeNull();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('should move focus to the board on physical typing or backspace, but not on modifier keys, inputs, or dialogs', async () => {
    const user = userEvent.setup();
    const onOutsideClick = vi.fn();
    render(
      <div>
        <button type="button" onClick={onOutsideClick}>
          外部按鈕
        </button>
        <input aria-label="搜尋" />
        <div role="dialog">
          <button type="button">對話框按鈕</button>
        </div>
        <Jyutdle />
      </div>,
    );

    const board = await screen.findByRole('group', {
      name: /Jyutdle 拼字格/,
    });
    const outsideButton = screen.getByRole('button', { name: '外部按鈕' });
    const searchInput = screen.getByRole('textbox', { name: '搜尋' });
    const dialogButton = screen.getByRole('button', { name: '對話框按鈕' });

    // Modifier keys do not move focus away from a focused button
    outsideButton.focus();
    await user.keyboard('{Control>}c{/Control}');
    await user.keyboard('{Alt>}a{/Alt}');
    await user.keyboard('{Meta>}a{/Meta}');
    expect(outsideButton).toHaveFocus();

    // Typing inside a form field does not move focus
    searchInput.focus();
    await user.keyboard('ca');
    expect(searchInput).toHaveFocus();

    // Typing inside a dialog does not move focus
    dialogButton.focus();
    await user.keyboard('ca');
    expect(dialogButton).toHaveFocus();

    // Physical typing from a focused button moves focus to the board, so Enter submits
    outsideButton.focus();
    await user.keyboard('saan1');
    expect(board).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onOutsideClick).not.toHaveBeenCalled();
    expect(
      screen.getByRole('button', { name: '第 1 聲（詩，陰調，聲調啱）' }),
    ).toBeVisible();

    // With draft holding letters, Enter on a focused button still activates that button
    await user.keyboard('ca');
    outsideButton.focus();
    await user.keyboard('{Enter}');
    expect(onOutsideClick).toHaveBeenCalledTimes(1);

    // Backspace from a focused button moves focus to the board
    outsideButton.focus();
    await user.keyboard('{Backspace}');
    expect(board).toHaveFocus();
  });

  it('should hide the dev bar outside development', async () => {
    render(<Jyutdle />);
    await screen.findByRole('group', { name: /Jyutdle 拼字格/ });

    expect(screen.queryByText(/^開發模式/)).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: '重玩' }),
    ).not.toBeInTheDocument();
  });

  it('should show the answer and clear saved guesses on replay in development', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    const user = userEvent.setup();
    render(<Jyutdle />);

    await screen.findByRole('group', { name: /Jyutdle 拼字格/ });
    expect(screen.getByText('開發模式・答案：餐 caan1')).toBeVisible();

    await user.keyboard('caan1{Enter}');
    expect(screen.getByText('估中咗！用咗 1 次')).toBeVisible();
    expect(localStorage.getItem('jyutdle:daily')).not.toBeNull();

    await user.click(screen.getByRole('button', { name: '重玩' }));

    expect(localStorage.getItem('jyutdle:daily')).toBeNull();
    expect(screen.queryByText('估中咗！用咗 1 次')).not.toBeInTheDocument();
    expect(screen.getByRole('group', { name: /Jyutdle 拼字格/ })).toHaveFocus();

    // Physical keyboard works right after replay
    await user.keyboard('saan1{Enter}');
    expect(
      screen.getByRole('button', { name: '第 1 聲（詩，陰調，聲調啱）' }),
    ).toBeVisible();
  });

  it('should nudge on digits, IME composing, and invalid printable keys, while ignoring navigation keys', async () => {
    const user = userEvent.setup();
    render(<Jyutdle />);

    await screen.findByRole('group', { name: /Jyutdle 拼字格/ });

    // Digits reach the rules, which explain that 7 is no Jyutping tone
    await user.keyboard('7');
    expect(screen.getByRole('status')).toHaveTextContent(
      '粵拼只有 1–6 聲，第 7 聲（陰入）寫做 1。',
    );

    // Other printable non-space keys explain valid Jyutping characters
    await user.keyboard('-');
    expect(screen.getByRole('status')).toHaveTextContent(
      '只可以打英文字母（a–z）同聲調（1–6）。',
    );

    // IME composing / Process keys prompt to switch to English input
    fireEvent.keyDown(window, { key: 'Process' });
    expect(screen.getByRole('status')).toHaveTextContent(
      '要先轉做英文輸入法。',
    );

    await user.keyboard('c');
    expect(screen.getByRole('status')).toHaveTextContent('');

    fireEvent.keyDown(window, { key: 'a', isComposing: true });
    expect(screen.getByRole('status')).toHaveTextContent(
      '要先轉做英文輸入法。',
    );

    // Clear message, then verify navigation/control keys stay silent
    await user.keyboard('a');
    expect(screen.getByRole('status')).toHaveTextContent('');
    for (const key of [
      ' ',
      'Escape',
      'Tab',
      'ArrowDown',
      'Shift',
      'CapsLock',
    ]) {
      fireEvent.keyDown(window, { key });
    }
    expect(screen.getByRole('status')).toHaveTextContent('');
  });

  it('should leave an empty draft as it is on ⌫ of 輔助鍵盤', async () => {
    const user = userEvent.setup();
    render(<Jyutdle />);

    await screen.findByRole('group', { name: /Jyutdle 拼字格/ });
    await user.click(screen.getByRole('button', { name: '輔助鍵盤' }));
    await user.click(screen.getByRole('button', { name: '刪除' }));

    expect(screen.getByRole('status')).toHaveTextContent('');
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：聲母' }),
    ).toBeVisible();
    await user.click(screen.getByRole('button', { name: '聲母 s' }));
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：韻母' }),
    ).toBeVisible();
  });

  it('should toggle 輔助鍵盤 while keeping the draft, play with assist keys, not offer a piece too long, and keep it on after a reload', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Jyutdle />);

    await screen.findByRole('group', { name: /Jyutdle 拼字格/ });

    // Switch starts off with the QWERTY keyboard shown
    const toggle = screen.getByRole('button', { name: '輔助鍵盤' });
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('group', { name: '粵拼鍵盤' })).toBeVisible();

    // Type part of a guess, then switch to 輔助鍵盤 — draft stays and step follows
    await user.keyboard('saa');
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：韻母' }),
    ).toBeVisible();
    expect(
      screen.getByRole('button', { name: '韻尾 ng（aang）' }),
    ).toBeVisible();

    // A piece too long for the remaining 1 letter slot is not offered, while
    // one that fits is
    const longCoda = screen.getByRole('button', { name: '韻尾 ng（aang）' });
    expect(longCoda).toBeDisabled();
    expect(screen.getByRole('button', { name: '韻尾 n（aan）' })).toBeEnabled();
    await user.click(longCoda);
    // Draft is unchanged, so step stays on codas of aa
    expect(screen.getByRole('button', { name: '韻尾 n（aan）' })).toBeVisible();

    // Turning the switch off and back on keeps the draft
    await user.click(toggle);
    expect(screen.getByRole('group', { name: '粵拼鍵盤' })).toBeVisible();
    await user.click(toggle);
    expect(screen.getByRole('button', { name: '韻尾 n（aan）' })).toBeVisible();

    // Clear with piece-level ⌫ (aa, then s) and type a full guess (saan1) with assist keyboard alone
    await user.click(screen.getByRole('button', { name: '刪除' }));
    expect(screen.getByRole('button', { name: '韻母 aa' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: '刪除' }));
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：聲母' }),
    ).toBeVisible();

    await user.click(screen.getByRole('button', { name: '聲母 s' }));
    await user.click(screen.getByRole('button', { name: '韻母 aa' }));
    await user.click(screen.getByRole('button', { name: '韻尾 n（aan）' }));
    await user.click(
      screen.getByRole('button', { name: '第 1 聲（詩，陰調）' }),
    );
    await user.click(screen.getByRole('button', { name: '提交' }));

    // Guess was accepted; s is now ruled out on the assist keyboard
    expect(
      within(screen.getByRole('group', { name: '第 1 次估' })).getByText('山'),
    ).toBeVisible();
    expect(
      screen.getByRole('button', { name: '聲母 s（唔喺入面）' }),
    ).toBeVisible();

    // The switch is kept: after a reload it is as the reader left it
    unmount();
    render(<Jyutdle />);
    await screen.findByRole('group', { name: /Jyutdle 拼字格/ });
    expect(screen.getByRole('button', { name: '輔助鍵盤' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(getAssistKeyboard()).toBeVisible();
  });

  it('should start with 輔助鍵盤 on once the reader turned it on in another game', async () => {
    localStorage.setItem('jyutping:assist-keyboard', '1');
    render(<Jyutdle />);
    await screen.findByRole('group', { name: /Jyutdle 拼字格/ });

    expect(screen.getByRole('button', { name: '輔助鍵盤' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(getAssistKeyboard()).toBeVisible();
  });

  it('should not say in the share text that a guess was submitted while 輔助鍵盤 was on, even after turning it off and reloading', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Jyutdle />);

    await screen.findByRole('group', { name: /Jyutdle 拼字格/ });

    // Turn switch on, submit guess 1 via physical Enter, then turn it off
    const toggle = screen.getByRole('button', { name: '輔助鍵盤' });
    await user.click(toggle);
    await user.keyboard('saan1{Enter}');
    expect(
      within(screen.getByRole('group', { name: '第 1 次估' })).getByText('山'),
    ).toBeVisible();
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-pressed', 'false');

    // Reload mid-game: switch is off
    unmount();
    render(<Jyutdle />);
    await screen.findByRole('group', { name: /Jyutdle 拼字格/ });
    expect(screen.getByRole('button', { name: '輔助鍵盤' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );

    // Finish the game with switch off
    await user.keyboard('caan1{Enter}');
    expect(screen.getByText('估中咗！用咗 2 次')).toBeVisible();

    await user.click(screen.getByRole('button', { name: '分享成績' }));
    const shared = await navigator.clipboard.readText();
    expect(shared).toBe(
      [
        '粵拼Jyutdle | Cantonese.md',
        `${describeDate(today)}・2/6`,
        '⬜🟩🟩🟩🟩',
        '🟩🟩🟩🟩🟩',
        addresses.jyutdle.shareUrl,
      ].join('\n'),
    );
  });

  it('should not say in the share text that a guess was submitted with 輔助鍵盤 still on after a reload', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Jyutdle />);
    await screen.findByRole('group', { name: /Jyutdle 拼字格/ });

    // Turned on, but no guess submitted before the reload
    await user.click(screen.getByRole('button', { name: '輔助鍵盤' }));
    unmount();
    render(<Jyutdle />);
    await screen.findByRole('group', { name: /Jyutdle 拼字格/ });
    expect(screen.getByRole('button', { name: '輔助鍵盤' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await user.keyboard('caan1{Enter}');
    expect(screen.getByText('估中咗！用咗 1 次')).toBeVisible();

    await user.click(screen.getByRole('button', { name: '分享成績' }));
    const shared = await navigator.clipboard.readText();
    expect(shared).toBe(
      [
        '粵拼Jyutdle | Cantonese.md',
        `${describeDate(today)}・1/6`,
        '🟩🟩🟩🟩🟩',
        addresses.jyutdle.shareUrl,
      ].join('\n'),
    );
  });

  it('should not mark the share text when every guess is submitted with 輔助鍵盤 off, even if toggled between guesses', async () => {
    const user = userEvent.setup();
    render(<Jyutdle />);

    await screen.findByRole('group', { name: /Jyutdle 拼字格/ });

    // Turn switch on and back off without submitting
    const toggle = screen.getByRole('button', { name: '輔助鍵盤' });
    await user.click(toggle);
    await user.click(toggle);
    await user.keyboard('saan1{Enter}');

    // Toggle on and off again between guesses
    await user.click(toggle);
    await user.click(toggle);
    await user.keyboard('caan1{Enter}');

    expect(screen.getByText('估中咗！用咗 2 次')).toBeVisible();
    await user.click(screen.getByRole('button', { name: '分享成績' }));
    const shared = await navigator.clipboard.readText();
    expect(shared).toContain('・2/6');
    expect(shared).not.toContain('輔助');
    expect(screen.getByRole('status')).toHaveTextContent('已複製');
  });

  it('should show the guess character on the left and a playable audio button on the right of each submitted row', async () => {
    const voice = mockVoice();
    const user = userEvent.setup();
    render(<Jyutdle />);

    await screen.findByRole('group', { name: /Jyutdle 拼字格/ });
    await user.keyboard('saan1{Enter}');

    const row1 = screen.getByRole('group', { name: '第 1 次估' });
    const character = within(row1).getByText('山');
    const firstTile = within(row1).getAllByRole('img')[0]!;
    const listen = within(row1).getByRole('button', {
      name: '聽「山」saan1 讀音',
    });

    expect(character.compareDocumentPosition(firstTile)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(firstTile.compareDocumentPosition(listen)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );

    await user.click(listen);
    expect(voice.getSaid()).toEqual(['saan1']);
  });
});
