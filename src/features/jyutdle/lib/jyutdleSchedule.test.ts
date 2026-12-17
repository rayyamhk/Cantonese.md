import { describe, expect, it } from 'vitest';
import {
  formatTarget,
  getEligibleTargets,
  getScheduledTarget,
  isEligibleJyutdleLength,
  parseTarget,
  type JyutdleSchedule,
} from './jyutdleSchedule';

describe('jyutdleSchedule helpers', () => {
  it('should format and parse targets', () => {
    expect(formatTarget({ character: '餐', syllable: 'caan1' })).toBe(
      '餐 caan1',
    );
    expect(parseTarget('餐 caan1')).toEqual({
      character: '餐',
      syllable: 'caan1',
    });
  });

  it('should only accept lengths 3 through 6 as eligible targets', () => {
    expect(isEligibleJyutdleLength('m4')).toBe(false);
    expect(isEligibleJyutdleLength('si1')).toBe(true);
    expect(isEligibleJyutdleLength('zou2')).toBe(true);
    expect(isEligibleJyutdleLength('caan1')).toBe(true);
    expect(isEligibleJyutdleLength('goeng1')).toBe(true);
    expect(isEligibleJyutdleLength('ngaang6')).toBe(false);
  });

  it('should filter eligible targets to non-null length 3–6 entries', () => {
    const targets = getEligibleTargets({
      m4: '唔',
      si1: '詩',
      aa5: null,
      caan1: '餐',
      goeng1: '薑',
      ngaang6: '硬',
    });

    expect(targets).toEqual([
      { character: '詩', syllable: 'si1' },
      { character: '餐', syllable: 'caan1' },
      { character: '薑', syllable: 'goeng1' },
    ]);
  });

  it('should skip shown syllables that 粵拼對照表 cannot build', () => {
    const targets = getEligibleTargets({
      caan1: '餐',
      gep6: '夾',
      meu1: '喵',
    });

    expect(targets).toEqual([{ character: '餐', syllable: 'caan1' }]);
  });

  it('should look up a scheduled target with fallback past the end', () => {
    const schedule: JyutdleSchedule = {
      '2026-12-14': '餐 caan1',
      '2027-01-01': '早 zou2',
    };

    expect(getScheduledTarget(schedule, '2026-12-14')).toEqual({
      character: '餐',
      syllable: 'caan1',
    });
    expect(getScheduledTarget(schedule, '2028-01-01')).toEqual({
      character: '早',
      syllable: 'zou2',
    });
    expect(getScheduledTarget({}, '2026-12-14')).toBeUndefined();
  });
});
