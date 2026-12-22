import { describe, expect, it } from 'vitest';
import { createTestLookup } from '@/testing/mocks/syllableLookup';
import {
  getEligibleTargets,
  getScheduledTarget,
  isEligibleJyutdleLength,
  type JyutdleSchedule,
} from './jyutdleSchedule';

describe('jyutdleSchedule helpers', () => {
  it('should only accept lengths 3 through 6 as eligible targets', () => {
    expect(isEligibleJyutdleLength('m4')).toBe(false);
    expect(isEligibleJyutdleLength('si1')).toBe(true);
    expect(isEligibleJyutdleLength('zou2')).toBe(true);
    expect(isEligibleJyutdleLength('caan1')).toBe(true);
    expect(isEligibleJyutdleLength('goeng1')).toBe(true);
    expect(isEligibleJyutdleLength('ngaang6')).toBe(false);
  });

  it('should filter eligible targets to non-null length 3–6 entries', () => {
    const targets = getEligibleTargets(
      createTestLookup(
        {
          唔: ['m4'],
          詩: ['si1'],
          啊: ['aa5'],
          餐: ['caan1'],
          薑: ['goeng1'],
          硬: ['ngaang6'],
        },
        {
          m4: '唔',
          si1: '詩',
          aa5: null,
          caan1: '餐',
          goeng1: '薑',
          ngaang6: '硬',
        },
      ),
    );

    expect(targets).toEqual([
      { character: '詩', syllable: 'si1' },
      { character: '餐', syllable: 'caan1' },
      { character: '薑', syllable: 'goeng1' },
    ]);
  });

  it('should skip shown syllables that 粵拼對照表 cannot build', () => {
    const targets = getEligibleTargets(
      createTestLookup(
        { 餐: ['caan1'], 夾: ['gep6'], 喵: ['meu1'] },
        { caan1: '餐', gep6: '夾', meu1: '喵' },
      ),
    );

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
