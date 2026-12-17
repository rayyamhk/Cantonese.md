import { describe, expect, it } from 'vitest';
import { render, screen } from '@/testing/test-utils';
import { JyutpingAccuracyNote } from './JyutpingAccuracyNote';

describe('JyutpingAccuracyNote', () => {
  it('should note that the Jyutping is made by a program and may be wrong', () => {
    render(<JyutpingAccuracyNote />);

    // The icon says it is a note, so the text needs no 註：
    expect(screen.getByRole('note')).toHaveTextContent(
      /^粵拼係程式自動整嘅，未必全啱，多音字要特別留意。$/,
    );
  });
});
