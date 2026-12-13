// What a round of the mistake bank says, in place of what its score would

// After 答啱！ or 答錯！: how far the question is from leaving the bank
export const getMistakeNote = (
  isRight: boolean,
  rightAnswersNeeded: number,
) => {
  if (!isRight) {
    return '由頭計過';
  }
  return rightAnswersNeeded === 0
    ? '已移出錯題庫'
    : `仲差 ${rightAnswersNeeded} 次`;
};

// At the end: what is left in the bank
export const getBankMessage = (mistakeCount: number) =>
  mistakeCount === 0 ? '錯題庫清晒喇！' : `錯題庫仲有 ${mistakeCount} 題`;
