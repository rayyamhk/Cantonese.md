import { describe, expect, it } from 'vitest';
import type { AcceptedReadings } from './acceptedReadings';
import type { Phrase } from './jyutpingGame';
import {
  createLadderMap,
  findChange,
  getResult,
  giveUp,
  judgeStep,
  type Ladder,
  pickLadder,
  showHint,
  splitSyllable,
  type Step,
  takeStep,
  undoStep,
} from './jyutpingLadder';

const createPhrase = (text: string, jyutping: string): Phrase => ({
  text,
  jyutping,
  source: { fileName: text },
});

// The accepted readings of the characters in the spec's examples, as
// rime-cantonese's list and the site's additions give them
const exampleReadings: AcceptedReadings = {
  交: ['gaau1'],
  搞: ['gaau2'],
  日: ['jat6'],
  行: ['haang4', 'hang4', 'hang6', 'hong4'],
  你: ['nei5'],
  我: ['ngo5'],
  愛: ['oi3'],
  吳: ['ng4'],
  恒: ['hang4'],
  國: ['gwok3'],
  粒: ['lap1'],
  拎: ['ling1', 'ning1'],
  聽: ['teng1', 'ting3', 'ting1'],
  九: ['gau2'],
  北: ['bak1'],
  天: ['tin1'],
  貓: ['maau1'],
  狗: ['gau2'],
};

// A ladder that has reached the given syllable, from 貓 maau1 to 狗 gau2
const ladderAt = (syllable: string): Ladder => ({
  start: { character: '貓', syllable },
  target: { character: '狗', syllable: 'gau2' },
  par: 3,
  steps: [],
  hint: null,
  hasUsedHint: false,
  state: 'climbing',
});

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

describe('judgeStep', () => {
  const judge = (last: string, typed: string) =>
    judgeStep(ladderAt(last), exampleReadings, typed);

  const step = (
    character: string,
    syllable: string,
    part: Step['change']['part'],
    from: string,
    to: string,
  ): Step => ({ character, syllable, change: { part, from, to } });

  // The examples of the spec, in its order
  it.each([
    ['maau1', '交', step('交', 'gaau1', 'initial', 'm', 'g')],
    ['gaau1', '搞', step('搞', 'gaau2', 'tone', '1', '2')],
    ['jat1', '日', step('日', 'jat6', 'tone', '1', '6')],
    ['nei4', '你', step('你', 'nei5', 'tone', '4', '5')],
    ['kok3', '國', step('國', 'gwok3', 'initial', 'k', 'gw')],
    ['lap6', '粒', step('粒', 'lap1', 'tone', '6', '1')],
    ['ning4', '拎', step('拎', 'ning1', 'tone', '4', '1')],
    ['gaau2', '九', step('九', 'gau2', 'final', 'aau', 'au')],
  ])('should take a step from %s with %s', (last, typed, expected) => {
    expect(judge(last, typed)).toEqual({ result: 'step', step: expected });
  });

  it.each([
    [
      'hang1',
      '行',
      [
        step('行', 'hang4', 'tone', '1', '4'),
        step('行', 'hang6', 'tone', '1', '6'),
      ],
    ],
    [
      'ting4',
      '聽',
      [
        step('聽', 'ting3', 'tone', '4', '3'),
        step('聽', 'ting1', 'tone', '4', '1'),
      ],
    ],
  ])('should ask which reading %s takes with %s', (last, typed, expected) => {
    expect(judge(last, typed)).toEqual({ result: 'choice', steps: expected });
  });

  it.each([
    ['lei4', '你', 'nei5', 'lei5', { from: 'n', to: 'l' }],
    ['o4', '我', 'ngo5', 'o5', { from: 'ng', to: '' }],
    ['ngoi6', '愛', 'oi3', 'ngoi3', { from: '', to: 'ng' }],
    ['m5', '吳', 'ng4', 'm4', { from: 'ng', to: 'm' }],
    ['han2', '恒', 'hang4', 'han4', { from: '-ng', to: '-n' }],
    ['bat6', '北', 'bak1', 'bat1', { from: '-k', to: '-t' }],
    ['gok1', '國', 'gwok3', 'gok3', { from: 'gw', to: 'g' }],
  ])(
    'should refuse %s with %s, a 懶音 form of its reading',
    (last, character, reading, form, sound) => {
      expect(judge(last, character)).toEqual({
        result: 'lazy',
        character,
        reading,
        form,
        sound,
      });
    },
  );

  it('should refuse a character whose readings are all too far', () => {
    expect(judge('sam1', '天')).toEqual({
      result: 'tooFar',
      character: '天',
      readings: ['tin1'],
    });
  });

  it('should refuse the syllable it is already on', () => {
    expect(judge('gaau1', '交')).toEqual({
      result: 'tooFar',
      character: '交',
      readings: ['gaau1'],
    });
  });

  it('should take a reading before looking for 懶音', () => {
    // 拎 reads both ning1 and ling1, its n- said as l-, which is a reading too
    expect(judge('ling1', '拎')).toEqual({
      result: 'step',
      step: step('拎', 'ning1', 'initial', 'l', 'n'),
    });
  });

  it.each([
    ['', 'nothing'],
    ['交搞', 'two characters'],
    ['a', 'a letter'],
    ['１', 'a digit'],
    ['。', 'punctuation'],
    ['ㄅ', 'a sign of another script'],
  ])('should refuse %o: %s', (typed) => {
    expect(judge('maau1', typed)).toEqual({ result: 'notOneCharacter' });
  });

  it('should take a character with spaces around it', () => {
    expect(judge('maau1', ' 交 ')).toEqual({
      result: 'step',
      step: step('交', 'gaau1', 'initial', 'm', 'g'),
    });
  });

  it('should refuse a character without readings', () => {
    expect(judge('maau1', '丼')).toEqual({
      result: 'noReadings',
      character: '丼',
    });
  });
});

