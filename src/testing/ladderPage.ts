import { afterEach, beforeEach, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { ladderFiles } from './mocks/ladderPage';
import { act, screen, within } from './test-utils';

// What the tests of the 粵拼Ladder page share. Each of their files renders the
// whole page and calls setUpLadderPage, which mocks the syllable dictionary
// and schedule responses.

type Reply = 'loaded' | 'failed' | 'loading';

// The page loads only these files: any other request fails the test. A reply
// other than loaded can be for one of them alone.
export const setReply = (reply: Reply, only?: string) => {
  globalThis.fetch = vi.fn<typeof fetch>().mockImplementation((input) => {
    const url = String(input);
    if (!Object.hasOwn(ladderFiles, url)) {
      throw new Error(`Unexpected request for ${url}`);
    }
    const own = only === undefined || only === url ? reply : 'loaded';
    if (own === 'loading') return new Promise<Response>(() => {});
    return Promise.resolve(
      Response.json(ladderFiles[url], { status: own === 'loaded' ? 200 : 500 }),
    );
  });
};

// Each test's own reader
export let user: ReturnType<typeof userEvent.setup>;

export const setUpLadderPage = () => {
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
    vi.unstubAllGlobals();
    localStorage.clear();
    history.replaceState(null, '', '/');
  });
};

// The rows of the ladder as they show, each as its text. The row for the next
// step is not read out.
export const getRows = () =>
  within(screen.getByRole('list', { name: '字梯' }))
    .getAllByRole('listitem', { hidden: true })
    .map((row) => row.textContent);

export const getField = () =>
  screen.getByRole('textbox', { name: '下一步嘅字' });

export const getClock = () => screen.getByRole('timer', { name: '時間' });

// What a screen reader hears last
export const getAnnouncement = () => screen.getByRole('status');

export const hasConfetti = () =>
  document.querySelector('[data-confetti]') !== null;

// Types a character and presses Enter, as a reader without an input method
export const add = async (character: string) => {
  await user.clear(getField());
  await user.type(getField(), `${character}{Enter}`);
};

// Ends the first day's ladder in par steps
export const finish = async () => {
  for (const character of ['交', '搞']) {
    await add(character);
  }
};

// 睇答案, and again in the dialog that asks whether the reader means it
export const giveUp = async () => {
  await user.click(screen.getByRole('button', { name: '睇答案' }));
  const dialog = screen.getByRole('dialog', { name: '真係要睇答案？' });
  await user.click(within(dialog).getByRole('button', { name: '睇答案' }));
};

// Moves the clock on, which stands still otherwise
export const wait = (time: number) => act(() => vi.advanceTimersByTime(time));
export const moveTo = (time: string) => wait(Date.parse(time) - Date.now());

export const midnight = '2026-12-12T00:00:00+08:00';

// From the end of the first day's ladder to the second day's
export const startNextDay = async () => {
  moveTo(midnight);
  await user.click(screen.getByRole('button', { name: '即刻玩' }));
};
