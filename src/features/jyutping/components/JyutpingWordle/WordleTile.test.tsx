import { describe, expect, it } from 'vitest';
import { render, screen } from '@/testing/test-utils';
import { getBoardTileSize, WordleTile } from './WordleTile';

describe('WordleTile', () => {
  it('should map board target lengths to responsive tile sizes', () => {
    expect(getBoardTileSize(3)).toBe('board-4');
    expect(getBoardTileSize(4)).toBe('board-4');
    expect(getBoardTileSize(5)).toBe('board-5');
    expect(getBoardTileSize(6)).toBe('board-6');
  });

  it('should render an evaluated tone tile with its 陰／陽 mark and accessible label', () => {
    render(
      <WordleTile
        char="2"
        status="present"
        isTone
        toneGroup="yin"
        size="board-5"
      />,
    );

    const tile = screen.getByLabelText('第 2 聲（陰調），同組聲調');
    expect(tile).toHaveTextContent('2');
    expect(tile).toHaveTextContent('陰');
  });

  it('should render digraph bars on evaluated or filled draft tiles, but never on empty slots', () => {
    const { container, rerender } = render(
      <WordleTile char="" digraph="start" size="board-5" />,
    );
    expect(container.querySelector('[data-digraph]')).toBeNull();

    rerender(<WordleTile char="a" digraph="start" size="board-5" />);
    expect(container.querySelector('[data-digraph="start"]')).not.toBeNull();

    rerender(<WordleTile char="a" status="correct" digraph="end" size="sm" />);
    expect(container.querySelector('[data-digraph="end"]')).not.toBeNull();
  });

  it('should show the 調 placeholder on an empty tone slot', () => {
    const { container } = render(<WordleTile char="" isTone size="md" />);
    expect(container).toHaveTextContent('調');
  });
});
