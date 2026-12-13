// The rules of 錯題庫, the questions of a game that the reader got wrong: a
// wrong answer puts a question in, and enough right answers in a row take it
// out. They know nothing about what a question is, or where the bank is kept.

// For each question in the bank, by what it is known by, its right answers in a
// row since the last wrong one
export type MistakeBank = ReadonlyMap<string, number>;

export const emptyMistakeBank: MistakeBank = new Map();

// Right answers in a row that take a question out. In a row, as a guess among
// the four options of 估一估 is right one time in four.
export const RIGHT_ANSWERS_TO_LEAVE = 3;

// The bank after an answer, or the same bank where the answer changes nothing
export const recordAnswer = (
  bank: MistakeBank,
  id: string,
  isRight: boolean,
): MistakeBank => {
  if (!isRight) {
    return new Map(bank).set(id, 0);
  }
  const count = bank.get(id);
  if (count === undefined) {
    return bank;
  }
  const next = new Map(bank);
  if (count + 1 >= RIGHT_ANSWERS_TO_LEAVE) {
    next.delete(id);
  } else {
    next.set(id, count + 1);
  }
  return next;
};

// How many more right answers in a row take the question out, or 0 when it is
// not in the bank
export const rightAnswersNeeded = (bank: MistakeBank, id: string) => {
  const count = bank.get(id);
  return count === undefined ? 0 : RIGHT_ANSWERS_TO_LEAVE - count;
};
