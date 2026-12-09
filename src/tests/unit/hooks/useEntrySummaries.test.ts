// Loads two content types, of which the second exists only in these tests

import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  useEntrySummaries,
  useLoadEntrySummaries,
} from '@/hooks/useEntrySummaries';
import { act, renderHook, waitFor } from '../components/test-utils';
import { createSummary } from '../mocks/summaries';

vi.mock(import('@/configurations/registry'), async (importOriginal) => {
  const { idioms } = (await importOriginal()).contentRegistry;
  const slangs = { ...idioms, contentType: 'slangs', label: '俚語' };

  return {
    contentRegistry: { idioms, slangs },
    contentTypes: ['idioms', 'slangs'],
  } as object;
});

type Reply = 'loaded' | 'failed' | 'loading';

const idiom = createSummary('水浸眼眉');
const slang = { ...createSummary('水皮'), contentType: 'slangs' };

const bodies: Record<string, unknown> = {
  '/api/idioms.json': [idiom],
  '/api/slangs.json': [slang],
};

const fetchMock = vi.fn<typeof fetch>();

const setReplies = (replies: { idioms: Reply; slangs?: Reply }) => {
  const statuses: Record<string, Reply | undefined> = {
    '/api/idioms.json': replies.idioms,
    '/api/slangs.json': replies.slangs,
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
    const { result } = renderHook(() => useEntrySummaries('idioms'));

    expect(result.current.state).toEqual({ status: 'loading' });
    await waitFor(() =>
      expect(result.current.state).toEqual({
        status: 'ready',
        summaries: [idiom],
      }),
    );
    expect(requestsFor('/api/slangs.json')).toBe(0);
  });

  it('should load nothing until it is enabled', async () => {
    setReplies({ idioms: 'loaded' });
    const { result, rerender } = renderHook(
      ({ enabled }) => useEntrySummaries('idioms', { enabled }),
      { initialProps: { enabled: false } },
    );

    expect(result.current.state).toEqual({ status: 'loading' });
    expect(fetchMock).not.toHaveBeenCalled();

    rerender({ enabled: true });
    await waitFor(() => expect(result.current.state.status).toBe('ready'));
  });

  it('should be ready only when every content type is loaded', async () => {
    setReplies({ idioms: 'loaded', slangs: 'loading' });
    const { result } = renderHook(() => useEntrySummaries('all'));

    await waitFor(() => expect(requestsFor('/api/idioms.json')).toBe(1));
    expect(result.current.state).toEqual({ status: 'loading' });
  });

  it('should give the summaries of every content type', async () => {
    setReplies({ idioms: 'loaded', slangs: 'loaded' });
    const { result } = renderHook(() => useEntrySummaries('all'));

    await waitFor(() =>
      expect(result.current.state).toEqual({
        status: 'ready',
        summaries: [idiom, slang],
      }),
    );
  });

  it('should fail when any content type fails', async () => {
    setReplies({ idioms: 'loaded', slangs: 'failed' });
    const { result } = renderHook(() => useEntrySummaries('all'));

    await waitFor(() =>
      expect(result.current.state).toEqual({
        status: 'failed',
        isRetrying: false,
      }),
    );
  });

  it('should stay failed while it tries again', async () => {
    setReplies({ idioms: 'failed' });
    const { result } = renderHook(() => useEntrySummaries('idioms'));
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

  it('should try again only what is not loaded, and tell when everything is', async () => {
    setReplies({ idioms: 'loaded', slangs: 'failed' });
    const { result } = renderHook(() => useEntrySummaries('all'));
    await waitFor(() => expect(result.current.state.status).toBe('failed'));

    setReplies({ idioms: 'loaded', slangs: 'loaded' });
    let isLoaded: boolean | undefined;
    await act(async () => {
      isLoaded = await result.current.retry();
    });

    expect(isLoaded).toBe(true);
    await waitFor(() =>
      expect(result.current.state).toEqual({
        status: 'ready',
        summaries: [idiom, slang],
      }),
    );
    expect(requestsFor('/api/idioms.json')).toBe(1);
    expect(requestsFor('/api/slangs.json')).toBe(2);
  });

  it('should tell when trying again fails', async () => {
    setReplies({ idioms: 'failed' });
    const { result } = renderHook(() => useEntrySummaries('idioms'));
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
    const { result } = renderHook(() => useLoadEntrySummaries('idioms'));

    expect(fetchMock).not.toHaveBeenCalled();
    await expect(result.current()).resolves.toEqual([idiom]);
  });

  it('should fail when the summaries fail to load', async () => {
    setReplies({ idioms: 'failed' });
    const { result } = renderHook(() => useLoadEntrySummaries('idioms'));

    await expect(result.current()).rejects.toThrow();
  });

  it('should give what an earlier load has without fetching again', async () => {
    setReplies({ idioms: 'loaded' });
    const { result } = renderHook(() => ({
      state: useEntrySummaries('idioms').state,
      load: useLoadEntrySummaries('idioms'),
    }));
    await waitFor(() => expect(result.current.state.status).toBe('ready'));

    await expect(result.current.load()).resolves.toEqual([idiom]);
    expect(requestsFor('/api/idioms.json')).toBe(1);
  });
});
