import { vi } from 'vitest';

// The page as if it were on cantonese.md, the only site that logs events. It
// keeps each event sent to the log, which `answer` answers, and requests
// nothing. Any other request goes to the fetch of the test. Undone by
// vi.unstubAllGlobals.
export const mockLiveSite = (
  answer = (): Promise<Response> =>
    Promise.resolve(new Response(null, { status: 204 })),
) => {
  const tallied: unknown[] = [];
  const otherFetch = globalThis.fetch;

  vi.stubGlobal('location', new URL('https://cantonese.md/'));
  vi.stubGlobal('fetch', (...[input, init]: Parameters<typeof fetch>) => {
    if (input !== '/api/tally') {
      return otherFetch(input, init);
    }
    tallied.push(JSON.parse(String(init?.body)));
    return answer();
  });

  return tallied;
};
