import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { render, screen } from '@/testing/test-utils';
import { ShareButton } from './ShareButton';

describe('ShareButton', () => {
  const getShare = () => screen.getByRole('button', { name: '分享成績' });

  it('should copy the result to share, and say so', async () => {
    const user = userEvent.setup();
    const onAnnounce = vi.fn();

    render(<ShareButton text="測試成績" onAnnounce={onAnnounce} />);
    await user.click(getShare());

    expect(await navigator.clipboard.readText()).toBe('測試成績');
    expect(screen.getByRole('button', { name: '已複製' })).toBeInTheDocument();
    expect(onAnnounce).toHaveBeenCalledWith('已複製');
  });

  describe('where the device has a menu for sharing', () => {
    const share = vi.fn<typeof navigator.share>();
    // A phone, or a computer
    const setPointer = (pointer: 'coarse' | 'fine') =>
      vi.stubGlobal('matchMedia', (query: string) => ({
        matches: query === `(pointer: ${pointer})`,
      }));

    beforeEach(() => {
      share.mockReset().mockResolvedValue();
      Object.defineProperty(navigator, 'share', {
        configurable: true,
        value: share,
      });
      setPointer('coarse');
    });

    afterEach(() => {
      Reflect.deleteProperty(navigator, 'share');
      vi.unstubAllGlobals();
    });

    it('should open it with the result on a phone', async () => {
      const user = userEvent.setup();
      render(<ShareButton text="挑戰失敗" onAnnounce={vi.fn()} />);
      const copy = vi.spyOn(navigator.clipboard, 'writeText');

      await user.click(getShare());

      expect(share).toHaveBeenCalledExactlyOnceWith({ text: '挑戰失敗' });
      expect(copy).not.toHaveBeenCalled();
    });

    it('should copy on a computer all the same', async () => {
      const user = userEvent.setup();
      setPointer('fine');
      render(<ShareButton text="挑戰失敗" onAnnounce={vi.fn()} />);

      await user.click(getShare());

      expect(share).not.toHaveBeenCalled();
      expect(await navigator.clipboard.readText()).toBe('挑戰失敗');
    });

    it('should stay as it is once the reader closes it', async () => {
      const user = userEvent.setup();
      share.mockRejectedValue(new DOMException('Closed', 'AbortError'));
      render(<ShareButton text="挑戰失敗" onAnnounce={vi.fn()} />);

      await user.click(getShare());
      await user.click(getShare());

      expect(share).toHaveBeenCalledTimes(2);
    });

    it('should copy from then on where it fails', async () => {
      const user = userEvent.setup();
      share.mockRejectedValue(new DOMException('Denied', 'NotAllowedError'));
      render(<ShareButton text="挑戰失敗" onAnnounce={vi.fn()} />);

      await user.click(getShare());
      await user.click(getShare());

      expect(share).toHaveBeenCalledTimes(1);
      expect(await navigator.clipboard.readText()).toBe('挑戰失敗');
    });
  });
});
