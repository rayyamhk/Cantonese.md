import ToJyutping from 'to-jyutping';
import { describe, expect, it } from 'vitest';
import type { JyutpingConverter } from '@/lib/jyutpingConverter';
import { convert, type Segment } from './jyutpingConversion';

// The reading to-jyutping picks, then every candidate in its order
const dictionary: Record<string, [string, ...string[]]> = {
  我: ['ngo5', 'ngo5'],
  哋: ['dei6', 'dei6'],
  去: ['heoi3', 'heoi3'],
  銀: ['ngan4', 'ngan4', 'ngan2'],
  行: ['hong4', 'haang4', 'hong4', 'hang4'],
  好: ['hou2', 'hou2', 'hou3'],
  佢: ['keoi5', 'keoi5'],
  話: ['waa6', 'waa6', 'waa2'],
  處: ['cyu5', 'cyu3', 'cyu5'],
};

// Like to-jyutping: one pair for each character, as written
const converter: JyutpingConverter = {
  getJyutpingList: (text) =>
    Array.from(text, (character) => [
      character,
      dictionary[character]?.[0] ?? null,
    ]),
  getJyutpingCandidates: (text) =>
    Array.from(text, (character) => [
      character,
      dictionary[character]?.slice(1) ?? [],
    ]),
};

const noChoices = new Map<number, string>();

const plainLine = (text: string) =>
  convert(text, converter, noChoices).plainLine;

const characters = (segments: Segment[]) =>
  segments.filter((segment) => segment.type === 'character');

describe('convert', () => {
  describe('the plain line', () => {
    it('should separate syllables with single spaces', () => {
      expect(plainLine('我哋去銀行')).toBe('ngo5 dei6 heoi3 ngan4 hong4');
    });

    it('should keep English and digits as typed, a space from the syllables', () => {
      expect(plainLine('我哋Hello 123去')).toBe('ngo5 dei6 Hello 123 heoi3');
    });

    it('should turn Chinese punctuation into ASCII, after the word before it', () => {
      expect(plainLine('我，哋。去！好？行、銀：佢；話')).toBe(
        'ngo5, dei6. heoi3! hou2? hong4, ngan4: keoi5; waa6',
      );
    });

    it('should open quotes and brackets before the word after them', () => {
      expect(plainLine('佢話「好」，（我）『行』')).toBe(
        'keoi5 waa6 "hou2", (ngo5) "hong4"',
      );
    });

    it('should treat ASCII punctuation between characters as punctuation', () => {
      expect(plainLine('我,哋 (去)')).toBe('ngo5, dei6 (heoi3)');
    });

    it('should keep the punctuation inside English and numbers', () => {
      expect(plainLine('3.14 e.g. 好')).toBe('3.14 e.g. hou2');
    });

    it('should give the example of the spec', () => {
      expect(plainLine('我哋去銀行，Hello 123！')).toBe(
        'ngo5 dei6 heoi3 ngan4 hong4, Hello 123!',
      );
    });

    it('should keep line breaks, and collapse other spaces', () => {
      expect(plainLine('我  哋\n\n去 \n 好')).toBe('ngo5 dei6\n\nheoi3\nhou2');
    });

    it('should leave a character with no reading as the character', () => {
      expect(plainLine('我龘哋')).toBe('ngo5 龘 dei6');
    });

    it('should be empty for no text', () => {
      expect(plainLine('')).toBe('');
    });
  });

  describe('the segments', () => {
    it('should give each Chinese character its reading and candidates', () => {
      const { segments } = convert('銀行', converter, noChoices);

      expect(segments).toEqual([
        {
          type: 'character',
          index: 0,
          character: '銀',
          reading: 'ngan4',
          candidates: ['ngan4', 'ngan2'],
        },
        {
          type: 'character',
          index: 1,
          character: '行',
          reading: 'hong4',
          candidates: ['haang4', 'hong4', 'hang4'],
        },
      ]);
    });

    it('should keep everything else as text, as typed', () => {
      const { segments } = convert('我 Hi，\n龘好', converter, noChoices);

      expect(segments).toEqual([
        expect.objectContaining({ type: 'character', character: '我' }),
        { type: 'text', text: ' Hi，\n龘' },
        expect.objectContaining({ type: 'character', character: '好' }),
      ]);
    });

    it("should keep to-jyutping's pick even when it's not its first candidate", () => {
      const [segment] = characters(
        convert('處', converter, noChoices).segments,
      );

      expect(segment).toMatchObject({
        reading: 'cyu5',
        candidates: ['cyu3', 'cyu5'],
      });
    });

    it('should number the characters by where they are in the text', () => {
      const { segments } = convert('我 好\n行', converter, noChoices);

      expect(characters(segments).map(({ index }) => index)).toEqual([0, 2, 4]);
    });
  });

  describe('a choice', () => {
    it('should change the reading of its character in both views', () => {
      const choices = new Map([[2, 'haang4']]);
      const { segments, plainLine } = convert('去銀行', converter, choices);

      expect(characters(segments).map(({ reading }) => reading)).toEqual([
        'heoi3',
        'ngan4',
        'haang4',
      ]);
      expect(plainLine).toBe('heoi3 ngan4 haang4');
    });

    it('should change only the character it was made for', () => {
      const choices = new Map([[1, 'haang4']]);

      expect(convert('行行', converter, choices).plainLine).toBe(
        'hong4 haang4',
      );
    });

    it('should be ignored if it is not a candidate of that character', () => {
      const choices = new Map([[0, 'haang4']]);

      expect(convert('我', converter, choices).plainLine).toBe('ngo5');
    });
  });

  it('should read 行 by its context with to-jyutping itself', () => {
    expect(convert('銀行行街', ToJyutping, noChoices).plainLine).toBe(
      'ngan4 hong4 haang4 gaai1',
    );
  });
});
