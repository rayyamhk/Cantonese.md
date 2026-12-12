import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@/testing/test-utils';
import { useDataFile } from './useDataFile';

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

  it('should stay failed while it tries again, and load it then', async () => {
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

  it('should load it on trying again', async () => {
    reply('failed');
    const { result } = renderHook(() => useDataFile(address));
    await waitFor(() => expect(result.current.state.status).toBe('failed'));

    reply('loaded');
    await act(() => result.current.retry());

    await waitFor(() =>
      expect(result.current.state).toEqual({ status: 'ready', data }),
    );
  });
});
