import { useImperativeHandle, useRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { mockLiveSite } from '@/testing/mocks/liveSite';
import { act, render, screen } from '@/testing/test-utils';
import {
  DailyGame,
  type DailyGameBoardProps,
  type DailyGameDefinition,
} from './DailyGame';

// A game of counting up to the day's target, which is over once it gets there
type Counting = { day: string; count: number; target: number };
type Prepared = { word: string };
type Schedule = Record<string, number>;
// The note is on the board, but never kept
type CountingState = { counting: Counting; note: string };
type CountingAction = 'add' | 'note' | 'clear';
type CountingTarget = 'count' | 'end';

const isOver = ({ count, target }: Counting) => count >= target;

const CountingBoard = ({
  board: { counting, note },
  prepared,
  act: play,
  focusRef,
  wasOver,
  startedAt,
  end,
  devBar,
}: DailyGameBoardProps<
  Prepared,
  CountingState,
  CountingAction,
  CountingTarget
>) => {
  const countRef = useRef<HTMLParagraphElement>(null);
  const endRef = useRef<HTMLParagraphElement>(null);
  useImperativeHandle(
    focusRef,
    () => (target) => (target === 'end' ? endRef : countRef).current,
    [],
  );
  return (
    <div>
      <p ref={countRef} tabIndex={-1}>{`${prepared.word} ${counting.count}`}</p>
      <p>{`筆記：${note}`}</p>
      <p>{`開始：${startedAt}`}</p>
      {isOver(counting) ? (
        <p ref={endRef} tabIndex={-1}>
          {wasOver ? '之前數完' : '啱啱數完'}
        </p>
      ) : (
        <>
          <button onClick={() => play('add')}>加一</button>
          <button
            onClick={() => {
              play('add');
              play('add');
            }}
          >
            加兩次
          </button>
          <button onClick={() => play('note')}>寫低</button>
          <button onClick={() => play('clear')}>抹咗佢</button>
        </>
      )}
      {end}
      {devBar}
    </div>
  );
};

const createGame = (
  saves: 'everyMove' | 'onceOver',
): DailyGameDefinition<
  Counting,
  Prepared,
  Schedule,
  CountingState,
  CountingAction,
  CountingTarget
> => ({
  id: 'counting',
  saves,
  scheduleAddress: '/api/counting-schedule.json',
  prepare: () => ({ word: '數到' }),
  open: (schedule, day) =>
    schedule[day] === undefined
      ? undefined
      : { day, count: 0, target: schedule[day] },
  isOver,
  startBoard: (counting) => ({ counting, note: '' }),
  gameOf: ({ counting }) => counting,
  firstFocus: (counting) => (isOver(counting) ? 'end' : 'count'),
  play: (board, action, { prepared, time }) => {
    if (action === 'note') {
      return { board: { ...board, note: `${board.note}記` } };
    }
    if (action === 'clear') {
      return {
        board: { ...board, note: '' },
        announcement: '',
        focus: 'count',
      };
    }
    const counting = { ...board.counting, count: board.counting.count + 1 };
    const announcement = `${prepared.word} ${counting.count}`;
    return isOver(counting)
      ? {
          board: { counting, note: '' },
          announcement: `${announcement}，用咗 ${time} 毫秒`,
          focus: 'end',
        }
      : { board: { ...board, counting }, announcement };
  },
  serialize: ({ count }) => ({ count }),
  restore: ({ count }, fresh) =>
    typeof count === 'number' ? { ...fresh, count } : undefined,
  describe: ({ day, target }) => `${day}・數到 ${target}`,
  announceNewDay: ({ target }) => `新一日，數到 ${target}`,
  announceReplay: ({ target }) => `再嚟，數到 ${target}`,
  shareText: ({ day, count }) => `${day} 數到 ${count}`,
  nextDayMessage: '今日嘅數出咗喇！',
  missingMessage: '搵唔到今日嘅數。',
  devHint: ({ count, target }) =>
    count < target ? `開發模式・仲差 ${target - count}` : undefined,
  Board: CountingBoard,
});

const files: Record<string, unknown> = {
  '/api/syllables.json': {},
  '/api/counting-schedule.json': { '2026-12-11': 2, '2026-12-12': 3 },
};

type Reply = 'loaded' | 'failed' | 'loading';

const setReply = (reply: Reply) => {
  globalThis.fetch = vi.fn<typeof fetch>().mockImplementation((input) => {
    const url = String(input);
    if (reply === 'loading') return new Promise<Response>(() => {});
    return Promise.resolve(
      Response.json(files[url], { status: reply === 'loaded' ? 200 : 500 }),
    );
  });
};

let user: ReturnType<typeof userEvent.setup>;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
  vi.setSystemTime('2026-12-11T10:00:00+08:00');
  user = userEvent.setup();
  setReply('loaded');
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  localStorage.clear();
  history.replaceState(null, '', '/');
});

