import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  useEntrySummaries,
  useLoadEntrySummaries,
} from '@/hooks/useEntrySummaries';
import { act, renderHook, waitFor } from '../components/test-utils';
import { createSummary } from '../mocks/summaries';

type Reply = 'loaded' | 'failed' | 'loading';

const idiom = createSummary('水浸眼眉');

const bodies: Record<string, unknown> = {
  '/api/idioms.json': [idiom],
};

const fetchMock = vi.fn<typeof fetch>();

const setReplies = (replies: { idioms: Reply }) => {
  const statuses: Record<string, Reply | undefined> = {
    '/api/idioms.json': replies.idioms,
  };

  fetchMock.mockImplementation((input) => {
    const url = String(input);
    const reply = statuses[url];
    if (!reply) throw new Error(`Unexpected request for ${url}`);
    if (reply === 'loading') return new Promise<Response>(() => {});

    const status = reply === 'loaded' ? 200 : 500;
    return Promise.resolve(Response.json(bodies[url], { status }));
  });
};

const requestsFor = (url: string) =>
  fetchMock.mock.calls.filter(([input]) => String(input) === url).length;

beforeEach(() => {
  fetchMock.mockReset();
  globalThis.fetch = fetchMock;
});

describe('useEntrySummaries', () => {
  it('should load the summaries of one content type', async () => {
    setReplies({ idioms: 'loaded' });
    const { result } = renderHook(() => useEntrySummaries('/api/idioms.json'));

    expect(result.current.state).toEqual({ status: 'loading' });
    await waitFor(() =>
      expect(result.current.state).toEqual({
        status: 'ready',
        summaries: [idiom],
      }),
    );
    expect(requestsFor('/api/idioms.json')).toBe(1);
  });

  it('should load nothing until it is enabled', async () => {
    setReplies({ idioms: 'loaded' });
    const { result, rerender } = renderHook(
      ({ enabled }) => useEntrySummaries('/api/idioms.json', { enabled }),
      { initialProps: { enabled: false } },
    );

    expect(result.current.state).toEqual({ status: 'loading' });
    expect(fetchMock).not.toHaveBeenCalled();

    rerender({ enabled: true });
    await waitFor(() => expect(result.current.state.status).toBe('ready'));
  });

  it('should stay failed while it tries again', async () => {
    setReplies({ idioms: 'failed' });
    const { result } = renderHook(() => useEntrySummaries('/api/idioms.json'));
    await waitFor(() => expect(result.current.state.status).toBe('failed'));

    setReplies({ idioms: 'loading' });
    act(() => void result.current.retry());

    await waitFor(() =>
      expect(result.current.state).toEqual({
        status: 'failed',
        isRetrying: true,
      }),
    );
  });

  it('should tell when trying again loads them', async () => {
    setReplies({ idioms: 'failed' });
    const { result } = renderHook(() => useEntrySummaries('/api/idioms.json'));
    await waitFor(() => expect(result.current.state.status).toBe('failed'));

    setReplies({ idioms: 'loaded' });
    let isLoaded: boolean | undefined;
    await act(async () => {
      isLoaded = await result.current.retry();
    });

    expect(isLoaded).toBe(true);
    await waitFor(() =>
      expect(result.current.state).toEqual({
        status: 'ready',
        summaries: [idiom],
      }),
    );
    expect(requestsFor('/api/idioms.json')).toBe(2);
  });

  it('should tell when trying again fails', async () => {
    setReplies({ idioms: 'failed' });
    const { result } = renderHook(() => useEntrySummaries('/api/idioms.json'));
    await waitFor(() => expect(result.current.state.status).toBe('failed'));

    let isLoaded: boolean | undefined;
    await act(async () => {
      isLoaded = await result.current.retry();
    });

    expect(isLoaded).toBe(false);
    await waitFor(() =>
      expect(result.current.state).toEqual({
        status: 'failed',
        isRetrying: false,
      }),
    );
  });
});

describe('useLoadEntrySummaries', () => {
  it('should load the summaries on demand', async () => {
    setReplies({ idioms: 'loaded' });
    const { result } = renderHook(() =>
      useLoadEntrySummaries('/api/idioms.json'),
    );

    expect(fetchMock).not.toHaveBeenCalled();
    await expect(result.current()).resolves.toEqual([idiom]);
  });

  it('should fail when the summaries fail to load', async () => {
    setReplies({ idioms: 'failed' });
    const { result } = renderHook(() =>
      useLoadEntrySummaries('/api/idioms.json'),
    );

    await expect(result.current()).rejects.toThrow();
  });

  it('should give what an earlier load has without fetching again', async () => {
    setReplies({ idioms: 'loaded' });
    const { result } = renderHook(() => ({
      state: useEntrySummaries('/api/idioms.json').state,
      load: useLoadEntrySummaries('/api/idioms.json'),
    }));
    await waitFor(() => expect(result.current.state.status).toBe('ready'));

    await expect(result.current.load()).resolves.toEqual([idiom]);
    expect(requestsFor('/api/idioms.json')).toBe(1);
  });
});
