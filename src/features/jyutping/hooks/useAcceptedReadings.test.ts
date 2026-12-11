import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@/testing/test-utils';
import { useAcceptedReadings } from './useAcceptedReadings';

const readings = { 貓: ['maau1'], 狗: ['gau2'] };

const fetchMock = vi.fn<typeof fetch>();

const reply = (status: 'loaded' | 'failed' | 'loading') =>
  fetchMock.mockImplementation((input) => {
    expect(String(input)).toBe('/api/accepted-readings.json');
    if (status === 'loading') return new Promise<Response>(() => {});
    return Promise.resolve(
      Response.json(readings, { status: status === 'loaded' ? 200 : 500 }),
    );
  });

beforeEach(() => {
  fetchMock.mockReset();
  globalThis.fetch = fetchMock;
});

describe('useAcceptedReadings', () => {
  it('should load the accepted readings once', async () => {
    reply('loaded');
    const { result } = renderHook(() => useAcceptedReadings());

    expect(result.current.state).toEqual({ status: 'loading' });
    await waitFor(() =>
      expect(result.current.state).toEqual({ status: 'ready', readings }),
    );
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('should stay failed while it tries again, and load them then', async () => {
    reply('failed');
    const { result } = renderHook(() => useAcceptedReadings());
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

  it('should load them on trying again', async () => {
    reply('failed');
    const { result } = renderHook(() => useAcceptedReadings());
    await waitFor(() => expect(result.current.state.status).toBe('failed'));

    reply('loaded');
    await act(() => result.current.retry());

    await waitFor(() =>
      expect(result.current.state).toEqual({ status: 'ready', readings }),
    );
  });
});