// A small map: 貓 maau1 → 交 gaau1 → 搞 gaau2 → 狗 gau2, and a route as short
// through 㐀 maau2, which no phrase shows, so that it is hidden. From 㐁 maau3,
// the shortest route is through it.
const mapReadings: AcceptedReadings = {
  貓: ['maau1'],
  交: ['gaau1'],
  搞: ['gaau2'],
  狗: ['gau2'],
  九: ['gau2'],
  㐀: ['maau2'],
  㐁: ['maau3'],
  天: ['tin1'],
};
const mapPhrases = [
  createPhrase('貓狗', 'maau1 gau2'),
  createPhrase('交搞', 'gaau1 gaau2'),
];
const map = createLadderMap(mapReadings, mapPhrases);

const startLadder = (): Ladder => ({
  start: { character: '貓', syllable: 'maau1' },
  target: { character: '狗', syllable: 'gau2' },
  par: 3,
  steps: [],
  hint: null,
  hasUsedHint: false,
  state: 'climbing',
});

const takeTyped = (ladder: Ladder, typed: string) => {
  const judgement = judgeStep(ladder, mapReadings, typed);
  if (judgement.result !== 'step') {
    throw new Error(`${typed} was not a step: ${judgement.result}`);
  }
  return takeStep(ladder, judgement.step);
};

