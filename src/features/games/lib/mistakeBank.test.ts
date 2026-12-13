import { describe, expect, it } from 'vitest';
import {
  emptyMistakeBank,
  recordAnswer,
  rightAnswersNeeded,
  type MistakeBank,
} from './mistakeBank';

// Answers one question over and over, from a bank
const answer = (answers: boolean[], bank: MistakeBank = emptyMistakeBank) =>
  answers.reduce((bank, isRight) => recordAnswer(bank, 'a', isRight), bank);

describe('recordAnswer', () => {
  it('should add a question answered wrong', () => {
    expect(answer([false])).toEqual(new Map([['a', 0]]));
  });

  it('should leave the bank as it was after a right answer to another question', () => {
    const bank = new Map([['b', 1]]);

    expect(answer([true], bank)).toBe(bank);
  });

  it('should count right answers in a row', () => {
    expect(answer([false, true])).toEqual(new Map([['a', 1]]));
    expect(answer([false, true, true])).toEqual(new Map([['a', 2]]));
  });

  it('should remove a question answered right 3 times in a row', () => {
    expect(answer([false, true, true, true])).toEqual(new Map());
  });

  it('should count from 0 again after a wrong answer', () => {
    expect(answer([false, true, true, false])).toEqual(new Map([['a', 0]]));
    expect(answer([false, true, true, false, true, true]).has('a')).toBe(true);
  });

  it('should add a question back when it is answered wrong again', () => {
    expect(answer([false, true, true, true, false])).toEqual(
      new Map([['a', 0]]),
    );
  });

  it('should change only the question answered, in a new bank', () => {
    const bank = new Map([
      ['a', 2],
      ['b', 1],
    ]);

    expect(answer([true], bank)).toEqual(new Map([['b', 1]]));
    expect(bank.size).toBe(2);
  });
});

describe('rightAnswersNeeded', () => {
  it.each([
    [[false], 3],
    [[false, true], 2],
    [[false, true, true], 1],
    [[false, true, true, true], 0],
    [[], 0], // Never in the bank
  ])('should be after %j: %i', (answers, needed) => {
    expect(rightAnswersNeeded(answer(answers), 'a')).toBe(needed);
  });
});
