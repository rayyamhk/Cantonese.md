import { describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import {
  buildJyutdleDictionary,
  createJyutdle,
  submitGuess,
} from '@/features/jyutping/lib/jyutdle';
import { render, screen } from '@/testing/test-utils';
import { JyutdleEnd } from './JyutdleEnd';

describe('JyutdleEnd', () => {
  it('should render win heading, answer parts, share button, and report link', async () => {
    const dict = buildJyutdleDictionary({
      saan1: { shown: '山', characters: '山' },
    });
    const target = { character: '山', syllable: 'saan1' };
    const won = submitGuess(createJyutdle(target), 'saan1', dict).state;
    const onAnnounce = vi.fn();
    const user = userEvent.setup();

    render(
      <JyutdleEnd
        day="2026-12-14"
        state={won}
        onAnnounce={onAnnounce}
        onNewDay={vi.fn()}
      />,
    );

    expect(screen.getByText('估中咗！用咗 1 次')).toBeVisible();
    expect(screen.getByText('山')).toBeVisible();
    expect(screen.getByText('saan1')).toBeVisible();
    expect(screen.getByText('聲母：s ・ 韻母：aan ・ 第 1 聲')).toBeVisible();
    expect(
      screen.getByRole('link', { name: '讀音有錯？話我哋知' }),
    ).toBeVisible();

    await user.click(screen.getByRole('button', { name: '分享成績' }));
    expect(onAnnounce).toHaveBeenCalled();
  });

  it('should show loss heading and 冇 for an onsetless syllable', () => {
    const lost = {
      target: { character: '鴨', syllable: 'aap3' },
      guesses: [],
      status: 'lost' as const,
    };

    render(
      <JyutdleEnd
        day="2026-12-14"
        state={lost}
        onAnnounce={vi.fn()}
        onNewDay={vi.fn()}
      />,
    );

    expect(screen.getByText('差少少，聽日再挑戰！')).toBeVisible();
    expect(screen.getByText('聲母：冇 ・ 韻母：aap ・ 第 3 聲')).toBeVisible();
  });
});