describe('the ladder', () => {
  it('should add a step, not the target, from further away', () => {
    const climbed = takeTyped(startLadder(), '交');

    expect(climbed.state).toBe('climbing');
    expect(climbed.steps.map(({ character }) => character)).toEqual(['交']);
  });

  it('should add the target as the last step once a step is one part from it', () => {
    const done = ['交', '搞'].reduce(takeTyped, startLadder());

    expect(done.state).toBe('done');
    expect(done.steps).toEqual([
      expect.objectContaining({ character: '交' }),
      expect.objectContaining({ character: '搞' }),
      {
        character: '狗',
        syllable: 'gau2',
        change: { part: 'final', from: 'aau', to: 'au' },
      },
    ]);
  });

  it('should add the target after a picked reading one part from it', () => {
    // 㐂 reads gaau2, one part from gau2, and gaau3, which is not
    const readings = { ...mapReadings, 㐂: ['gaau2', 'gaau3'] };
    const climbed = takeTyped(startLadder(), '交');
    const judgement = judgeStep(climbed, readings, '㐂');
    if (judgement.result !== 'choice') {
      throw new Error(`㐂 was not a choice: ${judgement.result}`);
    }
    const [gaau2, gaau3] = judgement.steps;

    const done = takeStep(climbed, gaau2!);
    expect(done.state).toBe('done');
    expect(done.steps.map(({ syllable }) => syllable)).toEqual([
      'gaau1',
      'gaau2',
      'gau2',
    ]);
    expect(takeStep(climbed, gaau3!).state).toBe('climbing');
  });

  it('should take back the last step', () => {
    // maau1 → gaau1 → maau1, neither one part from the target
    const climbed = ['交', '貓'].reduce(takeTyped, startLadder());

    const undone = undoStep(climbed);

    expect(undone.steps.map(({ syllable }) => syllable)).toEqual(['gaau1']);
    expect(undoStep(undoStep(undone))).toEqual(startLadder());
  });

  it('should not take a step that is not one part from the last', () => {
    const ladder = startLadder();
    const step: Step = {
      character: '搞',
      syllable: 'gaau2',
      change: { part: 'tone', from: '1', to: '2' },
    };

    expect(takeStep(ladder, step)).toBe(ladder);
  });

  it('should change no more once done or given up', () => {
    const done = ['交', '搞'].reduce(takeTyped, startLadder());
    const givenUp = giveUp(takeTyped(startLadder(), '交'));

    for (const over of [done, givenUp]) {
      expect(undoStep(over)).toBe(over);
      expect(giveUp(over)).toBe(over);
      expect(showHint(over, map)).toBe(over);
      expect(takeStep(over, done.steps[0]!)).toBe(over);
    }
    expect(givenUp.state).toBe('givenUp');
  });

  it('should name the part to change next on a shortest route', () => {
    const hinted = showHint(startLadder(), map);
    expect(hinted).toMatchObject({ hint: 'initial', hasUsedHint: true });

    // Each step clears the hint, but not that one was used
    const stepped = takeTyped(hinted, '交');
    expect(stepped).toMatchObject({ hint: null, hasUsedHint: true });
    expect(showHint(stepped, map).hint).toBe('tone');
    expect(undoStep(showHint(stepped, map)).hint).toBeNull();
  });
});

