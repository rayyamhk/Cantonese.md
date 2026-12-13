import { describe, expect, it } from 'vitest';
import type { Judgement, Ladder, Step } from './jyutpingLadder';
import {
  announceChoice,
  announceEnd,
  announceLadder,
  announceStep,
  announceUndo,
  describeChange,
  describeHint,
  describeResult,
  describeCountdown,
  describeDay,
  describeHintCount,
  describeTime,
  explainRefusal,
  getLadderReportUrl,
  sayTime,
} from './ladderMessages';

const 交: Step = {
  character: '交',
  syllable: 'gaau1',
  change: { part: 'initial', from: 'm', to: 'g' },
};
const 搞: Step = {
  character: '搞',
  syllable: 'gaau2',
  change: { part: 'tone', from: '1', to: '2' },
};
// The target, as the step the game adds last
const 狗: Step = {
  character: '狗',
  syllable: 'gau2',
  change: { part: 'final', from: 'aau', to: 'au' },
};
const ladder: Ladder = {
  start: { character: '貓', syllable: 'maau1' },
  target: { character: '狗', syllable: 'gau2' },
  par: 3,
  steps: [],
  paths: [],
  hint: null,
  hintCount: 0,
  state: 'climbing',
};

describe('describeHint', () => {
  it.each([
    ['initial', '試下改聲母'],
    ['final', '試下改韻母'],
    ['tone', '試下改聲調'],
  ] as const)('should name the %s', (part, hint) => {
    expect(describeHint(part)).toBe(hint);
  });
});

describe('describeHintCount', () => {
  it.each([
    [0, '提示次數：0'],
    [2, '提示次數：2'],
  ])('should describe %i', (count, shown) => {
    expect(describeHintCount(count)).toBe(shown);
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
    [{ result: 'jyutping' }, '要打中文字，唔係打粵拼'],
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

  // It is refused for changing nothing, not for changing too much
  it.each([
    ['抵', ['dai2'], 'dai2', '抵都係讀 dai2'],
    ['行', ['hang4', 'hong4'], 'hang4', '行都係讀 hang4'],
  ])(
    'should say that %s, read %j, sounds the same as %s',
    (character, readings, last, reading) => {
      expect(
        explainRefusal({ result: 'tooFar', character, readings }, last),
      ).toBe(`${reading}，同上一步一樣。要改聲母、韻母或者聲調其中一樣。`);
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

  it.each([
    ['史', 'si2', 'si5', '2 升到高（史），5 升到中（市）。'],
    ['運', 'wan6', 'wan3', '3 係中（試），6 係低（事）。'],
    ['時', 'si4', 'si6', '4 最低（時），6 高少少（事）。'],
  ])(
    'should say how to tell the tone of %s %s from %s',
    (character, reading, form, why) => {
      expect(
        explainRefusal(
          { result: 'closeTone', character, reading, form },
          'zi6',
        ),
      ).toBe(`${character}讀 ${reading}，唔係 ${form}。${why}`);
    },
  );

  it.each([
    ['東', 'dung1', 'dong1', '「風」嗰個音寫 ung，「方」寫 ong。'],
    ['走', 'zau2', 'jau2', '英文 j 嗰個音，粵拼寫 z。'],
    ['三', 'saam1', 'sam1', 'aa 長（三），a 短（心）。'],
  ])(
    'should say how the sound of %s %s is written, not %s',
    (character, reading, form, why) => {
      expect(
        explainRefusal(
          { result: 'misread', character, reading, form },
          'gong1',
        ),
      ).toBe(`${character}讀 ${reading}，唔係 ${form}。${why}`);
    },
  );
});

describe('describeResult', () => {
  it('should cheer a ladder done in the fewest steps', () => {
    expect(
      describeResult({ stepCount: 3, par: 3, isFewest: true, route: [] }),
    ).toBe('用咗最少步數');
  });

  it('should count the steps against par', () => {
    expect(
      describeResult({ stepCount: 4, par: 3, isFewest: false, route: [] }),
    ).toBe('用咗 4 步（最少 3 步）');
  });
});

describe('describeTime', () => {
  it.each([
    [0, '0:00'],
    [5_999, '0:05'],
    [83_000, '1:23'],
    // Past an hour, the minutes go on
    [4_503_000, '75:03'],
  ])('should show %i ms as %s', (time, shown) => {
    expect(describeTime(time)).toBe(shown);
  });
});

describe('describeCountdown', () => {
  it.each([
    [24 * 3600 * 1000, '下一條題目會喺24:00:00後出現'],
    [3_723_000, '下一條題目會喺01:02:03後出現'],
    // A second under way counts
    [999, '下一條題目會喺00:00:01後出現'],
  ])('should count down %i ms as %s', (time, shown) => {
    expect(describeCountdown(time)).toBe(shown);
  });
});

describe('describeDay', () => {
  it.each([
    ['2026-12-11', 4, '第 345 題・2026年12月11日・難度：4 步'],
    ['2027-01-01', 3, '第 1 題・2027年1月1日・難度：3 步'],
  ])('should describe %s, of %i steps', (day, par, shown) => {
    expect(describeDay(day, par)).toBe(shown);
  });
});

describe('sayTime', () => {
  it.each([
    [0, '0 秒'],
    [23_999, '23 秒'],
    [83_000, '1 分 23 秒'],
    [120_000, '2 分鐘'],
  ])('should say %i ms as %s', (time, said) => {
    expect(sayTime(time)).toBe(said);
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
      paths: [],
      hint: null,
      hintCount: 0,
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
        '出處：粵拼Ladder。',
      ].join('\n'),
    });
  });
});

describe('announcements', () => {
  it('should announce a new ladder', () => {
    expect(announceLadder(ladder)).toBe('由貓 maau1 行到狗 gau2，最少 3 步。');
  });

  it('should announce a step with the part it changed', () => {
    expect(announceStep(交)).toBe('交，gaau1，改咗聲母。');
  });

  it.each([
    [[搞, { ...搞, syllable: 'gaau3' }], '你諗緊邊個音？gaau2 定 gaau3？'],
    [
      [搞, { ...搞, syllable: 'gaau3' }, { ...搞, syllable: 'gaau6' }],
      '你諗緊邊個音？gaau2、gaau3 定 gaau6？',
    ],
  ])('should ask which reading is meant: %#', (steps, question) => {
    expect(announceChoice(steps)).toBe(question);
  });

  it('should announce a step taken back', () => {
    expect(announceUndo(交)).toBe('撤回咗交 gaau1。');
  });

  it.each([
    [3, true, '成功完成！用咗最少步數，所需時間 1 分 23 秒。'],
    [5, false, '成功完成！用咗 5 步，最少 3 步，所需時間 1 分 23 秒。'],
  ])(
    'should announce a ladder done in %i steps',
    (stepCount, isFewest, announcement) => {
      const done: Ladder = { ...ladder, state: 'done' };

      expect(
        announceEnd(done, { stepCount, par: 3, isFewest, route: [] }, 83_000),
      ).toBe(announcement);
    },
  );

  it('should announce the answer to a ladder given up', () => {
    const givenUp: Ladder = { ...ladder, steps: [交], state: 'givenUp' };

    expect(
      announceEnd(
        givenUp,
        {
          stepCount: 1,
          par: 3,
          isFewest: false,
          route: [交, 搞, 狗],
        },
        83_000,
      ),
    ).toBe('挑戰失敗。答案：交 gaau1、搞 gaau2、狗 gau2。');
  });
});
