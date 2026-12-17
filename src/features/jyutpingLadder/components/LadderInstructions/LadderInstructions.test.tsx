import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { findChange } from '@/features/jyutping/lib/syllableParts';
import { act, render, screen, within } from '@/testing/test-utils';
import { EXAMPLES, LadderInstructions } from './LadderInstructions';

const seenKey = 'jyutping-ladder:instructions-seen';

// The device's reduce motion setting, which jsdom does not have
const setReduceMotion = (isReduced: boolean) => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: isReduced && query === '(prefers-reduced-motion: reduce)',
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
};

let user: ReturnType<typeof userEvent.setup>;

// Moves the demo's clock on, a little at a time, as each frame of the demo
// sets its timer only once it shows
const wait = async (time: number) => {
  for (let passed = 0; passed < time; passed += 50) {
    await act(() => vi.advanceTimersByTime(50));
  }
};

beforeEach(() => {
  user = userEvent.setup();
  setReduceMotion(false);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

const getDialog = () => screen.getByRole('dialog', { name: '玩法' });

const getDemo = () => within(getDialog()).getByRole('figure', { name: '示範' });

// The rows of the demo's ladder, each as its text
const getDemoRows = () =>
  within(getDemo())
    .getAllByRole('listitem', { hidden: true })
    .map((row) => row.textContent);

// The parts each row of the demo marks
const getDemoMarks = () =>
  within(getDemo())
    .getAllByRole('listitem', { hidden: true })
    .map((row) =>
      [...row.querySelectorAll('mark')].map((mark) => mark.textContent),
    );

describe('LadderInstructions', () => {
  it('should open by itself on a first visit', () => {
    render(<LadderInstructions />);

    expect(getDialog()).toHaveAccessibleDescription(
      '由起點行到終點。每一步打一個中文字，佢嘅粵拼同上一個字只可以差一樣：聲母、韻母或者聲調。',
    );
  });

  it('should not open by itself once seen', () => {
    localStorage.setItem(seenKey, '1');
    render(<LadderInstructions />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('should be seen once closed with 開始玩, and open again with 點樣玩', async () => {
    const { unmount } = render(<LadderInstructions />);

    await user.click(
      within(getDialog()).getByRole('button', { name: '開始玩' }),
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(localStorage.getItem(seenKey)).toBe('1');
    unmount();
    render(<LadderInstructions />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '點樣玩' }));
    expect(getDialog()).toBeInTheDocument();
  });

  it('should be seen once closed any way, such as with Escape', async () => {
    render(<LadderInstructions />);

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(localStorage.getItem(seenKey)).toBe('1');
  });

  it('should show what each part changes, with no initial too, and what is too far', () => {
    render(<LadderInstructions />);

    const examples = within(getDialog()).getByRole('list', { name: '例子' });
    expect(
      within(examples)
        .getAllByRole('listitem')
        .map((row) => row.textContent),
    ).toEqual([
      '聲母貓 maau1→膠 gaau1',
      '韻母搞 gaau2→狗 gau2',
      '聲調膠 gaau1→搞 gaau2',
      '聲母鴉 aa1→蝦 haa1冇聲母都計',
      '唔得貓 maau1→搞 gaau2差咗兩樣',
    ]);
    // Each marks the parts that differ
    expect(
      within(examples)
        .getAllByRole('listitem')
        .map((row) =>
          [...row.querySelectorAll('mark')].map((mark) => mark.textContent),
        ),
    ).toEqual([
      ['m', 'g'],
      ['aau', 'au'],
      ['1', '2'],
      ['h'],
      ['m', '1', 'g', '2'],
    ]);
  });

  // Whoever would close a wall of text sees the game played first
  it('should show the demo above the examples, under their own heading', () => {
    render(<LadderInstructions />);

    const heading = within(getDialog()).getByRole('heading', { name: '例子' });
    const examples = within(getDialog()).getByRole('list', { name: '例子' });
    const { DOCUMENT_POSITION_FOLLOWING } = Node;
    expect(getDemo().compareDocumentPosition(heading)).toBe(
      DOCUMENT_POSITION_FOLLOWING,
    );
    expect(heading.compareDocumentPosition(examples)).toBe(
      DOCUMENT_POSITION_FOLLOWING,
    );
  });

  // A wrong example would teach a wrong rule
  it.each(EXAMPLES)(
    'should change $part from $from.syllable to $to.syllable',
    ({ part, from, to }) => {
      expect(findChange(from.syllable, to.syllable)?.part).toBe(
        part ?? undefined,
      );
    },
  );

  it('should play a ladder, a character at a time, marking what each step changes', async () => {
    // Only the demo's timers, which the dialog does not wait on
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    render(<LadderInstructions />);
    expect(getDemoRows()).toEqual([
      '貓maau1起點',
      '下一步',
      '狗gau2終點・最少 3 步',
    ]);

    // The box asks for a character, as the board's does, until 膠 is typed in,
    // then added
    expect(within(getDemo()).getByText('打一個中文字')).toBeInTheDocument();
    await wait(1000);
    expect(within(getDemo()).getByText('膠')).toBeInTheDocument();
    expect(
      within(getDemo()).queryByText('打一個中文字'),
    ).not.toBeInTheDocument();
    expect(getDemoRows()).toHaveLength(3);
    await wait(1000);
    expect(getDemoRows()).toEqual([
      '貓maau1起點',
      '膠gaau1聲母 m → g',
      '下一步',
      '狗gau2終點・最少 3 步',
    ]);
    expect(getDemoMarks()[1]).toEqual(['g']);

    // Then 搞, one part from 狗, which the game adds to end the ladder
    await wait(2600);
    expect(getDemoMarks()[2]).toEqual(['2']);
    await wait(1000);
    expect(getDemoRows()).toEqual([
      '貓maau1起點',
      '膠gaau1聲母 m → g',
      '搞gaau2聲調 1 → 2',
      '狗gau2韻母 aau → au',
    ]);
    expect(getDemoMarks()[3]).toEqual(['au']);
    expect(getDemo()).toHaveTextContent('最後一步自動完成！');

    // And again from the start
    await wait(4000);
    expect(getDemoRows()).toHaveLength(3);
  });

  // Only a picture of the board, so nothing in it seems to be pressed
  it('should show 加入 reacting to neither hover nor clicks', () => {
    render(<LadderInstructions />);

    const add = within(getDemo()).getByText('加入');
    expect(add.className).not.toMatch(/(hover|active|focus-visible):/);
    expect(add.closest('[aria-hidden]')).toHaveClass('pointer-events-none');
  });

  it('should tell screen readers the whole demo, which only shows', () => {
    render(<LadderInstructions />);

    expect(within(getDemo()).queryAllByRole('listitem')).toEqual([]);
    expect(getDemo()).toHaveTextContent(
      '由貓 maau1 行到狗 gau2：打膠 gaau1，改聲母；再打搞 gaau2，改聲調。搞同狗只差韻母，遊戲自動加埋狗，完成。',
    );
  });

  it('should show the whole ladder at once with reduce motion', async () => {
    // Only the demo's timers, which the dialog does not wait on
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    setReduceMotion(true);
    render(<LadderInstructions />);

    expect(getDemoRows()).toHaveLength(4);
    await wait(10_000);
    expect(getDemoRows()).toHaveLength(4);
  });

  it('should still close where storage is full', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Full');
    });
    render(<LadderInstructions />);

    await user.click(
      within(getDialog()).getByRole('button', { name: '開始玩' }),
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('should not open by itself where storage is blocked, but still with 點樣玩', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('Blocked');
    });
    render(<LadderInstructions />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '點樣玩' }));

    expect(getDialog()).toBeInTheDocument();
  });
});
