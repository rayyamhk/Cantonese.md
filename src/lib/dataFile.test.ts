import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@/testing/test-utils';
import { useDataFile, useLoadDataFile } from './dataFile';

const address = '/api/some-data.json';
const data = { 貓: ['maau1'], 狗: ['gau2'] };

const fetchMock = vi.fn<typeof fetch>();

const reply = (status: 'loaded' | 'failed' | 'loading') =>
  fetchMock.mockImplementation((input) => {
    expect(String(input)).toBe(address);
    if (status === 'loading') return new Promise<Response>(() => {});
    return Promise.resolve(
      Response.json(data, { status: status === 'loaded' ? 200 : 500 }),
    );
  });

beforeEach(() => {
  fetchMock.mockReset();
  globalThis.fetch = fetchMock;
});

describe('useDataFile', () => {
  it('should load the file once', async () => {
    reply('loaded');
    const { result } = renderHook(() => useDataFile(address));

    expect(result.current.state).toEqual({ status: 'loading' });
    await waitFor(() =>
      expect(result.current.state).toEqual({ status: 'ready', data }),
    );
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('should load nothing until it is enabled', async () => {
    reply('loaded');
    const { result, rerender } = renderHook(
      ({ enabled }) => useDataFile(address, { enabled }),
      { initialProps: { enabled: false } },
    );

    expect(result.current.state).toEqual({ status: 'loading' });
    expect(fetchMock).not.toHaveBeenCalled();

    rerender({ enabled: true });
    await waitFor(() =>
      expect(result.current.state).toEqual({ status: 'ready', data }),
    );
  });

  it('should stay failed while it tries again', async () => {
    reply('failed');
    const { result } = renderHook(() => useDataFile(address));
    await waitFor(() =>
      expect(result.current.state).toEqual({
        status: 'failed',
        isRetrying: false,
      }),
    );

    reply('loading');
    act(() => void result.current.retry());
    await waitFor(() =>
      expect(result.current.state).toEqual({
        status: 'failed',
        isRetrying: true,
      }),
    );
  });

  it('should tell when trying again loads it', async () => {
    reply('failed');
    const { result } = renderHook(() => useDataFile(address));
    await waitFor(() => expect(result.current.state.status).toBe('failed'));

    reply('loaded');
    let isLoaded: boolean | undefined;
    await act(async () => {
      isLoaded = await result.current.retry();
    });

    expect(isLoaded).toBe(true);
    await waitFor(() =>
      expect(result.current.state).toEqual({ status: 'ready', data }),
    );
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('should tell when trying again fails', async () => {
    reply('failed');
    const { result } = renderHook(() => useDataFile(address));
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

  it('should return true without fetching again once already ready', async () => {
    reply('loaded');
    const { result } = renderHook(() => useDataFile(address));
    await waitFor(() => expect(result.current.state.status).toBe('ready'));

    let isLoaded: boolean | undefined;
    await act(async () => {
      isLoaded = await result.current.retry();
    });

    expect(isLoaded).toBe(true);
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});

describe('useLoadDataFile', () => {
  it('should load the file on demand', async () => {
    reply('loaded');
    const { result } = renderHook(() => useLoadDataFile(address));

    expect(fetchMock).not.toHaveBeenCalled();
    await expect(result.current()).resolves.toEqual(data);
  });

  it('should fail when the file fails to load', async () => {
    reply('failed');
    const { result } = renderHook(() => useLoadDataFile(address));

    await expect(result.current()).rejects.toThrow();
  });

  it('should give what an earlier load has without fetching again', async () => {
    reply('loaded');
    const { result } = renderHook(() => ({
      state: useDataFile(address).state,
      load: useLoadDataFile(address),
    }));
    await waitFor(() => expect(result.current.state.status).toBe('ready'));

    await expect(result.current.load()).resolves.toEqual(data);
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});
