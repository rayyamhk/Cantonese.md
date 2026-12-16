import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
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

const CountingBoard = ({
  firstGame,
  prepared,
  isFocused,
  onAnnounce,
  onChange,
  end,
  devBar,
}: DailyGameBoardProps<Counting, Prepared>) => {
  const [game, setGame] = useState(firstGame);
  const isOver = game.count >= game.target;
  return (
    <div>
      <p>{`${prepared.word} ${game.count}`}</p>
      <p>{isFocused ? '有焦點' : '冇焦點'}</p>
      {!isOver && (
        <button
          onClick={() => {
            const next = { ...game, count: game.count + 1 };
            setGame(next);
            onChange(next);
            onAnnounce(`數到 ${next.count}`);
          }}
        >
          加一
        </button>
      )}
      {end}
      {devBar}
    </div>
  );
};

const createGame = (
  saves: 'everyMove' | 'onceOver',
): DailyGameDefinition<Counting, Prepared, Schedule> => ({
  id: 'counting',
  saves,
  scheduleAddress: '/api/counting-schedule.json',
  prepare: () => ({ word: '數到' }),
  open: (schedule, day) =>
    schedule[day] === undefined
      ? undefined
      : { day, count: 0, target: schedule[day] },
  isOver: ({ count, target }) => count >= target,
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
  vi.unstubAllEnvs();
  localStorage.clear();
  history.replaceState(null, '', '/');
});

const countUp = async (times: number) => {
  for (let index = 0; index < times; index++) {
    await user.click(screen.getByRole('button', { name: '加一' }));
  }
};

const getAnnouncement = () => screen.getByRole('status');
const getCountdown = () => screen.queryByText(/^下一條題目會喺/);
const getNextDay = () => screen.queryByRole('button', { name: '展開新一日' });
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
    expect(screen.getByText('冇焦點')).toBeInTheDocument();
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

  it('should go on from what a second tab kept of the same day, rather than write over it', async () => {
    render(<DailyGame game={createGame('everyMove')} />);
    await screen.findByText('數到 0');

    keepInAnotherTab('counting:daily', '{"day":"2026-12-11","count":1}');

    expect(screen.getByText('數到 1')).toBeInTheDocument();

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
    expect(getAnnouncement()).toBeEmptyDOMElement();
  });

  it('should share the game as it ended', async () => {
    render(<DailyGame game={createGame('everyMove')} />);
    await screen.findByText('數到 0');
    await countUp(2);

    await user.click(screen.getByRole('button', { name: '分享成績' }));

    expect(await navigator.clipboard.readText()).toBe('2026-12-11 數到 2');
  });

  it("should count down to the next day's game once over, then open it with 展開新一日, saying so and focusing it", async () => {
    vi.setSystemTime('2026-12-11T22:58:57+08:00');
    render(<DailyGame game={createGame('everyMove')} />);
    await screen.findByText('數到 0');

    await countUp(2);

    expect(getCountdown()).toHaveTextContent('下一條題目會喺01:01:03後出現');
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
    expect(screen.getByText('有焦點')).toBeInTheDocument();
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

    await user.click(screen.getByRole('button', { name: '重玩' }));

    expect(localStorage.getItem('counting:daily')).toBeNull();
    expect(screen.getByText('數到 0')).toBeInTheDocument();
    expect(screen.getByText('開發模式・仲差 2')).toBeInTheDocument();
    expect(getAnnouncement()).toHaveTextContent('再嚟，數到 2');
    expect(screen.getByText('有焦點')).toBeInTheDocument();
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
});
