import { describe, expect, it } from 'vitest';
import type { AcceptedReadings } from './acceptedReadings';
import {
  createLadder,
  createLadderMap,
  findChange,
  followPath,
  getBranches,
  getResult,
  getRoute,
  giveUp,
  goBackTo,
  judgeStep,
  type Ladder,
  type LadderSyllables,
  pickLadder,
  showHint,
  splitSyllable,
  type Step,
  takeStep,
  undoStep,
} from './jyutpingLadder';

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
  paths: [],
  hint: null,
  hintCount: 0,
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
// through maau2, which only 㐀 reads, so the table leaves it rare. From 㐁
// maau3, rare too, the shortest route is through it.
const mapReadings: AcceptedReadings = {
  貓: ['maau1'],
  交: ['gaau1'],
  搞: ['gaau2'],
  狗: ['gau2'],
  㐀: ['maau2'],
  㐁: ['maau3'],
  天: ['tin1'],
};
const mapSyllables: LadderSyllables = {
  maau1: '貓',
  gaau1: '交',
  gaau2: '搞',
  gau2: '狗',
  tin1: '天',
  maau2: null,
  maau3: null,
};
const map = createLadderMap(mapReadings, mapSyllables);

const startLadder = (): Ladder => ({
  start: { character: '貓', syllable: 'maau1' },
  target: { character: '狗', syllable: 'gau2' },
  par: 3,
  steps: [],
  paths: [],
  hint: null,
  hintCount: 0,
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

  it('should work out what a step changes', () => {
    const climbed = takeStep(startLadder(), {
      character: '交',
      syllable: 'gaau1',
    });

    expect(climbed.steps).toEqual([
      {
        character: '交',
        syllable: 'gaau1',
        change: { part: 'initial', from: 'm', to: 'g' },
      },
    ]);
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
    // Back at the start, with what was taken back kept as a path
    expect(undoStep(undoStep(undone))).toEqual({
      ...startLadder(),
      paths: [climbed.steps],
    });
  });

  it('should not take a step that is not one part from the last', () => {
    const ladder = startLadder();

    expect(takeStep(ladder, { character: '搞', syllable: 'gaau2' })).toBe(
      ladder,
    );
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
    expect(hinted).toMatchObject({ hint: 'initial', hintCount: 1 });

    // Each step clears the hint, but not that one was used
    const stepped = takeTyped(hinted, '交');
    expect(stepped).toMatchObject({ hint: null, hintCount: 1 });
    expect(showHint(stepped, map).hint).toBe('tone');
    expect(undoStep(showHint(stepped, map)).hint).toBeNull();
  });

  it('should count a hint once until the reader moves, and keep it after', () => {
    const hinted = showHint(startLadder(), map);
    expect(showHint(hinted, map).hintCount).toBe(1);

    const twice = showHint(takeTyped(hinted, '交'), map);
    expect(twice.hintCount).toBe(2);
    expect(undoStep(twice).hintCount).toBe(2);
    expect(giveUp(twice).hintCount).toBe(2);
    expect(takeTyped(twice, '搞')).toMatchObject({
      state: 'done',
      hintCount: 2,
    });
  });
});

// From 貓 maau1, the paths below go by 交 gaau1 and 貓 maau1, or by 㐀 maau2
// and 㐁 maau3. None of them is one part from 狗 gau2, so none ends a ladder.
const characters = (steps: Step[]) => steps.map(({ character }) => character);

