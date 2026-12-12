import { afterEach, expect, it, onTestFinished, vi } from 'vitest';
import { IconCopy } from '@tabler/icons-react';
import userEvent from '@testing-library/user-event';
import { act, render, screen } from '@/testing/test-utils';
import { CopyButton } from './CopyButton';

const setup = () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  onTestFinished(() => void vi.useRealTimers());
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  const view = render(
    <CopyButton text="ngo5 dei6" icon={<IconCopy />}>
      複製
    </CopyButton>,
  );
  return { user, ...view };
};

afterEach(() => {
  vi.restoreAllMocks();
});

it('should copy its text, and say so for 2 seconds', async () => {
  const { user } = setup();

  await user.click(screen.getByRole('button', { name: '複製' }));

  expect(await navigator.clipboard.readText()).toBe('ngo5 dei6');
  expect(screen.getByRole('button', { name: '已複製' })).toBeInTheDocument();

  act(() => vi.advanceTimersByTime(2000));
  expect(screen.getByRole('button', { name: '複製' })).toBeInTheDocument();
});

// A button that changes its own name is not read out
it('should tell screen readers that it copied', async () => {
  const { user } = setup();
  expect(screen.getByRole('status')).toBeEmptyDOMElement();

  await user.click(screen.getByRole('button', { name: '複製' }));

  expect(screen.getByRole('status')).toHaveTextContent('已複製');
});

it('should tell them on the status line of the page where it has one', async () => {
  const user = userEvent.setup();
  const onAnnounce = vi.fn();
  render(
    <CopyButton text="ngo5" icon={<IconCopy />} onAnnounce={onAnnounce}>
      複製
    </CopyButton>,
  );

  await user.click(screen.getByRole('button', { name: '複製' }));

  expect(onAnnounce).toHaveBeenCalledExactlyOnceWith('已複製');
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
});

it('should say so for 2 seconds from the last press', async () => {
  const { user } = setup();
  await user.click(screen.getByRole('button', { name: '複製' }));
  act(() => vi.advanceTimersByTime(1500));

  await user.click(screen.getByRole('button', { name: '已複製' }));
  act(() => vi.advanceTimersByTime(1000));

  expect(screen.getByRole('button', { name: '已複製' })).toBeInTheDocument();
  act(() => vi.advanceTimersByTime(1000));
  expect(screen.getByRole('button', { name: '複製' })).toBeInTheDocument();
});

// Such as when the browser refuses access to the clipboard
it('should not say it copied when it could not', async () => {
  const { user } = setup();
  vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(
    new DOMException('Denied', 'NotAllowedError'),
  );

  await user.click(screen.getByRole('button', { name: '複製' }));

  expect(screen.getByRole('button', { name: '複製' })).toBeInTheDocument();
});

it('should stop counting once it is gone', async () => {
  const { user, unmount } = setup();
  await user.click(screen.getByRole('button', { name: '複製' }));

  unmount();

  expect(vi.getTimerCount()).toBe(0);
});
