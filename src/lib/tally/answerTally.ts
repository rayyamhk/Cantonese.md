// The Function at /api/tally, which adds an event sent to it to the log. It
// runs on Cloudflare, through functions/api/tally.ts, and stores and logs
// nothing about who sent the event.
//
// Wrangler bundles it without packages, so import only relative paths.

import { getDay } from '../hongKongDay';
import { isTallyEvent } from './events';

// What it uses of a D1 database
type Database = {
  prepare: (sql: string) => {
    bind: (...values: string[]) => { run: () => Promise<unknown> };
  };
};

type Context = {
  request: Request;
  env: { EVENTS?: Database }; // A preview has none
};

// To the second, such as 2027-01-04T13:05:22Z
const toTimestamp = (time: number) =>
  `${new Date(time).toISOString().slice(0, 19)}Z`;

const answer = (status: number, headers?: Record<string, string>) =>
  new Response(null, {
    status,
    // `_headers` does not apply to a Function
    headers: { 'Cache-Control': 'no-store', ...headers },
  });

const readJson = async (request: Request): Promise<unknown> => {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
};

export const answerTally = async ({ request, env }: Context) => {
  if (request.method !== 'POST') return answer(405, { Allow: 'POST' });

  const origin = request.headers.get('Origin');
  if (origin !== null && origin !== new URL(request.url).origin) {
    return answer(403);
  }

  const now = Date.now();
  const sent = await readJson(request);
  if (!isTallyEvent(sent, getDay(now))) return answer(400);

  if (!env.EVENTS) return answer(503);
  try {
    await env.EVENTS.prepare(
      'INSERT INTO events (timestamp, event, fields) VALUES (?, ?, ?)',
    )
      .bind(toTimestamp(now), sent.event, JSON.stringify(sent.fields))
      .run();
  } catch {
    return answer(503);
  }
  return answer(204);
};