describe('the paths tried', () => {
  it('should go back to any rung, keeping the steps after it as a path', () => {
    const climbed = ['交', '貓'].reduce(takeTyped, startLadder());

    const back = goBackTo(showHint(climbed, map), 0);

    expect(back.steps).toEqual([]);
    expect(back.paths).toEqual([climbed.steps]);
    expect(back.hint).toBeNull();
    expect(characters(goBackTo(climbed, 1).steps)).toEqual(['交']);
  });

  it('should not go back to where it is, or past the start', () => {
    const climbed = takeTyped(startLadder(), '交');

    expect(goBackTo(climbed, 1)).toBe(climbed);
    expect(goBackTo(climbed, 2)).toBe(climbed);
    expect(goBackTo(climbed, -1)).toBe(climbed);
  });

  it('should show where each path tried leaves the steps', () => {
    const first = ['交', '貓'].reduce(takeTyped, startLadder());
    const second = ['㐀', '㐁'].reduce(takeTyped, goBackTo(first, 0));

    // At the start, the first path leaves by 交
    expect(getBranches(second, 0)).toEqual([first.steps]);
    // Nowhere else
    expect(getBranches(second, 1)).toEqual([]);
    expect(getBranches(second, 2)).toEqual([]);
  });

  it('should show the paths that go on from the last rung', () => {
    const climbed = ['交', '貓'].reduce(takeTyped, startLadder());

    const back = goBackTo(climbed, 1);

    expect(getBranches(back, 1)).toEqual([climbed.steps]);
    expect(getBranches(back, 0)).toEqual([]);
  });

  it('should follow a path tried, keeping the one it leaves', () => {
    const first = ['交', '貓'].reduce(takeTyped, startLadder());
    const second = takeTyped(goBackTo(first, 0), '㐀');

    const followed = followPath(showHint(second, map), first.steps);

    expect(followed.steps).toEqual(first.steps);
    expect(followed.hint).toBeNull();
    // And back by the other
    expect(getBranches(followed, 0)).toEqual([second.steps]);
    expect(followPath(followed, second.steps).steps).toEqual(second.steps);
  });

  it('should follow only a path it has tried', () => {
    const climbed = takeTyped(startLadder(), '交');

    expect(followPath(climbed, [...climbed.steps, ...climbed.steps])).toBe(
      climbed,
    );
  });

  it('should lead a branch to the path that went furthest along it', () => {
    // 交 貓, back to 交, then 交 貓 交, which holds the first
    const first = ['交', '貓'].reduce(takeTyped, startLadder());
    const second = ['貓', '交'].reduce(takeTyped, goBackTo(first, 1));
    const third = takeTyped(goBackTo(second, 0), '㐀');

    expect(getBranches(third, 0)).toEqual([second.steps]);
  });

  it('should keep no path that a longer one already holds', () => {
    const climbed = ['交', '貓'].reduce(takeTyped, startLadder());

    // Back to 交, then on by 貓 again, then back to the start
    const again = takeTyped(goBackTo(climbed, 1), '貓');
    expect(goBackTo(again, 0).paths).toEqual([climbed.steps]);
    const shorter = goBackTo(goBackTo(climbed, 1), 0);
    expect(shorter.paths).toEqual([climbed.steps]);
  });

  it('should change no paths once done or given up', () => {
    const climbed = takeTyped(startLadder(), '交');
    const done = takeTyped(climbed, '搞');
    const givenUp = giveUp(climbed);

    for (const over of [done, givenUp]) {
      expect(goBackTo(over, 0)).toBe(over);
      expect(followPath(over, [])).toBe(over);
    }
  });
});

describe('createLadderMap', () => {
  it("should show each common syllable with the table's character", () => {
    expect(map.characters).toEqual(
      new Map([
        ['maau1', '貓'],
        ['gaau1', '交'],
        ['gaau2', '搞'],
        ['gau2', '狗'],
        ['tin1', '天'],
      ]),
    );
  });

  it('should link every syllable the readings reach, rare ones too', () => {
    expect(map.neighbours.get('maau1')).toEqual(['gaau1', 'maau2', 'maau3']);
    expect(map.neighbours.get('maau3')).toEqual(['maau1', 'maau2']);
  });

  it('should leave out a character of the table that does not read its syllable', () => {
    const wrongMap = createLadderMap(mapReadings, {
      ...mapSyllables,
      tin1: '貓',
    });

    expect(wrongMap.characters.has('tin1')).toBe(false);
  });
});

