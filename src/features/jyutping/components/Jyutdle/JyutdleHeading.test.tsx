import { describe, expect, it } from 'vitest';
import { render, screen } from '@/testing/test-utils';
import { jyutdleStatusColours } from './jyutdleColours';
import { JyutdleHeading } from './JyutdleHeading';

describe('JyutdleHeading', () => {
  it('should render an h1 named 粵拼Jyutdle with green 粵 and yellow 拼 tiles', () => {
    render(<JyutdleHeading />);

    const heading = screen.getByRole('heading', {
      level: 1,
      name: '粵拼Jyutdle',
    });
    expect(heading).toBeVisible();

    const yueTile = screen.getByText('粵');
    const pingTile = screen.getByText('拼');

    expect(yueTile).toHaveClass(jyutdleStatusColours.correct.tile);
    expect(pingTile).toHaveClass(jyutdleStatusColours.present.tile);
  });
});
