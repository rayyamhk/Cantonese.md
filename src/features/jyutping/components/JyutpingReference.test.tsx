import { renderToString } from 'react-dom/server';
import ToJyutping from 'to-jyutping';
import { afterEach, describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { FINAL_ROWS, INITIALS } from '@/features/jyutping/lib/jyutpingChart';
import {
  ENTERING_TONES,
  splitSyllable,
  TONES,
} from '@/features/jyutping/lib/syllableParts';
import { useSyllableAudio } from '@/lib/syllableAudio';
import { mockVoice } from '@/testing/mocks/voice';
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  within,
} from '@/testing/test-utils';
import { JyutpingReference } from './JyutpingReference';

const finals = FINAL_ROWS.flatMap(({ finals }) => finals);

describe('JyutpingReference', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  // Like every section of the site: found by its heading, not as a landmark
  it('should always show, under its own heading, with nothing to open', () => {
    render(<JyutpingReference />);

    expect(
      screen.getByRole('heading', { level: 2, name: '粵拼對照表' }),
    ).toBeInTheDocument();
    expect(screen.getByText('撳任何一個字聽讀音')).toBeInTheDocument();
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
    expect(document.querySelector('[aria-expanded]')).not.toBeInTheDocument();
  });

  // So that on a phone, where they stack, the tones come first
  it('should show the tones, then the initials, then the finals', () => {
    render(<JyutpingReference />);

    const tones = screen.getByRole('list', { name: '六個聲調' });
    const initials = screen.getByRole('list', { name: '聲母' });
    const finals = screen.getByRole('group', { name: '韻母' });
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
    expect(html).toContain('陰平');
    expect(html).toContain('陰入');
    expect(html).toContain('<svg');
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

    const finals = screen.getByRole('group', { name: '韻母' });
    expect(
      within(finals)
        .getAllByRole('list')
        .map(
          (group) =>
            document.getElementById(group.getAttribute('aria-labelledby')!)
              ?.textContent,
        ),
    ).toEqual(['aa', 'a', 'e', 'i', 'o', 'u', 'oe', 'eo', 'yu', '鼻音']);
    expect(
      within(finals)
        .getAllByRole('listitem')
        .map((final) => final.textContent),
    ).toEqual(
      expect.arrayContaining(['aai街 gaai1', 'eoi水 seoi2', 'ng五 ng5']),
    );
    expect(within(finals).getAllByRole('listitem')).toHaveLength(53);
  });

  it('should show the six tones', () => {
    render(<JyutpingReference />);

    const tones = screen.getByRole('list', { name: '六個聲調' });
    expect(
      within(tones)
        .getAllByRole('listitem')
        .map((tone) => tone.textContent),
    ).toEqual([
      ...['1詩si1陰平', '2史si2陰上', '3試si3陰去'],
      ...['4時si4陽平', '5市si5陽上', '6事si6陽去'],
    ]);
  });

  // Under the tone of the same pitch, so that 色 sik1 sits under 詩 si1
  it('should show the three 入聲 under tones 1, 3 and 6', () => {
    render(<JyutpingReference />);

    const tones = screen.getByRole('list', { name: '六個聲調' });
    const entering = screen.getByRole('list', { name: '入聲' });
    expect(tones.compareDocumentPosition(entering)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(
      within(entering)
        .getAllByRole('listitem')
        .map((tone) => tone.textContent),
    ).toEqual(['1色sik1陰入', '3錫sek3中入', '6食sik6陽入']);
    within(entering)
      .getAllByRole('listitem')
      .forEach((tone) => {
        expect(tone.querySelector('svg')).toHaveAttribute(
          'aria-hidden',
          'true',
        );
      });
    expect(screen.getByText(/-p、-t、-k 收尾/)).toBeInTheDocument();
  });

  it('should play a 入聲 tile and highlight it', async () => {
    const voice = mockVoice();
    const user = userEvent.setup();
    render(<JyutpingReference />);

    const sik1 = screen.getByRole('button', {
      name: '聽「色」第 1 聲，陰入，5，sik1 讀音',
    });
    await user.click(sik1);

    expect(voice.getSaid()).toEqual(['sik1']);
    expect(sik1).toHaveAttribute('data-playing', '');
  });

  // The line is a picture of the pitch, which the label already says
  it('should draw the pitch of each tone, hidden from screen readers', () => {
    render(<JyutpingReference />);

    const tones = screen.getByRole('list', { name: '六個聲調' });
    const lines = within(tones)
      .getAllByRole('listitem')
      .map((tone) => tone.querySelector('svg'));
    expect(lines).toHaveLength(6);
    lines.forEach((line) => {
      expect(line).toHaveAttribute('aria-hidden', 'true');
    });
  });

  it('should play any tone, initial, or final tile and highlight only the active tile', async () => {
    const voice = mockVoice();
    const user = userEvent.setup();
    render(<JyutpingReference />);

    expect(voice.getSaid()).toEqual([]);

    const toneOne = screen.getByRole('button', {
      name: '聽「詩」第 1 聲，陰平，55，si1 讀音',
    });
    const finalI = screen.getByRole('button', { name: '聽「詩」si1 讀音' });
    const initialB = screen.getByRole('button', { name: '聽「爸」baa1 讀音' });

    // Tone 1 and final i share si1, so only the clicked tile highlights
    await user.click(toneOne);
    expect(voice.getSaid()).toEqual(['si1']);
    expect(toneOne).toHaveAttribute('data-playing', '');
    expect(finalI).not.toHaveAttribute('data-playing');

    // Clicking another tile stops the first and moves the highlight
    await user.click(initialB);
    expect(voice.getCutShort()).toEqual(['si1']);
    expect(voice.getSaid()).toEqual(['si1', 'baa1']);
    expect(toneOne).not.toHaveAttribute('data-playing');
    expect(initialB).toHaveAttribute('data-playing', '');

    // Highlight clears once the clip ends
    act(() => voice.end());
    expect(initialB).not.toHaveAttribute('data-playing');

    // Clicking a final tile plays its example
    await user.click(finalI);
    expect(voice.getSaid()).toEqual(['si1', 'baa1', 'si1']);
    expect(finalI).toHaveAttribute('data-playing', '');

    // Audio started elsewhere on the page interrupts and clears the highlight
    const elsewhere = renderHook(() => useSyllableAudio());
    act(() => elsewhere.result.current.play(['hong4']));
    expect(finalI).not.toHaveAttribute('data-playing');
  });

  it('should play the six tones, then the three 入聲, with 聽聲調, lighting each tile in turn', () => {
    vi.useFakeTimers();
    const voice = mockVoice();
    render(<JyutpingReference />);

    const playAll = screen.getByRole('button', { name: '聽聲調' });
    const allTones = [...TONES, ...ENTERING_TONES];
    const toneButtons = allTones.map(
      ({ tone, character, syllable, name, pitch }) =>
        screen.getByRole('button', {
          name: `聽「${character}」第 ${tone} 聲，${name}，${pitch}，${syllable} 讀音`,
        }),
    );

    fireEvent.click(playAll);

    for (let index = 0; index < allTones.length; index++) {
      expect(voice.getSaid()).toEqual(
        allTones.slice(0, index + 1).map(({ syllable }) => syllable),
      );
      toneButtons.forEach((button, buttonIndex) => {
        if (buttonIndex === index) {
          expect(button).toHaveAttribute('data-playing', '');
        } else {
          expect(button).not.toHaveAttribute('data-playing');
        }
      });

      act(() => {
        voice.end();
        if (index + 1 < allTones.length) {
          vi.advanceTimersByTime(100);
        }
      });
    }

    toneButtons.forEach((button) => {
      expect(button).not.toHaveAttribute('data-playing');
    });
  });

  it('should restart 聽聲調 from tone 1 when pressed again, and stop when interrupted', () => {
    vi.useFakeTimers();
    const voice = mockVoice();
    render(<JyutpingReference />);

    const playAll = screen.getByRole('button', { name: '聽聲調' });
    const toneOne = screen.getByRole('button', {
      name: '聽「詩」第 1 聲，陰平，55，si1 讀音',
    });
    const toneTwo = screen.getByRole('button', {
      name: '聽「史」第 2 聲，陰上，35，si2 讀音',
    });
    const initialB = screen.getByRole('button', { name: '聽「爸」baa1 讀音' });

    fireEvent.click(playAll);
    act(() => {
      voice.end();
      vi.advanceTimersByTime(100);
    });
    expect(toneTwo).toHaveAttribute('data-playing', '');

    // Pressing 聽聲調 again restarts from tone 1
    fireEvent.click(playAll);
    expect(voice.getSaid()).toEqual(['si1', 'si2', 'si1']);
    expect(toneOne).toHaveAttribute('data-playing', '');
    expect(toneTwo).not.toHaveAttribute('data-playing');

    // Tapping an individual tile interrupts the sequence
    fireEvent.click(initialB);
    expect(toneOne).not.toHaveAttribute('data-playing');
    expect(initialB).toHaveAttribute('data-playing', '');
    expect(voice.getSaid()).toEqual(['si1', 'si2', 'si1', 'baa1']);
  });

  it('should stop 聽聲調 quietly and clear the highlight when a clip fails', () => {
    vi.useFakeTimers();
    const voice = mockVoice();
    render(<JyutpingReference />);

    const toneOne = screen.getByRole('button', {
      name: '聽「詩」第 1 聲，陰平，55，si1 讀音',
    });

    fireEvent.click(screen.getByRole('button', { name: '聽聲調' }));
    expect(toneOne).toHaveAttribute('data-playing', '');
    act(() => voice.fail());
    act(() => vi.runAllTimers());

    expect(toneOne).not.toHaveAttribute('data-playing');
    expect(voice.getSaid()).toEqual(['si1']);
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