describe('getResult', () => {
  const 貓 = { character: '貓', syllable: 'maau1' };
  const 交 = { character: '交', syllable: 'gaau1' };
  const 搞 = { character: '搞', syllable: 'gaau2' };
  const 狗 = { character: '狗', syllable: 'gau2' };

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
      route: [貓, 交, 搞, 狗],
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
      route: [givenUp.steps[0], 搞, 狗],
    });
  });

  it('should route through common syllables only', () => {
    // maau2 is as short a way, but rare
    expect(getResult(giveUp(startLadder()), map)?.route).toEqual([
      貓,
      交,
      搞,
      狗,
    ]);
  });

  it('should route through a rare syllable once the table shows it', () => {
    const shownMap = createLadderMap(mapReadings, {
      ...mapSyllables,
      maau2: '㐀',
    });
    const ladder = takeTyped(startLadder(), '㐁');

    expect(getResult(giveUp(ladder), shownMap)?.route).toEqual([
      ladder.steps[0],
      { character: '㐀', syllable: 'maau2' },
      搞,
      狗,
    ]);
  });

  it('should go round a rare syllable from one, even when that is longer', () => {
    // The reader is on rare maau3, and maau2 beside it is rare too
    const ladder = takeTyped(startLadder(), '㐁');

    expect(getResult(giveUp(ladder), map)?.route).toEqual([
      ladder.steps[0],
      貓,
      交,
      搞,
      狗,
    ]);
    expect(showHint(ladder, map).hint).toBe('tone');
  });

  it('should give the route from the start, and a hint through rare syllables, where no common one leads back', () => {
    // From 㐄 gaai3, only rare 㐃 gaau3 leads on
    const rareMap = createLadderMap(
      { ...mapReadings, 㐃: ['gaau3'], 㐄: ['gaai3'] },
      { ...mapSyllables, gaau3: null, gaai3: null },
    );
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

    expect(getResult(giveUp(ladder), rareMap)?.route).toEqual([貓, 交, 搞, 狗]);
    // It names only the part, so it shows no rare character
    expect(showHint(ladder, rareMap).hint).toBe('final');
  });
});