const press = (name: string) =>
  user.click(screen.getByRole('button', { name }));

const countUp = async (times: number) => {
  for (let index = 0; index < times; index++) {
    await press('加一');
  }
};

const getAnnouncement = () => screen.getByRole('status');
const getCountdown = () => screen.queryByText(/^下一題仲有/);
const getNextDay = () => screen.queryByRole('button', { name: '即刻玩' });
const moveTo = (time: string) =>
  act(() => vi.advanceTimersByTime(Date.parse(time) - Date.now()));
const midnight = '2026-12-12T00:00:00+08:00';

// As after a reload
const visitAgain = async (
  unmount: () => void,
  game = createGame('everyMove'),
) => {
  unmount();
  render(<DailyGame game={game} />);
  await screen.findByText(/^數到 /);
};

// As another tab of the site keeps a game: the browser tells this one
const keepInAnotherTab = (key: string, kept: string) => {
  localStorage.setItem(key, kept);
  act(() => {
    dispatchEvent(new StorageEvent('storage', { key, newValue: kept }));
  });
};

describe('DailyGame', () => {
  it('should show a placeholder until the data arrives', () => {
    setReply('loading');
    render(<DailyGame game={createGame('everyMove')} />);

    expect(document.querySelector('[data-slot=skeleton]')).toBeInTheDocument();
  });

  it('should say so when the data fails to load, and load it on 再試', async () => {
    setReply('failed');
    render(<DailyGame game={createGame('everyMove')} />);

    expect(await screen.findByRole('alert')).toHaveTextContent('載入失敗');

    setReply('loaded');
    await user.click(screen.getByRole('button', { name: '再試' }));

    expect(await screen.findByText('數到 0')).toBeInTheDocument();
  });

  it("should open the day's game with what the game made of the data, saying and focusing nothing", async () => {
    render(<DailyGame game={createGame('everyMove')} />);

    expect(await screen.findByText('數到 0')).toBeInTheDocument();
    expect(screen.getByText('2026-12-11・數到 2')).toBeInTheDocument();
    expect(document.body).toHaveFocus();
    expect(getAnnouncement()).toBeEmptyDOMElement();
    expect(getCountdown()).not.toBeInTheDocument();
  });

  it('should say so where the schedule has no game for the day', async () => {
    vi.setSystemTime('2026-12-13T10:00:00+08:00');
    render(<DailyGame game={createGame('everyMove')} />);

    expect(await screen.findByText('搵唔到今日嘅數。')).toBeInTheDocument();
  });

  it('should keep every move of a game that says so, and go on from there on a visit', async () => {
    const { unmount } = render(<DailyGame game={createGame('everyMove')} />);
    await screen.findByText('數到 0');

    await countUp(1);

    expect(localStorage.getItem('counting:daily')).toBe(
      '{"day":"2026-12-11","count":1}',
    );
    await visitAgain(unmount);
    expect(screen.getByText('數到 1')).toBeInTheDocument();
  });

  it('should keep only a game that is over where it says so, and start over on a visit before the end', async () => {
    const game = createGame('onceOver');
    const { unmount } = render(<DailyGame game={game} />);
    await screen.findByText('數到 0');

    await countUp(1);

    expect(localStorage).toHaveLength(0);
    await visitAgain(unmount, game);
    expect(screen.getByText('數到 0')).toBeInTheDocument();

    await countUp(2);

    expect(localStorage.getItem('counting:finished')).toBe(
      '{"day":"2026-12-11","count":2}',
    );
  });

  it('should say what a move says, let it stand where one says nothing, and clear it where one says so', async () => {
    render(<DailyGame game={createGame('everyMove')} />);
    await screen.findByText('數到 0');

    await press('加一');
    expect(getAnnouncement()).toHaveTextContent('數到 1');

    await press('寫低');
    expect(getAnnouncement()).toHaveTextContent('數到 1');

    await press('抹咗佢');
    expect(getAnnouncement()).toBeEmptyDOMElement();
  });

  it('should move the focus where a move says, even to what only then shows, and leave it where one says nothing', async () => {
    render(<DailyGame game={createGame('everyMove')} />);
    await screen.findByText('數到 0');

    await press('加一');
    expect(screen.getByRole('button', { name: '加一' })).toHaveFocus();

    await press('抹咗佢');
    expect(screen.getByText('數到 1')).toHaveFocus();

    await press('加一');
    expect(screen.getByText('啱啱數完')).toHaveFocus();
  });

  it('should play two moves at once on each other, and keep the last', async () => {
    render(<DailyGame game={createGame('everyMove')} />);
    await screen.findByText('數到 0');

    await press('加兩次');

    expect(screen.getByText('數到 2')).toBeInTheDocument();
    expect(localStorage.getItem('counting:daily')).toBe(
      '{"day":"2026-12-11","count":2}',
    );
  });

  it('should keep nothing of a move that changed only what is on the board', async () => {
    const write = vi.spyOn(Storage.prototype, 'setItem');
    render(<DailyGame game={createGame('everyMove')} />);
    await screen.findByText('數到 0');

    await press('寫低');

    expect(screen.getByText('筆記：記')).toBeInTheDocument();
    expect(write).not.toHaveBeenCalled();
    write.mockRestore();
  });

  it('should tell a move how long the board has been open', async () => {
    render(<DailyGame game={createGame('everyMove')} />);
    await screen.findByText('數到 0');
    expect(screen.getByText(`開始：${Date.now()}`)).toBeInTheDocument();
    await countUp(1);

    act(() => vi.advanceTimersByTime(83_000));
    await countUp(1);

    expect(getAnnouncement()).toHaveTextContent('數到 2，用咗 83000 毫秒');
  });

  it('should go on from what a second tab kept of the same day, rather than write over it', async () => {
    render(<DailyGame game={createGame('everyMove')} />);
    await screen.findByText('數到 0');
    await press('寫低');

    keepInAnotherTab('counting:daily', '{"day":"2026-12-11","count":1}');

    expect(screen.getByText('數到 1')).toBeInTheDocument();
    // A new board, without what was on the last
    expect(screen.getByText('筆記：')).toBeInTheDocument();
    expect(document.body).toHaveFocus();

    await countUp(1);

    expect(localStorage.getItem('counting:daily')).toBe(
      '{"day":"2026-12-11","count":2}',
    );
  });

  it('should show the end a second tab kept of the same day, where only a game that is over is kept', async () => {
    render(<DailyGame game={createGame('onceOver')} />);
    await screen.findByText('數到 0');

    keepInAnotherTab('counting:finished', '{"day":"2026-12-11","count":2}');

    expect(screen.getByText('數到 2')).toBeInTheDocument();
    expect(screen.getByText('之前數完')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: '加一' }),
    ).not.toBeInTheDocument();
  });

  it('should stay on its game where a second tab keeps another day', async () => {
    render(<DailyGame game={createGame('everyMove')} />);
    await screen.findByText('數到 0');

    keepInAnotherTab('counting:daily', '{"day":"2026-12-12","count":2}');

    expect(screen.getByText('數到 0')).toBeInTheDocument();
    expect(screen.getByText('2026-12-11・數到 2')).toBeInTheDocument();
  });

  it('should show the same end on a visit after it is over, and count down', async () => {
    const { unmount } = render(<DailyGame game={createGame('everyMove')} />);
    await screen.findByText('數到 0');
    await countUp(2);

    await visitAgain(unmount);

    expect(screen.getByText('數到 2')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: '分享成績' }),
    ).toBeInTheDocument();
    expect(getCountdown()).toBeInTheDocument();
    expect(screen.getByText('之前數完')).toBeInTheDocument();
    expect(getAnnouncement()).toBeEmptyDOMElement();
    expect(document.body).toHaveFocus();
  });

  it('should share the game as it ended', async () => {
    render(<DailyGame game={createGame('everyMove')} />);
    await screen.findByText('數到 0');
    await countUp(2);

    await user.click(screen.getByRole('button', { name: '分享成績' }));

    expect(await navigator.clipboard.readText()).toBe('2026-12-11 數到 2');
  });

  it("should count down to the next day's game once over, then open it with 即刻玩, saying so and focusing it", async () => {
    vi.setSystemTime('2026-12-11T22:58:57+08:00');
    render(<DailyGame game={createGame('everyMove')} />);
    await screen.findByText('數到 0');

    await countUp(2);

    expect(getCountdown()).toHaveTextContent('下一題仲有 01:01:03');
    expect(getNextDay()).not.toBeInTheDocument();

    moveTo(midnight);

    expect(getCountdown()).not.toBeInTheDocument();
    expect(screen.getByText('今日嘅數出咗喇！')).toBeInTheDocument();

    await user.click(getNextDay()!);

    // The day before stays kept, until the new day's first move replaces it
    expect(localStorage.getItem('counting:daily')).toBe(
      '{"day":"2026-12-11","count":2}',
    );
    expect(screen.getByText('數到 0')).toBeInTheDocument();
    expect(screen.getByText('2026-12-12・數到 3')).toBeInTheDocument();
    expect(getAnnouncement()).toHaveTextContent('新一日，數到 3');
    expect(screen.getByText('數到 0')).toHaveFocus();
  });

  it('should keep the game under way past midnight, and offer the new one at its end', async () => {
    render(<DailyGame game={createGame('everyMove')} />);
    await screen.findByText('數到 0');
    await countUp(1);

    moveTo(midnight);

    expect(screen.getByText('2026-12-11・數到 2')).toBeInTheDocument();
    expect(getNextDay()).not.toBeInTheDocument();

    await countUp(1);

    expect(getCountdown()).not.toBeInTheDocument();
    expect(getNextDay()).toBeInTheDocument();
  });

  it('should leave out the dev bar outside development', async () => {
    render(<DailyGame game={createGame('everyMove')} />);
    await screen.findByText('數到 0');

    expect(screen.queryByText(/^開發模式/)).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: '重玩' }),
    ).not.toBeInTheDocument();
  });

  it("should show, in development, the game's hint as it plays", async () => {
    vi.stubEnv('NODE_ENV', 'development');
    render(<DailyGame game={createGame('everyMove')} />);
    await screen.findByText('數到 0');
    expect(screen.getByText('開發模式・仲差 2')).toBeInTheDocument();

    await countUp(1);

    expect(screen.getByText('開發模式・仲差 1')).toBeInTheDocument();
  });

  it('should clear what is kept and start the day over on 重玩 in development, saying so and focusing it', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    render(<DailyGame game={createGame('everyMove')} />);
    await screen.findByText('數到 0');
    await countUp(2);
    act(() => vi.advanceTimersByTime(83_000));

    await user.click(screen.getByRole('button', { name: '重玩' }));

    expect(localStorage.getItem('counting:daily')).toBeNull();
    expect(screen.getByText('數到 0')).toBeInTheDocument();
    expect(screen.getByText('開發模式・仲差 2')).toBeInTheDocument();
    expect(screen.getByText(`開始：${Date.now()}`)).toBeInTheDocument();
    expect(getAnnouncement()).toHaveTextContent('再嚟，數到 2');
    expect(screen.getByText('數到 0')).toHaveFocus();
  });

  it('should focus the end of a game that a second tab finished, once the reader has opened one here', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    render(<DailyGame game={createGame('onceOver')} />);
    await screen.findByText('數到 0');
    await user.click(screen.getByRole('button', { name: '重玩' }));

    keepInAnotherTab('counting:finished', '{"day":"2026-12-11","count":2}');

    expect(screen.getByText('之前數完')).toHaveFocus();
  });

  it.each([
    ['development', '2026-12-12・數到 3'],
    ['production', '2026-12-11・數到 2'],
  ])('should, in %s, open the day that ?date names', async (env, shown) => {
    vi.stubEnv('NODE_ENV', env);
    history.replaceState(null, '', '/?date=2026-12-12');
    render(<DailyGame game={createGame('everyMove')} />);

    expect(await screen.findByText(shown)).toBeInTheDocument();
  });

  describe('on cantonese.md', () => {
    // It logs as a Jyutdle, as every event is on the list of lib/tally
    const tallyingGame: ReturnType<typeof createGame> = {
      ...createGame('everyMove'),
      tally: {
        started: ({ day }) => ({
          event: 'jyutdle-started',
          fields: { day, question: '嘅 ge3' },
        }),
        ended: ({ day, count }) => ({
          event: 'jyutdle-ended',
          fields: {
            day,
            question: '嘅 ge3',
            guesses: count,
            result: 'solved',
          },
        }),
      },
    };
    const started = {
      event: 'jyutdle-started',
      fields: { day: '2026-12-11', question: '嘅 ge3', reader: 'new' },
    };
    const ended = {
      event: 'jyutdle-ended',
      fields: {
        day: '2026-12-11',
        question: '嘅 ge3',
        guesses: 2,
        result: 'solved',
      },
    };

    it('should log one start and one end, also after a reload, and nothing as a finished game opens', async () => {
      const tallied = mockLiveSite();
      const { unmount } = render(<DailyGame game={tallyingGame} />);
      await screen.findByText('數到 0');

      await press('寫低');
      expect(tallied).toEqual([]);
      await countUp(1);
      expect(tallied).toEqual([started]);

      unmount();
      const second = render(<DailyGame game={tallyingGame} />);
      await screen.findByText('數到 1');
      expect(tallied).toEqual([started]);
      await countUp(1);
      expect(tallied).toEqual([started, ended]);

      await visitAgain(second.unmount, tallyingGame);
      expect(screen.getByText('之前數完')).toBeInTheDocument();
      expect(tallied).toEqual([started, ended]);
    });

    it('should log both of two moves at once that start and end it', async () => {
      const tallied = mockLiveSite();
      render(<DailyGame game={tallyingGame} />);
      await screen.findByText('數到 0');

      await press('加兩次');

      expect(tallied).toEqual([started, ended]);
    });

    it('should log no second start or end where another tab played on', async () => {
      const tallied = mockLiveSite();
      render(<DailyGame game={tallyingGame} />);
      await screen.findByText('數到 0');

      // As the other tab logged and kept them
      localStorage.setItem(
        'tally:event:jyutdle-started',
        '{"lastDay":"2026-12-11"}',
      );
      keepInAnotherTab('counting:daily', '{"day":"2026-12-11","count":1}');
      await press('寫低');
      expect(tallied).toEqual([]);

      keepInAnotherTab('counting:daily', '{"day":"2026-12-11","count":2}');
      expect(screen.getByText('之前數完')).toBeInTheDocument();
      expect(tallied).toEqual([]);
    });

    it('should play the same where every request to the log fails', async () => {
      const tallied = mockLiveSite(() =>
        Promise.reject(new TypeError('Failed to fetch')),
      );
      render(<DailyGame game={tallyingGame} />);
      await screen.findByText('數到 0');

      await countUp(2);

      expect(tallied).toHaveLength(2);
      expect(screen.getByText('啱啱數完')).toHaveFocus();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });
});
