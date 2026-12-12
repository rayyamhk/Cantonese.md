import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  finish,
  getAnnouncement,
  midnight,
  moveTo,
  setUpLadderPage,
  user,
  wait,
} from '@/testing/ladderPage';
import { render, screen } from '@/testing/test-utils';
import { JyutpingLadder } from './JyutpingLadder';

vi.mock(
  '@/features/jyutping/lib/ladderSyllables',
  () => import('@/testing/mocks/ladderPage'),
);

setUpLadderPage();

describe('LadderShareButton', () => {
  const getShare = () => screen.getByRole('button', { name: '分享成績' });

  it('should copy the result to share, and say so', async () => {
    render(<JyutpingLadder />);
    await screen.findByRole('textbox');
    await user.click(screen.getByRole('button', { name: '提示' }));
    wait(83_000);
    await finish();
    // It is of the ladder's own day, however late
    moveTo(midnight);

    await user.click(getShare());

    const text = await navigator.clipboard.readText();
    expect(text.split('\n').slice(1, 5)).toEqual([
      '第 345 題・2026年12月11日',
      '貓 → 狗',
      '🟦🟨🟩',
      '行咗 3 步（最少步數）・⏱️ 1:23・💡 1 次提示',
    ]);
    expect(screen.getByRole('button', { name: '已複製' })).toBeInTheDocument();
    expect(getAnnouncement()).toHaveTextContent('已複製');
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

    const open = async () => {
      render(<JyutpingLadder />);
      await screen.findByRole('textbox');
      await user.click(screen.getByRole('button', { name: '睇答案' }));
    };

    it('should open it with the result on a phone', async () => {
      await open();
      const copy = vi.spyOn(navigator.clipboard, 'writeText');

      await user.click(getShare());

      expect(share).toHaveBeenCalledExactlyOnceWith({
        text: expect.stringContaining('🏳️ 睇咗答案・💡 冇用提示') as string,
      });
      expect(copy).not.toHaveBeenCalled();
    });

    it('should copy on a computer all the same', async () => {
      setPointer('fine');
      await open();

      await user.click(getShare());

      expect(share).not.toHaveBeenCalled();
      expect(await navigator.clipboard.readText()).toContain('睇咗答案');
    });

    it('should stay as it is once the reader closes it', async () => {
      share.mockRejectedValue(new DOMException('Closed', 'AbortError'));
      await open();

      await user.click(getShare());
      await user.click(getShare());

      expect(share).toHaveBeenCalledTimes(2);
    });

    it('should copy from then on where it fails', async () => {
      share.mockRejectedValue(new DOMException('Denied', 'NotAllowedError'));
      await open();

      await user.click(getShare());
      await user.click(getShare());

      expect(share).toHaveBeenCalledTimes(1);
      expect(await navigator.clipboard.readText()).toContain('睇咗答案');
    });
  });
});