describe('getRoute', () => {
  const 貓 = { character: '貓', syllable: 'maau1' };
  const 交 = { character: '交', syllable: 'gaau1' };
  const 搞 = { character: '搞', syllable: 'gaau2' };
  const 狗 = { character: '狗', syllable: 'gau2' };

  it('should give a shortest route from the start, through common syllables only', () => {
    // maau2 is as short a way, but rare
    expect(getRoute(startLadder(), map)).toEqual([交, 搞, 狗]);
  });

  it('should give a shortest route from the last step', () => {
    expect(getRoute(takeTyped(startLadder(), '交'), map)).toEqual([搞, 狗]);
  });

  it('should go round a rare syllable from one', () => {
    expect(getRoute(takeTyped(startLadder(), '㐁'), map)).toEqual([
      貓,
      交,
      搞,
      狗,
    ]);
  });

  it('should give none where no common route leads back', () => {
    // From 㐄 gaai3, only rare 㐃 gaau3 leads on
    const rareMap = createLadderMap(
      { ...mapReadings, 㐃: ['gaau3'], 㐄: ['gaai3'] },
      { ...mapSyllables, gaau3: null, gaai3: null },
    );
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

    expect(getRoute(ladder, rareMap)).toEqual([]);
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
  const rowSyllables: LadderSyllables = {
    maau1: '貓',
    gaau1: '交',
    gaau2: '搞',
    gau2: '九',
    zau2: '走',
    zau6: '就',
    tin1: '天',
  };
  const rowMap = createLadderMap(rowReadings, rowSyllables);
  const ends = (ladder: Ladder | undefined) =>
    ladder && [ladder.start.syllable, ladder.target.syllable].sort();

  it.each([3, 4, 5] as const)(
    'should pick a start and target %i steps apart, from the table',
    (difficulty) => {
      for (const value of [0, 0.3, 0.6, 0.99]) {
        const ladder = pickLadder(rowMap, difficulty, () => value);

        expect(ladder).toMatchObject({
          par: difficulty,
          steps: [],
          paths: [],
          hint: null,
          hintCount: 0,
          state: 'climbing',
        });
        const { start, target } = ladder!;
        expect(rowSyllables[start.syllable]).toBe(start.character);
        expect(rowSyllables[target.syllable]).toBe(target.character);
      }
    },
  );

  it('should pick the ends 5 steps apart', () => {
    expect(ends(pickLadder(rowMap, 5, () => 0))).toEqual(['maau1', 'zau6']);
  });

  it('should pick only a ladder that is allowed', () => {
    for (const value of [0, 0.3, 0.6, 0.99]) {
      const first = pickLadder(rowMap, 5, () => value)!;
      const next = pickLadder(
        rowMap,
        5,
        () => value,
        (start) => start.syllable !== first.start.syllable,
      )!;

      expect(next.start.syllable).toBe(first.target.syllable);
      expect(next.target.syllable).toBe(first.start.syllable);
    }

    expect(
      pickLadder(
        rowMap,
        5,
        () => 0,
        () => false,
      ),
    ).toBeUndefined();
  });

  it('should not pick a ladder whose shortest route needs a rare syllable', () => {
    // maau1 → gaau1 → gaau2 → gau2, where only 㐀 reads gaau2
    const readings = {
      貓: ['maau1'],
      交: ['gaau1'],
      㐀: ['gaau2'],
      狗: ['gau2'],
    };
    const syllables = { maau1: '貓', gaau1: '交', gau2: '狗' };

    expect(
      pickLadder(
        createLadderMap(readings, { ...syllables, gaau2: null }),
        3,
        () => 0,
      ),
    ).toBeUndefined();
    expect(
      pickLadder(
        createLadderMap(readings, { ...syllables, gaau2: '㐀' }),
        3,
        () => 0,
      ),
    ).toMatchObject({ par: 3 });
  });

  it('should not pick a ladder that a rare syllable makes shorter', () => {
    // 3 steps through rare 㐀 gaau2, and 4 through common ones:
    // maau1 → gaau1 → 乙 gaau3 → 丙 gau3 → gau2
    const readings = {
      貓: ['maau1'],
      交: ['gaau1'],
      㐀: ['gaau2'],
      狗: ['gau2'],
      乙: ['gaau3'],
      丙: ['gau3'],
    };
    const rareMap = createLadderMap(readings, {
      maau1: '貓',
      gaau1: '交',
      gaau2: null,
      gau2: '狗',
      gaau3: '乙',
      gau3: '丙',
    });

    // 貓 to 狗 is neither 3 steps, which shows no route that short, nor 4,
    // which a reader could beat. Other ladders of the table are fair.
    for (const difficulty of [3, 4] as const) {
      for (const value of [0, 0.3, 0.6, 0.99]) {
        expect(ends(pickLadder(rareMap, difficulty, () => value))).not.toEqual([
          'gau2',
          'maau1',
        ]);
      }
    }
  });

  it('should give nothing when no common syllables are that far apart', () => {
    const shortMap = createLadderMap(rowReadings, {
      maau1: '貓',
      gaau1: '交',
    });

    expect(pickLadder(shortMap, 3, () => 0)).toBeUndefined();
  });
});

describe('createLadder', () => {
  const readings = { ...exampleReadings, 㐀: ['gaau2'] };
  const syllables: LadderSyllables = {
    maau1: '貓',
    gaau1: '交',
    gaau2: '搞',
    gau2: '狗',
    tin1: '天',
  };
  const start = { character: '貓', syllable: 'maau1' };
  // Not the character the table shows for gau2
  const target = { character: '九', syllable: 'gau2' };

  it('should count the par between two ends, keeping their characters', () => {
    expect(
      createLadder(createLadderMap(readings, syllables), start, target),
    ).toEqual({
      start,
      target,
      par: 3,
      steps: [],
      paths: [],
      hint: null,
      hintCount: 0,
      state: 'climbing',
    });
  });

  it('should give nothing where the shortest route needs a rare syllable, or there is none', () => {
    const rareMap = createLadderMap(readings, { ...syllables, gaau2: null });

    expect(createLadder(rareMap, start, target)).toBeUndefined();
    expect(
      createLadder(createLadderMap(readings, syllables), start, {
        character: '天',
        syllable: 'tin1',
      }),
    ).toBeUndefined();
  });
});
