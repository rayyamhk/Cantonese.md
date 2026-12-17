import { describe, expect, it } from 'vitest';
import {
  ENTERING_TONES,
  findChange,
  splitFinal,
  splitSyllable,
  TONES,
} from './syllableParts';

describe('splitSyllable', () => {
  it.each([
    ['maau1', { initial: 'm', final: 'aau', tone: '1' }],
    ['gwok3', { initial: 'gw', final: 'ok', tone: '3' }],
    ['kwong4', { initial: 'kw', final: 'ong', tone: '4' }],
    ['ngo5', { initial: 'ng', final: 'o', tone: '5' }],
    ['jyut6', { initial: 'j', final: 'yut', tone: '6' }],
    ['oi3', { initial: '', final: 'oi', tone: '3' }],
    ['aa1', { initial: '', final: 'aa', tone: '1' }],
    ['m4', { initial: '', final: 'm', tone: '4' }],
    ['ng5', { initial: '', final: 'ng', tone: '5' }],
    ['hm4', { initial: 'h', final: 'm', tone: '4' }],
  ])('should split %s', (syllable, parts) => {
    expect(splitSyllable(syllable)).toEqual(parts);
  });
});

describe('splitFinal', () => {
  it.each([
    ['aang', { nucleus: 'aa', coda: 'ng' }],
    ['ang', { nucleus: 'a', coda: 'ng' }],
    ['aa', { nucleus: 'aa', coda: '' }],
    ['eoi', { nucleus: 'eo', coda: 'i' }],
    ['oek', { nucleus: 'oe', coda: 'k' }],
    ['yut', { nucleus: 'yu', coda: 't' }],
    ['eu', { nucleus: 'e', coda: 'u' }],
    ['m', { nucleus: 'm', coda: '' }],
    ['ng', { nucleus: 'ng', coda: '' }],
  ])('should split %s', (final, parts) => {
    expect(splitFinal(final)).toEqual(parts);
  });
});

describe('findChange', () => {
  it.each([
    ['maau1', 'gaau1', { part: 'initial', from: 'm', to: 'g' }],
    ['gaau1', 'gaau2', { part: 'tone', from: '1', to: '2' }],
    ['gaau2', 'gau2', { part: 'final', from: 'aau', to: 'au' }],
    ['kok3', 'gwok3', { part: 'initial', from: 'k', to: 'gw' }],
    ['o4', 'ngo4', { part: 'initial', from: '', to: 'ng' }],
    ['ng4', 'm4', { part: 'final', from: 'ng', to: 'm' }],
  ])('should find one part from %s to %s', (from, to, change) => {
    expect(findChange(from, to)).toEqual(change);
  });

  it.each([
    ['maau1', 'maau1', 'nothing'],
    ['sam1', 'tin1', 'two parts'],
    ['maau1', 'gau2', 'three parts'],
    ['ng4', 'ngo4', 'two parts, as syllabic ng is a final'],
  ])('should find none from %s to %s: %s', (from, to) => {
    expect(findChange(from, to)).toBeUndefined();
  });
});

describe('TONES', () => {
  it('should name each tone by its group and 平, 上 or 去', () => {
    expect(TONES.map(({ tone, group, name }) => [tone, group, name])).toEqual([
      [1, 'yin', '陰平'],
      [2, 'yin', '陰上'],
      [3, 'yin', '陰去'],
      [4, 'yang', '陽平'],
      [5, 'yang', '陽上'],
      [6, 'yang', '陽去'],
    ]);
  });

  // The common modern Hong Kong values, as 粵拼對照表 draws them
  it('should give each tone its pitch', () => {
    expect(TONES.map(({ pitch }) => pitch)).toEqual([
      '55',
      '35',
      '33',
      '21',
      '23',
      '22',
    ]);
  });
});

// 入聲 have the pitch of tones 1, 3 and 6, only cut short by -p, -t or -k
describe('ENTERING_TONES', () => {
  it('should give the three 入聲, each with the pitch of its tone', () => {
    expect(
      ENTERING_TONES.map(({ tone, character, syllable, name, pitch }) => [
        tone,
        character,
        syllable,
        name,
        pitch,
      ]),
    ).toEqual([
      [1, '色', 'sik1', '陰入', '5'],
      [3, '錫', 'sek3', '中入', '3'],
      [6, '食', 'sik6', '陽入', '2'],
    ]);
  });
});
