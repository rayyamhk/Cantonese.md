import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mockLiveSite } from '@/testing/mocks/liveSite';

const today = '2027-01-04';
const yesterday = '2027-01-03';
const tomorrow = '2027-01-05';
const key = 'tally:event:jyutdle-started';

const ended = {
  day: today,
  question: '嘅 ge3',
  guesses: 3,
  result: 'solved',
} as const;

const describeStart = (isFirst: boolean) =>
  ({
    day: today,
    question: '嘅 ge3',
    reader: isFirst ? 'new' : 'returning',
  }) as const;

// As a page that has just opened, which remembers nothing itself
let tally: typeof import('.').tally;
let tallyOncePerDay: typeof import('.').tallyOncePerDay;

beforeEach(async () => {
  vi.useFakeTimers({ now: Date.parse(`${today}T12:00:00+08:00`) });
  vi.resetModules();
  ({ tally, tallyOncePerDay } = await import('.'));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

const blockStorage = (...methods: ('getItem' | 'setItem')[]) =>
  methods.forEach((method) =>
    vi.spyOn(Storage.prototype, method).mockImplementation(() => {
      throw new Error('The storage is blocked');
    }),
  );

const start = (day?: string) =>
  tallyOncePerDay('jyutdle-started', describeStart, day);

const newStart = { event: 'jyutdle-started', fields: describeStart(true) };
const nextStart = { event: 'jyutdle-started', fields: describeStart(false) };

describe('tally', () => {
  it('should send the event with its fields, also as the page closes', () => {
    mockLiveSite();
    const send = vi.spyOn(globalThis, 'fetch');

    tally('jyutdle-ended', ended);

    expect(send).toHaveBeenCalledTimes(1);
    const [address, init] = send.mock.calls[0]!;
    expect(address).toBe('/api/tally');
    expect(init).toMatchObject({ method: 'POST', keepalive: true });
    expect(JSON.parse(String(init?.body))).toEqual({
      event: 'jyutdle-ended',
      fields: {
        day: '2027-01-04',
        question: '嘅 ge3',
        guesses: 3,
        result: 'solved',
      },
    });
  });

  it.each([
    'http://localhost:3000/',
    'https://some-branch.cantonese-md.pages.dev/',
    'https://cantonese.md.example.com/',
  ])('should send and keep nothing on %s', (address) => {
    const tallied = mockLiveSite();
    vi.stubGlobal('location', new URL(address));

    tally('jyutdle-ended', ended);
    start();

    expect(tallied).toEqual([]);
    expect(localStorage).toHaveLength(0);
  });

  it.each([
    ['is refused', () => Promise.resolve(new Response(null, { status: 503 }))],
    ['fails', () => Promise.reject(new TypeError('Failed to fetch'))],
    ['never ends', () => new Promise<Response>(() => {})],
    [
      'cannot be made',
      () => {
        throw new TypeError('Blocked');
      },
    ],
  ])('should go on, and not try again, when a request %s', async (_, reply) => {
    const onUnhandled = vi.fn();
    process.on('unhandledRejection', onUnhandled);
    const log = vi.spyOn(console, 'error');
    const tallied = mockLiveSite(reply);

    expect(tally('jyutdle-ended', ended)).toBeUndefined();
    expect(start()).toBeUndefined();
    start();
    await vi.advanceTimersByTimeAsync(60_000);
    vi.useRealTimers();
    // Node tells of an unhandled rejection only after this turn
    await new Promise((resolve) => setTimeout(resolve));

    expect(tallied).toHaveLength(2);
    expect(onUnhandled).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled();
    process.off('unhandledRejection', onUnhandled);
  });
});

describe('tallyOncePerDay', () => {
  it('should log an event once a day, and say whether it is the first', () => {
    const tallied = mockLiveSite();

    start();
    start();
    expect(tallied).toEqual([newStart]);

    vi.setSystemTime(`${tomorrow}T00:00:00+08:00`);
    start();
    start();
    expect(tallied).toEqual([newStart, nextStart]);
  });

  it('should go by the day it is given, and not log an earlier one', () => {
    const tallied = mockLiveSite();

    start(yesterday);
    start(today);
    start(yesterday);

    expect(tallied).toEqual([newStart, nextStart]);
    expect(localStorage.getItem(key)).toBe('{"lastDay":"2027-01-04"}');
  });

  it('should count each event apart', () => {
    const tallied = mockLiveSite();

    start();
    tallyOncePerDay('jyutdle-ended', () => ended);

    expect(tallied).toEqual([
      newStart,
      { event: 'jyutdle-ended', fields: ended },
    ]);
  });

  it('should write over what is kept, not in place of it', () => {
    localStorage.setItem(key, '{"lastDay":"2027-01-03","later":{"a":1}}');
    const tallied = mockLiveSite();

    start();

    expect(tallied).toEqual([nextStart]);
    expect(JSON.parse(localStorage.getItem(key)!)).toEqual({
      lastDay: '2027-01-04',
      later: { a: 1 },
    });
  });

  it('should count an object without a last day as none, and keep the rest', () => {
    localStorage.setItem(key, '{"later":1}');
    const tallied = mockLiveSite();

    start();

    expect(tallied).toEqual([newStart]);
    expect(JSON.parse(localStorage.getItem(key)!)).toEqual({
      lastDay: '2027-01-04',
      later: 1,
    });
  });

  it.each([
    '{not-json',
    'null',
    '7',
    '"2027-01-04"',
    '["2027-01-04"]',
    '{"lastDay":20270104}',
    '{"lastDay":"someday"}',
  ])('should count %s as none, and replace it', (kept) => {
    localStorage.setItem(key, kept);
    const tallied = mockLiveSite();

    start();
    start();

    expect(tallied).toEqual([newStart]);
    expect(localStorage.getItem(key)).toBe('{"lastDay":"2027-01-04"}');
  });

  it.each([
    ['blocked', ['getItem', 'setItem']],
    ['full', ['setItem']],
  ] as const)(
    'should remember it until the page closes where storage is %s',
    (_, methods) => {
      blockStorage(...methods);
      const tallied = mockLiveSite();

      start();
      start();
      start(yesterday);
      expect(tallied).toEqual([newStart]);

      start(tomorrow);
      expect(tallied).toEqual([newStart, nextStart]);
    },
  );
});
