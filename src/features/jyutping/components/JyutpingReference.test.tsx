import { renderToString } from 'react-dom/server';
import ToJyutping from 'to-jyutping';
import { describe, expect, it } from 'vitest';
import {
  FINAL_ROWS,
  INITIALS,
  TONES,
} from '@/features/jyutping/lib/jyutpingChart';
import { splitSyllable } from '@/features/jyutping/lib/syllableParts';
import { render, screen, within } from '@/testing/test-utils';
import { JyutpingReference } from './JyutpingReference';

const finals = FINAL_ROWS.flatMap(({ finals }) => finals);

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

  // So that on a phone, where they stack, the tones come first
  it('should show the tones, then the initials, then the finals', () => {
    render(<JyutpingReference />);

    const tones = screen.getByRole('table', { name: '六個聲調' });
    const initials = screen.getByRole('list', { name: '聲母' });
    const finals = screen.getByRole('table', { name: '韻母' });
    expect(tones.compareDocumentPosition(initials)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(initials.compareDocumentPosition(finals)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it('should show all of it in the page HTML', () => {
    const html = renderToString(<JyutpingReference />);

    expect(html).toContain('粵拼對照表');
    expect(html).toContain('爸');
    expect(html).toContain('gaai1');
    expect(html).toContain('詩');
    expect(html).toContain('https://lshk.org/jyutping-scheme/');
  });

  it('should show the 19 initials and no initial, each with an example', () => {
    render(<JyutpingReference />);

    const initials = screen.getByRole('list', { name: '聲母' });
    expect(
      within(initials)
        .getAllByRole('listitem')
        .map((initial) => initial.textContent),
    ).toEqual([
      ...['b爸 baa1', 'p怕 paa3', 'm媽 maa1', 'f花 faa1'],
      ...['d打 daa2', 't他 taa1', 'n拿 naa4', 'l啦 laa1'],
      ...['g家 gaa1', 'k卡 kaa1', 'ng牙 ngaa4', 'h蝦 haa1'],
      ...['gw瓜 gwaa1', 'kw誇 kwaa1', 'w蛙 waa1', '冇鴉 aa1'],
      ...['z渣 zaa1', 'c茶 caa4', 's沙 saa1', 'j也 jaa5'],
    ]);
  });

  it('should show the finals by their vowel, each with an example', () => {
    render(<JyutpingReference />);

    const table = screen.getByRole('table', { name: '韻母' });
    expect(
      within(table)
        .getAllByRole('rowheader')
        .map((header) => header.textContent),
    ).toEqual(['aa', 'a', 'e', 'i', 'o', 'u', 'oe', 'eo', 'yu', '鼻音']);
    expect(
      within(table)
        .getAllByRole('listitem')
        .map((final) => final.textContent),
    ).toEqual(
      expect.arrayContaining(['aai街 gaai1', 'eoi水 seoi2', 'ng五 ng5']),
    );
    expect(within(table).getAllByRole('listitem')).toHaveLength(53);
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

  // A typo in the table would teach a wrong spelling
  it.each([
    ...TONES,
    ...INITIALS.map(({ example }) => example),
    ...finals.map(({ example }) => example),
  ])(
    'should read $character as $syllable, as to-jyutping does',
    ({ character, syllable }) => {
      expect(ToJyutping.getJyutpingList(character)).toEqual([
        [character, syllable],
      ]);
    },
  );

  it.each(INITIALS)(
    'should give an example of the initial $initial',
    ({ initial, example }) => {
      expect(splitSyllable(example.syllable).initial).toBe(initial);
    },
  );

  it.each(finals)(
    'should give an example of the final $final',
    ({ final, example }) => {
      expect(splitSyllable(example.syllable).final).toBe(final);
    },
  );

  it('should show each final once', () => {
    const names = finals.map(({ final }) => final);

    expect(new Set(names).size).toBe(names.length);
  });

  it("should link to LSHK's full Jyutping chart", () => {
    render(<JyutpingReference />);

    expect(
      screen.getByRole('link', { name: /完整粵拼表（香港語言學學會）/ }),
    ).toHaveAttribute('href', 'https://lshk.org/jyutping-scheme/');
  });
});
