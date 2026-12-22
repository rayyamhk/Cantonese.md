import { describe, expect, it } from 'vitest';
import { mapReadings, mapSyllables } from '@/testing/mocks/ladderMap';
import { createTestLookup } from '@/testing/mocks/syllableLookup';
import { newLadder } from './jyutpingLadder';
import {
  type ClimbAction,
  type ClimbBoard,
  type ClimbContext,
  type ClimbMove,
  climbLadder,
  startClimb,
} from './ladderClimb';
import { createLadderMap } from './ladderMap';
import type { DailyClimb } from './ladderSchedule';

// 貓 maau1 → 交 gaau1 → 搞 gaau2 → 狗 gau2, as in the map of the mocks, with
// 㐂 reading two ways one tone from gaau1
const dictionary = createTestLookup(
  { ...mapReadings, 㐂: ['gaau2', 'gaau3'], 㐃: ['gaau3'] },
  mapSyllables,
);
const map = createLadderMap(dictionary);
const context: ClimbContext = { map, dictionary, time: 83_000 };

const climb: DailyClimb = {
  day: '2026-12-11',
  ladder: newLadder(
    { character: '貓', syllable: 'maau1' },
    { character: '狗', syllable: 'gau2' },
    3,
  ),
};

const start = () => startClimb(climb);

const type = (text: string): ClimbAction => ({ type: 'type', text });
const add: ClimbAction = { type: 'add' };

// Types a character into the box and adds it, as a reader does
const addCharacter = (character: string): ClimbAction[] => [
  type(character),
  add,
];

// Plays every action in turn, and returns the last move
const playAll = (
  actions: ClimbAction[],
  board: ClimbBoard = start(),
  ofContext: ClimbContext = context,
): ClimbMove =>
  actions.reduce<ClimbMove>(
    (move, action) => climbLadder(move.board, action, ofContext),
    { board, announcement: '' },
  );

const syllables = ({ board }: ClimbMove) =>
  board.climb.ladder.steps.map(({ syllable }) => syllable);

