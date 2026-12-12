import { describe, expect, it, vi } from 'vitest';
import { setReply, setUpLadderPage, user } from '@/testing/ladderPage';
import { render, screen } from '@/testing/test-utils';
import { JyutpingLadder } from './JyutpingLadder';

vi.mock(
  '@/features/jyutping/lib/ladderSyllables',
  () => import('@/testing/mocks/ladderPage'),
);

setUpLadderPage();

describe('JyutpingLadder', () => {
  it('should show a placeholder until the readings arrive', () => {
    setReply('loading');
    render(<JyutpingLadder />);

    expect(document.querySelector('[data-slot=skeleton]')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it.each([
    ['readings', '/api/accepted-readings.json'],
    ['schedule', '/api/ladder-schedule.json'],
  ])(
    'should say so when the %s fail to load, and load them on 再試',
    async (_, file) => {
      setReply('failed', file);
      render(<JyutpingLadder />);

      expect(await screen.findByRole('alert')).toHaveTextContent('載入失敗');

      setReply('loaded');
      await user.click(screen.getByRole('button', { name: '再試' }));

      expect(await screen.findByRole('textbox')).toBeInTheDocument();
    },
  );
});