describe('getResult', () => {
  it('should give nothing while climbing', () => {
    expect(getResult(startLadder(), map)).toBeUndefined();
  });

  it('should count the steps against par, with a shortest route from the start', () => {
    // The target, added after 搞, counts as a step
    const done = ['交', '搞'].reduce(takeTyped, startLadder());

    expect(getResult(done, map)).toEqual({
      stepCount: 3,
      par: 3,
      isFewest: true,
      // Through syllables that phrases show, and to the target's character
      route: [
        { character: '交', syllable: 'gaau1' },
        { character: '搞', syllable: 'gaau2' },
        { character: '狗', syllable: 'gau2' },
      ],
    });
  });

  it('should not count a longer ladder as the fewest steps', () => {
    // maau1 → gaau1 → maau1 → gaau1 → gaau2 → gau2
    const done = ['交', '貓', '交', '搞'].reduce(takeTyped, startLadder());

    expect(getResult(done, map)).toMatchObject({
      stepCount: 5,
      par: 3,
      isFewest: false,
    });
  });

  it('should give a shortest route from where the reader gave up', () => {
    const givenUp = giveUp(takeTyped(startLadder(), '交'));

    expect(getResult(givenUp, map)).toEqual({
      stepCount: 1,
      par: 3,
      isFewest: false,
      route: [
        { character: '搞', syllable: 'gaau2' },
        { character: '狗', syllable: 'gau2' },
      ],
    });
  });

  it('should prefer a route through syllables that phrases show', () => {
    // maau2 is as short a way, but only 㐀 reads it
    expect(getResult(giveUp(startLadder()), map)?.route[0]).toEqual({
      character: '交',
      syllable: 'gaau1',
    });
  });

  it('should show a syllable with a character of other text, read only one way', () => {
    // 冇 reads only maau3 here, and 行 several syllables, one of them maau2
    const readings = { ...mapReadings, 冇: ['maau3'], 行: ['haang4', 'maau2'] };
    const textMap = createLadderMap(readings, mapPhrases, ['行冇', '冇']);

    expect(textMap.characters.get('maau3')).toBe('冇');
    expect(textMap.familiar.has('maau3')).toBe(true);
    // Text can't say which syllable 行 reads there, so maau2 stays hidden
    expect(textMap.familiar.has('maau2')).toBe(false);
    expect(textMap.characters.has('maau2')).toBe(false);
  });

  it('should show a syllable that no text has with a common character', () => {
    const readings = {
      ...mapReadings,
      甲: ['haang4', 'maau2'], // maau2 second, in year 1
      乙: ['maau2'], // In year 3
      丙: ['maau2'], // In year 2
      丁: ['maau2'], // In year 2, after 丙
    };
    const common = ['甲', '丁丙', '乙', '', '', ''];

    // One read first that way, of the earliest year, first in the list
    expect(
      createLadderMap(readings, mapPhrases, [], common).characters.get('maau2'),
    ).toBe('丁');
    // Else one read that way after another reading
    expect(
      createLadderMap(readings, mapPhrases, [], ['甲']).characters.get('maau2'),
    ).toBe('甲');
    // A phrase still comes first
    const phraseMap = createLadderMap(
      readings,
      [...mapPhrases, createPhrase('乙', 'maau2')],
      [],
      common,
    );
    expect(phraseMap.characters.get('maau2')).toBe('乙');
  });

  it('should hide a syllable that neither the text nor the common characters show', () => {
    expect(map.characters.has('maau2')).toBe(false);
    expect(map.characters.has('maau3')).toBe(false);
    // A reader can still reach it
    expect(map.neighbours.get('maau1')).toContain('maau2');
  });

  it('should prefer a route through syllables that other text shows', () => {
    const textMap = createLadderMap(
      { ...mapReadings, 冇: ['maau2'] },
      [createPhrase('貓狗', 'maau1 gau2')],
      ['冇'],
    );

    expect(getResult(giveUp(startLadder()), textMap)?.route[0]).toEqual({
      character: '冇',
      syllable: 'maau2',
    });
  });

  it('should show a route with a common character', () => {
    const commonMap = createLadderMap(mapReadings, mapPhrases, [], ['㐀']);
    const ladder = takeTyped(startLadder(), '㐁');

    expect(getResult(giveUp(ladder), commonMap)?.route).toEqual([
      { character: '㐀', syllable: 'maau2' },
      { character: '搞', syllable: 'gaau2' },
      { character: '狗', syllable: 'gau2' },
    ]);
  });

  it('should go round a hidden syllable from one, even when that is longer', () => {
    // The reader is on hidden maau3, and maau2 beside it is hidden too
    const ladder = takeTyped(startLadder(), '㐁');

    expect(getResult(giveUp(ladder), map)?.route).toEqual([
      { character: '貓', syllable: 'maau1' },
      { character: '交', syllable: 'gaau1' },
      { character: '搞', syllable: 'gaau2' },
      { character: '狗', syllable: 'gau2' },
    ]);
    expect(showHint(ladder, map).hint).toBe('tone');
  });

  it('should go through hidden syllables only when there is no other way', () => {
    // 㐃 gaau3 is hidden, and from 㐄 gaai3 only hidden syllables lead on
    const readings = { ...mapReadings, 㐃: ['gaau3'], 㐄: ['gaai3'] };
    const hiddenMap = createLadderMap(readings, mapPhrases);
    const ladder: Ladder = {
      ...startLadder(),
      steps: [
        {
          character: '㐄',
          syllable: 'gaai3',
          change: { part: 'final', from: 'aau', to: 'aai' },
        },
      ],
    };

    expect(getResult(giveUp(ladder), hiddenMap)?.route).toEqual([
      { character: '㐃', syllable: 'gaau3' },
      { character: '搞', syllable: 'gaau2' },
      { character: '狗', syllable: 'gau2' },
    ]);
    expect(showHint(ladder, hiddenMap).hint).toBe('final');
  });
});

