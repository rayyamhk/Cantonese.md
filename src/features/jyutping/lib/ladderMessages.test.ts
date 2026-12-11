import { describe, expect, it } from 'vitest';
import type { Judgement, Ladder } from './jyutpingLadder';
import {
  describeChange,
  describeHint,
  describeResult,
  explainRefusal,
  getLadderReportUrl,
} from './ladderMessages';

describe('describeHint', () => {
  it.each([
    ['initial', '試下改聲母'],
    ['final', '試下改韻母'],
    ['tone', '試下改聲調'],
  ] as const)('should name the %s', (part, hint) => {
    expect(describeHint(part)).toBe(hint);
  });
});

describe('describeChange', () => {
  it.each([
    [{ part: 'initial', from: 'm', to: 'g' }, '聲母 m → g'],
    [{ part: 'final', from: 'aau', to: 'au' }, '韻母 aau → au'],
    [{ part: 'tone', from: '1', to: '2' }, '聲調 1 → 2'],
    [{ part: 'initial', from: '', to: 'ng' }, '聲母 冇 → ng'],
  ] as const)('should describe %o', (change, description) => {
    expect(describeChange(change)).toBe(description);
  });
});

describe('explainRefusal', () => {
  it.each([
    [{ result: 'notOneCharacter' }, '打一個中文字'],
    [{ result: 'noReadings', character: '丼' }, '搵唔到呢個字嘅讀音'],
    [
      { result: 'tooFar', character: '天', readings: ['tin1'] },
      '天讀 tin1，同 sam1 唔係只差一樣。',
    ],
    [
      { result: 'tooFar', character: '行', readings: ['hang4', 'hong4'] },
      '行讀 hang4、hong4，同 sam1 唔係只差一樣。',
    ],
  ] satisfies [Judgement, string][])(
    'should explain %o',
    (refusal, message) => {
      expect(explainRefusal(refusal, 'sam1')).toBe(message);
    },
  );

  it.each([
    [
      { from: 'n', to: 'l' },
      'nei5',
      'lei5',
      '你讀 nei5，唔係 lei5。好多人將 n 讀成 l。',
    ],
    [
      { from: 'ng', to: '' },
      'ngo5',
      'o5',
      '你讀 ngo5，唔係 o5。好多人漏咗 ng。',
    ],
    [
      { from: '', to: 'ng' },
      'oi3',
      'ngoi3',
      '你讀 oi3，唔係 ngoi3。好多人喺前面加咗 ng。',
    ],
    [
      { from: '-k', to: '-t' },
      'bak1',
      'bat1',
      '你讀 bak1，唔係 bat1。好多人將 -k 讀成 -t。',
    ],
  ])('should name the 懶音 of %o', (sound, reading, form, message) => {
    expect(
      explainRefusal(
        { result: 'lazy', character: '你', reading, form, sound },
        'lei4',
      ),
    ).toBe(message);
  });
});

describe('describeResult', () => {
  it('should cheer a ladder done in the fewest steps', () => {
    expect(
      describeResult({ stepCount: 3, par: 3, isFewest: true, route: [] }),
    ).toBe('最少步數！');
  });

  it('should count the steps against par', () => {
    expect(
      describeResult({ stepCount: 4, par: 3, isFewest: false, route: [] }),
    ).toBe('4 步（最少 3 步）');
  });
});

describe('getLadderReportUrl', () => {
  it('should list each character shown, once, from the 粵拼錯誤 template', () => {
    const ladder: Ladder = {
      start: { character: '貓', syllable: 'maau1' },
      target: { character: '狗', syllable: 'gau2' },
      par: 3,
      steps: [
        {
          character: '交',
          syllable: 'gaau1',
          change: { part: 'initial', from: 'm', to: 'g' },
        },
      ],
      hint: null,
      hasUsedHint: false,
      state: 'givenUp',
    };
    const route = [
      { character: '搞', syllable: 'gaau2' },
      { character: '狗', syllable: 'gau2' },
    ];

    const url = new URL(getLadderReportUrl(ladder, route));

    expect(Object.fromEntries(url.searchParams)).toEqual({
      template: 'jyutping_error.md',
      title: '粵拼錯誤：貓→狗',
      body: [
        '顯示嘅粵拼：貓 maau1、交 gaau1、狗 gau2、搞 gaau2，',
        '正確嘅粵拼：，',
        '出處：粵拼字梯。',
      ].join('\n'),
    });
  });
});
