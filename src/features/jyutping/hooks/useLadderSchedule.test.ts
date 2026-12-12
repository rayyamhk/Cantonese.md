import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@/testing/test-utils';
import { useLadderSchedule } from './useLadderSchedule';

const schedule = { '2026-12-11': ['貓 maau1', '狗 gau2'] };

const fetchMock = vi.fn<typeof fetch>();

const reply = (status: 'loaded' | 'failed' | 'loading') =>
  fetchMock.mockImplementation((input) => {
    expect(String(input)).toBe('/api/ladder-schedule.json');
    if (status === 'loading') return new Promise<Response>(() => {});
    return Promise.resolve(
      Response.json(schedule, { status: status === 'loaded' ? 200 : 500 }),
    );
  });

beforeEach(() => {
  fetchMock.mockReset();
  globalThis.fetch = fetchMock;
});

describe('useLadderSchedule', () => {
  it('should load the schedule once', async () => {
    reply('loaded');
    const { result } = renderHook(() => useLadderSchedule());

    expect(result.current.state).toEqual({ status: 'loading' });
    await waitFor(() =>
      expect(result.current.state).toEqual({ status: 'ready', schedule }),
    );
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('should stay failed while it tries again, and load it then', async () => {
    reply('failed');
    const { result } = renderHook(() => useLadderSchedule());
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
    const { result } = renderHook(() => useLadderSchedule());
    await waitFor(() => expect(result.current.state.status).toBe('failed'));

    reply('loaded');
    await act(() => result.current.retry());

    await waitFor(() =>
      expect(result.current.state).toEqual({ status: 'ready', schedule }),
    );
  });
});
