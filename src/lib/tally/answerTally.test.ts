// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { answerTally } from './answerTally';

const address = 'https://cantonese.md/api/tally';

const solved = {
  event: 'jyutdle-ended',
  fields: {
    day: '2027-01-04',
    question: '嘅 ge3',
    guesses: 3,
    result: 'solved',
  },
};

// The table as production has it, in memory
const createDatabase = () => {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(
    fs.readFileSync(
      path.join(process.cwd(), 'migrations/0001_events.sql'),
      'utf8',
    ),
  );
  return sqlite;
};

// What the Function uses of D1, on the SQLite of Node
const toD1 = (sqlite: DatabaseSync) => ({
  prepare: (sql: string) => ({
    bind: (...values: string[]) => ({
      run: async () => sqlite.prepare(sql).run(...values),
    }),
  }),
});

describe('answerTally', () => {
  let sqlite: DatabaseSync;

  beforeEach(() => {
    vi.useFakeTimers({ now: Date.parse('2027-01-04T13:05:22.789Z') });
    sqlite = createDatabase();
  });

  afterEach(() => {
    sqlite.close();
    vi.useRealTimers();
  });

  const send = (init: RequestInit) =>
    answerTally({
      request: new Request(address, init),
      env: { EVENTS: toD1(sqlite) },
    });

  const post = (body: unknown, headers: Record<string, string> = {}) =>
    send({ method: 'POST', body: JSON.stringify(body), headers });

  const readRows = () =>
    sqlite
      .prepare('SELECT * FROM events')
      .all()
      .map((row) => ({ ...row }));

  it('should log an event with the time it arrived, and nothing about who', async () => {
    const response = await post(solved, {
      Origin: 'https://cantonese.md',
      'User-Agent': 'Some browser',
      'CF-Connecting-IP': '203.0.113.7',
      'CF-IPCountry': 'HK',
    });

    expect(response.status).toBe(204);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(readRows()).toEqual([
      {
        id: 1,
        timestamp: '2027-01-04T13:05:22Z',
        event: 'jyutdle-ended',
        fields:
          '{"day":"2027-01-04","question":"嘅 ge3","guesses":3,"result":"solved"}',
      },
    ]);
  });

  it("should ignore a time of the sender's", async () => {
    await post({ ...solved, timestamp: '2020-01-01T00:00:00Z' });

    expect(readRows()).toMatchObject([{ timestamp: '2027-01-04T13:05:22Z' }]);
  });

  it('should log an event that lacks a field', async () => {
    const response = await post({ event: 'jyutdle-ended', fields: {} });

    expect(response.status).toBe(204);
    expect(readRows()).toMatchObject([{ fields: '{}' }]);
  });

  // Hong Kong is on 5 January from 16:00 UTC
  it.each([
    ['2027-01-04T15:59:59Z', '2027-01-06', 400],
    ['2027-01-04T16:00:00Z', '2027-01-06', 204],
    ['2027-01-04T15:59:59Z', '2027-01-03', 204],
    ['2027-01-04T16:00:00Z', '2027-01-03', 400],
  ])('should at %s answer the day %s with %i', async (now, day, status) => {
    vi.setSystemTime(now);
    const response = await post({ event: 'jyutdle-ended', fields: { day } });
    expect(response.status).toBe(status);
  });

  it.each([
    ['no body', undefined],
    ['what is not JSON', 'jyutdle-ended'],
    ['an unknown event', '{"event":"visited","fields":{}}'],
    [
      'an unknown field',
      '{"event":"jyutdle-ended","fields":{"name":"Someone"}}',
    ],
    [
      'an unknown value',
      '{"event":"jyutdle-ended","fields":{"result":"free text"}}',
    ],
  ])('should refuse %s', async (_, body) => {
    const response = await send({ method: 'POST', body });

    expect(response.status).toBe(400);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(readRows()).toEqual([]);
  });

  it.each(['https://example.com', 'http://cantonese.md', 'null'])(
    'should refuse the origin %s',
    async (origin) => {
      const response = await post(solved, { Origin: origin });

      expect(response.status).toBe(403);
      expect(response.headers.get('Cache-Control')).toBe('no-store');
      expect(readRows()).toEqual([]);
    },
  );

  it.each(['GET', 'HEAD', 'PUT', 'DELETE', 'OPTIONS'])(
    'should refuse the method %s',
    async (method) => {
      const response = await send({ method });

      expect(response.status).toBe(405);
      expect(response.headers.get('Allow')).toBe('POST');
      expect(response.headers.get('Cache-Control')).toBe('no-store');
    },
  );

  it('should say when it has no database, as in a preview', async () => {
    const response = await answerTally({
      request: new Request(address, {
        method: 'POST',
        body: JSON.stringify(solved),
      }),
      env: {},
    });

    expect(response.status).toBe(503);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
  });

  it('should say when the database fails', async () => {
    sqlite.exec('DROP TABLE events');
    const response = await post(solved);

    expect(response.status).toBe(503);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
  });

  it('should let a row be deleted, but never changed', async () => {
    await post(solved);
    const logged = readRows();

    expect(() => sqlite.exec("UPDATE events SET event = 'other'")).toThrow(
      'events never change',
    );
    expect(readRows()).toEqual(logged);

    sqlite.exec('DELETE FROM events');
    expect(readRows()).toEqual([]);
  });
});
