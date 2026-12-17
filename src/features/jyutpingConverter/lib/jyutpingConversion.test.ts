import ToJyutping from 'to-jyutping';
import { describe, expect, it } from 'vitest';
import type { JyutpingConverter } from '@/lib/jyutpingConverter';
import { convert } from './jyutpingConversion';

// The reading to-jyutping picks for each character
const dictionary: Record<string, string> = {
  我: 'ngo5',
  哋: 'dei6',
  去: 'heoi3',
  銀: 'ngan4',
  行: 'hong4',
  好: 'hou2',
  佢: 'keoi5',
  話: 'waa6',
};

// Like to-jyutping: one pair for each character, as written
const converter: JyutpingConverter = {
  getJyutpingList: (text) =>
    Array.from(text, (character) => [character, dictionary[character] ?? null]),
};

const plainLine = (text: string) => convert(text, converter).plainLine;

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
    it('should give each Chinese character its reading', () => {
      const { segments } = convert('銀行', converter);

      expect(segments).toEqual([
        { type: 'character', character: '銀', reading: 'ngan4' },
        { type: 'character', character: '行', reading: 'hong4' },
      ]);
    });

    it('should keep everything else as text, as typed', () => {
      const { segments } = convert('我 Hi，\n龘好', converter);

      expect(segments).toEqual([
        { type: 'character', character: '我', reading: 'ngo5' },
        { type: 'text', text: ' Hi，\n龘' },
        { type: 'character', character: '好', reading: 'hou2' },
      ]);
    });
  });

  it('should read 行 by its context with to-jyutping itself', () => {
    expect(convert('銀行行街', ToJyutping).plainLine).toBe(
      'ngan4 hong4 haang4 gaai1',
    );
  });
});
