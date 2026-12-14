import { describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import {
  buildWordleDictionary,
  createWordle,
  submitGuess,
} from '@/features/jyutping/lib/jyutpingWordle';
import { render, screen } from '@/testing/test-utils';
import { WordleEnd } from './WordleEnd';

describe('WordleEnd', () => {
  it('should render featured character, homophones, tone family, minimal pairs, share button, and report link', async () => {
    const dict = buildWordleDictionary({
      山: ['saan1'],
      刪: ['saan1'],
      喰: ['saan1'],
    });
    const target = { character: '山', syllable: 'saan1' };
    const won = submitGuess(createWordle(target), 'saan1', dict).state;
    const onAnnounce = vi.fn();
    const user = userEvent.setup();

    render(
      <WordleEnd
        day="2026-12-14"
        state={won}
        dictionary={dict}
        onAnnounce={onAnnounce}
        next={<div>next-day</div>}
      />,
    );

    expect(screen.getByText('估中咗！用咗 1 / 6 次')).toBeVisible();
    expect(screen.getByText('聲母：s ・ 韻母：aan ・ 第 1 聲')).toBeVisible();
    expect(screen.getByText('同音字（saan1）')).toBeVisible();
    expect(screen.getByText('刪')).toBeVisible();
    expect(screen.queryByText('喰')).not.toBeInTheDocument();
    expect(screen.getByText('同音唔同調')).toBeVisible();
    expect(screen.getByText('易撈亂對比')).toBeVisible();
    expect(screen.getByText('三')).toBeVisible();
    expect(
      screen.getByRole('link', { name: '讀音有錯？話我哋知' }),
    ).toBeVisible();

    await user.click(screen.getByRole('button', { name: '分享成績' }));
    expect(onAnnounce).toHaveBeenCalled();
  });

  it('should omit the breakdown box when a target has no homophones, tone family, or minimal pairs', () => {
    const dict = buildWordleDictionary({ 啲: ['di1'] });
    const target = { character: '啲', syllable: 'di1' };
    const won = submitGuess(createWordle(target), 'di1', dict).state;

    const { container } = render(
      <WordleEnd
        day="2027-02-08"
        state={won}
        dictionary={dict}
        onAnnounce={vi.fn()}
        next={<div>next-day</div>}
      />,
    );

    expect(container.querySelector('.bg-muted\\/35')).toBeNull();
  });
});
