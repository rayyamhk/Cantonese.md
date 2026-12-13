import { describe, expect, it } from 'vitest';
import { getBankMessage, getMistakeNote } from './mistakeMessages';

describe('getMistakeNote', () => {
  it.each([
    [true, 2, '仲差 2 次'],
    [true, 1, '仲差 1 次'],
    [true, 0, '已移出錯題庫'],
    [false, 3, '由頭計過'],
  ])(
    'should follow an answer, right: %s, with %i needed: %s',
    (isRight, needed, note) => {
      expect(getMistakeNote(isRight, needed)).toBe(note);
    },
  );
});

describe('getBankMessage', () => {
  it('should say how many questions are left', () => {
    expect(getBankMessage(12)).toBe('錯題庫仲有 12 題');
  });

  it('should celebrate an empty bank', () => {
    expect(getBankMessage(0)).toBe('錯題庫清晒喇！');
  });
});