describe('climbLadder', () => {
  it('should keep what is typed, and say nothing, so the same refusal twice is heard twice', () => {
    const refused = playAll(addCharacter('天'));
    expect(refused.announcement).toBe('天讀 tin1，同 maau1 唔係只差一樣。');

    const typed = climbLadder(refused.board, type('天天'), context);
    expect(typed).toEqual({
      board: { ...refused.board, typed: '天天', judgement: null },
      announcement: '',
    });

    const again = playAll([type('天'), add], refused.board);
    expect(again.announcement).toBe('天讀 tin1，同 maau1 唔係只差一樣。');
  });

  it('should take a step, empty the box, say what changed and move focus to the box', () => {
    const move = playAll(addCharacter('交'));

    expect(syllables(move)).toEqual(['gaau1']);
    expect(move.board.typed).toBe('');
    expect(move.board.judgement).toBeNull();
    expect(move.announcement).toBe('交，gaau1，改咗聲母。');
    expect(move.focus).toBe('field');
    expect(move.board.climb.ladder.state).toBe('climbing');
  });

  it.each<[string, string, string]>([
    ['more than one character', '交搞', '打一個中文字'],
    ['Jyutping', 'gaau1', '要打中文字，唔係打粵拼'],
    ['a character without readings', '丼', '搵唔到呢個字嘅讀音'],
    ['a character too far', '天', '天讀 tin1，同 maau1 唔係只差一樣。'],
  ])(
    'should refuse %s, keep it in the box, say why and keep the focus in the box',
    (_, typed, why) => {
      const before = playAll([type(typed)]).board;
      const move = climbLadder(before, add, context);

      expect(move.board.climb).toEqual(before.climb);
      expect(move.board.typed).toBe(typed);
      expect(move.board.judgement).not.toBeNull();
      expect(move.announcement).toBe(why);
      expect(move.focus).toBe('field');
      expect(move.board.climb.ladder.state).toBe('climbing');
    },
  );

  it('should ask which reading is meant, focus the first and take the one picked', () => {
    const asked = playAll([...addCharacter('交'), ...addCharacter('㐂')]);

    expect(asked.announcement).toBe('你諗緊邊個音？gaau2 定 gaau3？');
    expect(asked.focus).toBe('choice');
    expect(asked.board.typed).toBe('㐂');
    const { judgement } = asked.board;
    expect(judgement?.result).toBe('choice');
    if (judgement?.result !== 'choice') {
      return;
    }
    expect(judgement.steps.map(({ syllable }) => syllable)).toEqual([
      'gaau2',
      'gaau3',
    ]);
    expect(syllables(asked)).toEqual(['gaau1']);

    // gaau3 is two parts from gau2, so the ladder goes on
    const [, gaau3] = judgement.steps;
    const taken = climbLadder(
      asked.board,
      { type: 'take', step: gaau3! },
      context,
    );
    expect(syllables(taken)).toEqual(['gaau1', 'gaau3']);
    expect(taken.board.typed).toBe('');
    expect(taken.board.judgement).toBeNull();
    expect(taken.announcement).toBe('㐂，gaau3，改咗聲調。');
    expect(taken.focus).toBe('field');
  });

  it('should drop a refusal or a choice with the next move', () => {
    const refused = playAll(addCharacter('天'));
    expect(refused.board.judgement).not.toBeNull();

    expect(
      climbLadder(refused.board, type(''), context).board.judgement,
    ).toBeNull();
    expect(
      climbLadder(refused.board, { type: 'undo' }, context).board.judgement,
    ).toBeNull();
  });

  it('should end the ladder one part from the target, say the step added last and how it ended, with the time', () => {
    const move = playAll([...addCharacter('交'), ...addCharacter('搞')]);

    const { ladder } = move.board.climb;
    expect(ladder.state).toBe('done');
    expect(syllables(move)).toEqual(['gaau1', 'gaau2', 'gau2']);
    expect(move.announcement).toBe(
      '搞，gaau2，改咗聲調。狗，gau2，改咗韻母。成功完成！用咗最少步數，花咗 1 分 23 秒。',
    );
    expect(move.focus).toBe('end');
    expect(move.board).toEqual({
      climb: { ...climb, ladder, time: 83_000 },
      typed: '',
      judgement: null,
    });
  });

  it('should end the ladder with a reading picked one part from the target', () => {
    const asked = playAll([...addCharacter('交'), ...addCharacter('㐂')]);
    const { judgement } = asked.board;
    if (judgement?.result !== 'choice') {
      throw new Error('Expected a choice');
    }
    const [gaau2] = judgement.steps;

    const move = climbLadder(
      asked.board,
      { type: 'take', step: gaau2! },
      context,
    );

    expect(move.board.climb.ladder.state).toBe('done');
    expect(move.board.climb.time).toBe(83_000);
    expect(move.focus).toBe('end');
  });

  it('should take back the last step and say so, keeping the focus until nothing is left to take back', () => {
    const two = playAll([...addCharacter('交'), ...addCharacter('㐂')]);
    const [, gaau3] =
      two.board.judgement?.result === 'choice' ? two.board.judgement.steps : [];
    const three = climbLadder(
      two.board,
      { type: 'take', step: gaau3! },
      context,
    );

    const first = climbLadder(three.board, { type: 'undo' }, context);
    expect(syllables(first)).toEqual(['gaau1']);
    expect(first.announcement).toBe('撤回咗㐂 gaau3。');
    expect(first.focus).toBeUndefined();

    const last = climbLadder(first.board, { type: 'undo' }, context);
    expect(syllables(last)).toEqual([]);
    expect(last.announcement).toBe('撤回咗交 gaau1。');
    expect(last.focus).toBe('field');
  });

  it('should say nothing and stay put for 撤回 with no step', () => {
    const move = climbLadder(start(), { type: 'undo' }, context);

    expect(move).toEqual({ board: start(), announcement: '' });
  });

  it('should go back to a rung above, keeping the steps after it as a path to follow', () => {
    const climbed = playAll([...addCharacter('交'), ...addCharacter('貓')]);
    expect(syllables(climbed)).toEqual(['gaau1', 'maau1']);

    const back = climbLadder(
      climbed.board,
      { type: 'goBack', length: 1 },
      context,
    );
    expect(syllables(back)).toEqual(['gaau1']);
    expect(back.announcement).toBe('返咗去交 gaau1。');
    expect(back.focus).toBe('field');

    const [path] = back.board.climb.ladder.paths;
    expect(path).toBeDefined();
    const followed = climbLadder(
      back.board,
      { type: 'follow', path: path! },
      context,
    );
    expect(syllables(followed)).toEqual(['gaau1', 'maau1']);
    expect(followed.announcement).toBe('轉咗去另一條路，行到貓 maau1。');
    expect(followed.focus).toBe('field');
  });

  it('should name the part to change next with 提示, count it, and leave the box and a refusal as they are', () => {
    const refused = playAll(addCharacter('天'));

    const move = climbLadder(refused.board, { type: 'hint' }, context);

    expect(move.announcement).toBe('試下改聲母');
    expect(move.focus).toBeUndefined();
    expect(move.board.climb.ladder).toMatchObject({
      hint: 'initial',
      hintCount: 1,
    });
    expect(move.board.typed).toBe('天');
    expect(move.board.judgement).toBe(refused.board.judgement);
  });

  it('should say nothing for 提示 asked again before the reader moves', () => {
    const first = climbLadder(start(), { type: 'hint' }, context);
    const again = climbLadder(first.board, { type: 'hint' }, context);

    expect(again.announcement).toBe('試下改聲母');
    expect(again.board.climb.ladder.hintCount).toBe(1);
  });

  it('should drop the hint with a step', () => {
    const hinted = climbLadder(start(), { type: 'hint' }, context);

    const move = playAll(addCharacter('交'), hinted.board);

    expect(move.board.climb.ladder.hint).toBeNull();
  });

  it('should end the ladder given up, with the answer and the time, and move focus to the end', () => {
    const move = playAll([...addCharacter('交'), { type: 'giveUp' }]);

    const { ladder } = move.board.climb;
    expect(ladder.state).toBe('givenUp');
    expect(move.announcement).toBe(
      '挑戰失敗。答案：交 gaau1、搞 gaau2、狗 gau2。',
    );
    expect(move.focus).toBe('end');
    expect(move.board.climb).toEqual({ ...climb, ladder, time: 83_000 });
  });

  it('should count the time of the context as the ladder ends', () => {
    const move = playAll([{ type: 'giveUp' }], start(), {
      ...context,
      time: 5_000,
    });

    expect(move.board.climb.time).toBe(5_000);
  });

  it('should ignore every action once the ladder is over', () => {
    const { board } = playAll([...addCharacter('交'), ...addCharacter('搞')]);

    for (const action of [
      type('天'),
      add,
      { type: 'take', step: board.climb.ladder.steps[0]! },
      { type: 'undo' },
      { type: 'goBack', length: 0 },
      { type: 'follow', path: [] },
      { type: 'hint' },
      { type: 'giveUp' },
    ] satisfies ClimbAction[]) {
      expect(climbLadder(board, action, context)).toEqual({
        board,
        announcement: '',
      });
    }
  });
});