describe('pickLadder', () => {
  // A row of syllables, each one part from the next and two from any other:
  // maau1 → gaau1 → gaau2 → gau2 → zau2 → zau6
  const rowReadings: AcceptedReadings = {
    貓: ['maau1'],
    交: ['gaau1'],
    搞: ['gaau2'],
    九: ['gau2'],
    走: ['zau2'],
    就: ['zau6'],
    天: ['tin1'],
  };
  const rowPhrases = [
    createPhrase('貓交搞', 'maau1 gaau1 gaau2'),
    createPhrase('九走就', 'gau2 zau2 zau6'),
    // Not one syllable for each character, so it gives no starts
    createPhrase('天天', 'tin1'),
  ];
  const rowMap = createLadderMap(rowReadings, rowPhrases);
  const ends = (ladder: Ladder | undefined) =>
    ladder && [ladder.start.syllable, ladder.target.syllable].sort();

  it.each([3, 4, 5] as const)(
    'should pick a start and target %i steps apart, from the phrases',
    (difficulty) => {
      for (const value of [0, 0.3, 0.6, 0.99]) {
        const ladder = pickLadder(rowMap, difficulty, () => value);

        expect(ladder).toMatchObject({
          par: difficulty,
          steps: [],
          hint: null,
          hasUsedHint: false,
          state: 'climbing',
        });
        const { start, target } = ladder!;
        expect(rowReadings[start.character]).toContain(start.syllable);
        expect(rowReadings[target.character]).toContain(target.syllable);
      }
    },
  );

  it('should pick the ends 5 steps apart', () => {
    expect(ends(pickLadder(rowMap, 5, () => 0))).toEqual(['maau1', 'zau6']);
  });

  it('should not pick the ladder just played', () => {
    for (const value of [0, 0.3, 0.6, 0.99]) {
      const first = pickLadder(rowMap, 5, () => value)!;
      const next = pickLadder(rowMap, 5, () => value, first)!;

      expect(next.start.syllable).toBe(first.target.syllable);
      expect(next.target.syllable).toBe(first.start.syllable);
    }
  });

  it('should only pick a ladder whose shortest route needs no hidden syllable', () => {
    // maau1 → gaau1 → gaau2 → gau2, where only 㐀 reads gaau2
    const readings = {
      貓: ['maau1'],
      交: ['gaau1'],
      㐀: ['gaau2'],
      狗: ['gau2'],
    };
    const phrases = [createPhrase('貓交狗', 'maau1 gaau1 gau2')];

    expect(
      pickLadder(createLadderMap(readings, phrases), 3, () => 0),
    ).toBeUndefined();
    expect(
      pickLadder(createLadderMap(readings, phrases, [], ['㐀']), 3, () => 0),
    ).toMatchObject({ par: 3 });
  });

  it('should count par through hidden syllables too', () => {
    // 3 steps through hidden 㐀 gaau2, and 4 through common characters:
    // maau1 → gaau1 → 乙 gaau3 → 丙 gau3 → gau2
    const readings = {
      貓: ['maau1'],
      交: ['gaau1'],
      㐀: ['gaau2'],
      狗: ['gau2'],
      乙: ['gaau3'],
      丙: ['gau3'],
    };
    const phrases = [createPhrase('貓交狗', 'maau1 gaau1 gau2')];
    const commonMap = createLadderMap(readings, phrases, [], ['乙丙']);

    // Neither 3 steps, which shows no route that short, nor 4, which a
    // reader could beat
    expect(pickLadder(commonMap, 3, () => 0)).toBeUndefined();
    expect(pickLadder(commonMap, 4, () => 0)).toBeUndefined();
  });

  it('should give nothing when no syllables are that far apart', () => {
    const shortMap = createLadderMap(rowReadings, [
      createPhrase('貓交', 'maau1 gaau1'),
    ]);

    expect(pickLadder(shortMap, 3, () => 0)).toBeUndefined();
  });
});
