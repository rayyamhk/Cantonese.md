import { renderToString } from 'react-dom/server';
import ToJyutping from 'to-jyutping';
import { describe, expect, it } from 'vitest';
import {
  JyutpingReference,
  TONES,
  TRICKY_SPELLINGS,
} from '@/components/features/jyutpingPractice/JyutpingReference';
import { render, screen, within } from '@/testing/test-utils';

describe('JyutpingReference', () => {
  // Like every section of the site: found by its heading, not as a landmark
  it('should always show, under its own heading, with nothing to open', () => {
    render(<JyutpingReference />);

    expect(
      screen.getByRole('heading', { level: 2, name: '粵拼對照表' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('should show all of it in the page HTML', () => {
    const html = renderToString(<JyutpingReference />);

    expect(html).toContain('粵拼對照表');
    expect(html).toContain('詩');
    expect(html).toContain('si1');
    expect(html).toContain('j 讀英文 y 嘅音，唔係 z。');
    expect(html).toContain('https://lshk.org/jyutping-scheme/');
  });

  it('should show the six tones', () => {
    render(<JyutpingReference />);

    const tones = screen.getByRole('table', { name: '六個聲調' });
    const rows = within(tones).getAllByRole('row');
    expect(rows.map((row) => row.textContent)).toEqual([
      '聲調123456',
      '字詩史試時市事',
      '粵拼si1si2si3si4si5si6',
    ]);
  });

  it('should show the spellings readers trip on, with a tip and examples', () => {
    render(<JyutpingReference />);

    const spellings = screen.getByRole('table', { name: '易錯嘅拼法' });
    const row = within(spellings).getByRole('row', { name: /^z、c、s 定 j/ });
    expect(row).toHaveTextContent('j 讀英文 y 嘅音，唔係 z。');
    expect(row).toHaveTextContent('之zi1衣ji1字zi6二ji6');
    expect(
      within(spellings)
        .getAllByRole('rowheader')
        .map((header) => header.textContent),
    ).toEqual([
      expect.stringMatching(/^z、c、s 定 j/),
      expect.stringMatching(/^oe 定 eo/),
      expect.stringMatching(/^yu/),
      expect.stringMatching(/^aa 定 a/),
      expect.stringMatching(/^-p、-t、-k 結尾/),
    ]);
  });

  // A typo in the table would teach a wrong spelling
  it.each([...TONES, ...TRICKY_SPELLINGS.flatMap(({ examples }) => examples)])(
    'should read $character as $syllable, as to-jyutping does',
    ({ character, syllable }) => {
      expect(ToJyutping.getJyutpingList(character)).toEqual([
        [character, syllable],
      ]);
    },
  );

  it("should link to LSHK's full Jyutping chart", () => {
    render(<JyutpingReference />);

    expect(
      screen.getByRole('link', { name: /完整粵拼表（香港語言學學會）/ }),
    ).toHaveAttribute('href', 'https://lshk.org/jyutping-scheme/');
  });
});
