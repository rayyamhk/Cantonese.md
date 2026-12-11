import { describe, expect, it } from 'vitest';
import { render, screen } from '@/testing/test-utils';
import { JyutpingAccuracyNote } from './JyutpingAccuracyNote';

describe('JyutpingAccuracyNote', () => {
  it('should note that the Jyutping is made by a program and may be wrong', () => {
    render(<JyutpingAccuracyNote />);

    expect(
      screen.getByText('粵拼由程式自動生成，未必完全準確，多音字尤其要留意。'),
    ).toBeInTheDocument();
    expect(screen.getByText('註：')).toBeInTheDocument();
  });
});
