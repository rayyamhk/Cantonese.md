import { describe, expect, it } from 'vitest';
import { buildSyllableDictionary } from '@/features/jyutping/lib/syllables';
import {
  appendKey,
  appendPiece,
  buildJyutdleDictionary,
  createJyutdle,
  evaluateGuess,
  getKeyboardStatuses,
  getToneGroup,
  isPieceRuledOut,
  submitGuess,
} from './jyutdle';

const sampleReadings = {
  餐: ['caan1'],
  產: ['caan2'],
  殘: ['caan4'],
  棧: ['caan6'],
  山: ['saan1'],
  早: ['zou2'],
  㺗: ['caan1'],
  親: ['can1'],
  好: ['hou2'],
  豪: ['hou4'],
  打: ['daa2'],
  帶: ['daai3'],
  大: ['daai6'],
  班: ['baan1'],
};

describe('buildJyutdleDictionary', () => {
  it('should collect valid syllables, sort CJK Basic chars first, and group tones by letters', () => {
    const dict = buildJyutdleDictionary(
      buildSyllableDictionary(sampleReadings, {}),
    );

    expect(dict.validSyllables.has('caan1')).toBe(true);
    expect(dict.validSyllables.has('caan5')).toBe(false);
    // CJK Basic '餐' comes before Extension-A '㺗'
    expect(dict.syllableCharacters.get('caan1')).toEqual(['餐', '㺗']);
    expect(dict.byLetters.get('caan')).toEqual(['1', '2', '4', '6']);
  });
});

describe('getToneGroup', () => {
  it('should classify 1–3 as yin and 4–6 as yang', () => {
    expect(['1', '2', '3'].map(getToneGroup)).toEqual(['yin', 'yin', 'yin']);
    expect(['4', '5', '6'].map(getToneGroup)).toEqual(['yang', 'yang', 'yang']);
  });
});

describe('evaluateGuess', () => {
  it('should evaluate exact matches and Yin/Yang tone groups', () => {
    // Target: caan1 (yin)
    // Guess:  saan2 (yin) → s absent, a correct, a correct, n correct, 2 present (yin)
    const tiles = evaluateGuess('saan2', 'caan1');

    expect(tiles).toEqual([
      { char: 's', status: 'absent', isTone: false },
      { char: 'a', status: 'correct', isTone: false },
      { char: 'a', status: 'correct', isTone: false },
      { char: 'n', status: 'correct', isTone: false },
      { char: '2', status: 'present', isTone: true, toneGroup: 'yin' },
    ]);
  });

  it('should mark opposite tone register as absent', () => {
    const tiles = evaluateGuess('caan4', 'caan1');
    expect(tiles.at(-1)).toEqual({
      char: '4',
      status: 'absent',
      isTone: true,
      toneGroup: 'yang',
    });
  });

  it('should handle duplicate letters accurately (aa vs a)', () => {
    // Target: daai3 (two a's at 1,2) vs Guess: baan1 (two a's at 1,2)
    expect(evaluateGuess('baan1', 'daai3').map((t) => t.status)).toEqual([
      'absent',
      'correct',
      'correct',
      'absent',
      'present',
    ]);

    // Target: can1 (one a at 1) vs Guess: daa2 (two a's at 1,2) → only one 'a' matches
    expect(evaluateGuess('daa2', 'can1').map((t) => t.status)).toEqual([
      'absent',
      'correct',
      'absent',
      'present',
    ]);
  });
});

describe('submitGuess and keyboard statuses', () => {
  const dict = buildJyutdleDictionary(
    buildSyllableDictionary(sampleReadings, {}),
  );
  const target = { character: '餐', syllable: 'caan1' };

  it('should reject incomplete, missing tone, invalid, and duplicate guesses', () => {
    const initial = createJyutdle(target);

    expect(submitGuess(initial, 'ca', dict)).toMatchObject({
      accepted: false,
      reason: 'incomplete',
    });
    expect(submitGuess(initial, 'caan', dict)).toMatchObject({
      accepted: false,
      reason: 'missingTone',
    });
    expect(submitGuess(initial, 'caan5', dict)).toMatchObject({
      accepted: false,
      reason: 'invalid',
    });

    const first = submitGuess(initial, 'saan1', dict);
    expect(first.accepted).toBe(true);
    expect(submitGuess(first.state, 'saan1', dict)).toMatchObject({
      accepted: false,
      reason: 'duplicate',
    });
  });

  it('should win on exact target syllable and lose after 6 wrong guesses', () => {
    const initial = createJyutdle(target);
    const won = submitGuess(initial, 'caan1', dict);
    expect(won.accepted).toBe(true);
    expect(won.state.status).toBe('won');

    // Also test losing after 6 valid distinct wrong guesses
    const extraDict = buildJyutdleDictionary(
      buildSyllableDictionary(
        {
          ...sampleReadings,
          山: ['saan1'],
          散: ['saan2'],
          汕: ['saan3'],
          棧: ['caan6'],
          殘: ['caan4'],
          產: ['caan2'],
          班: ['baan1'],
        },
        {},
      ),
    );
    let state = createJyutdle(target);
    for (const g of ['saan1', 'saan2', 'saan3', 'caan2', 'caan4', 'caan6']) {
      const res = submitGuess(state, g, extraDict);
      expect(res.accepted).toBe(true);
      state = res.state;
    }
    expect(state.status).toBe('lost');
    expect(submitGuess(state, 'caan1', extraDict)).toMatchObject({
      accepted: false,
      reason: 'gameOver',
    });
  });

  it('should upgrade keyboard statuses and grey out the eliminated tone group', () => {
    const initial = createJyutdle(target);
    const r1 = submitGuess(initial, 'saan1', dict);
    const r2 = submitGuess(r1.state, 'caan4', dict);
    const r3 = submitGuess(r2.state, 'caan2', dict);
    const statuses = getKeyboardStatuses(r3.state.guesses);

    expect(statuses['s']).toBe('absent');
    expect(statuses['c']).toBe('correct');
    expect(statuses['4']).toBe('absent');
    expect(statuses['2']).toBe('present');
    expect(statuses['1']).toBe('correct');
    // Untried tones in the eliminated yang group are marked absent
    expect(statuses['5']).toBe('absent');
    expect(statuses['6']).toBe('absent');
    // Untried tone 3 in the active yin group stays undefined
    expect(statuses['3']).toBeUndefined();

    // Grey tone eliminates its own group (e.g. guessing yin 2 against yang target)
    const yangDict = buildJyutdleDictionary({
      waa2: { shown: '話', characters: '話' },
      waa4: { shown: '華', characters: '華' },
      waa6: { shown: '話', characters: '話' },
    });
    const yangStart = createJyutdle({ character: '話', syllable: 'waa6' });
    const afterYinMiss = submitGuess(yangStart, 'waa2', yangDict);
    expect(getKeyboardStatuses(afterYinMiss.state.guesses)).toMatchObject({
      '1': 'absent',
      '2': 'absent',
      '3': 'absent',
    });
    expect(
      getKeyboardStatuses(afterYinMiss.state.guesses)['4'],
    ).toBeUndefined();
    expect(
      getKeyboardStatuses(afterYinMiss.state.guesses)['5'],
    ).toBeUndefined();
    expect(
      getKeyboardStatuses(afterYinMiss.state.guesses)['6'],
    ).toBeUndefined();

    // Yellow tone eliminates the opposite group (guessing yang 4 against yang 6)
    const afterYangNear = submitGuess(yangStart, 'waa4', yangDict);
    expect(getKeyboardStatuses(afterYangNear.state.guesses)).toMatchObject({
      '1': 'absent',
      '2': 'absent',
      '3': 'absent',
      '4': 'present',
    });
    expect(
      getKeyboardStatuses(afterYangNear.state.guesses)['5'],
    ).toBeUndefined();
    expect(
      getKeyboardStatuses(afterYangNear.state.guesses)['6'],
    ).toBeUndefined();
  });
});

describe('appendKey', () => {
  it('should enforce letters in letter slots, tones in tone slot, and block unused letters', () => {
    expect(appendKey('', 'q', 5)).toMatchObject({
      ok: false,
      reason: 'unusedLetter',
    });
    expect(appendKey('', '1', 5)).toMatchObject({
      ok: false,
      reason: 'needLettersFirst',
    });
    expect(appendKey('caa', 'n', 5)).toEqual({ ok: true, draft: 'caan' });
    expect(appendKey('caan', 'a', 5)).toMatchObject({
      ok: false,
      reason: 'needTone',
    });
    expect(appendKey('caan', '1', 5)).toEqual({ ok: true, draft: 'caan1' });
    expect(appendKey('caan1', '2', 5)).toMatchObject({
      ok: false,
      reason: 'full',
    });
  });

  it('should reject 0, 7, 8, 9 as invalidTone and other characters as invalidKey in any unfilled slot', () => {
    for (const digit of ['0', '7', '8', '9']) {
      expect(appendKey('', digit, 5)).toMatchObject({
        ok: false,
        reason: 'invalidTone',
        key: digit,
      });
      expect(appendKey('caan', digit, 5)).toMatchObject({
        ok: false,
        reason: 'invalidTone',
        key: digit,
      });
    }
    expect(appendKey('', '-', 5)).toMatchObject({
      ok: false,
      reason: 'invalidKey',
      key: '-',
    });
    expect(appendKey('caan', '餐', 5)).toMatchObject({
      ok: false,
      reason: 'invalidKey',
      key: '餐',
    });
  });
});

describe('appendPiece', () => {
  it('should add a piece whole when it fits, or refuse it whole when longer than remaining letter slots', () => {
    expect(appendPiece('', 'gw', 5)).toEqual({ ok: true, draft: 'gw' });
    expect(appendPiece('gw', 'aa', 5)).toEqual({ ok: true, draft: 'gwaa' });
    // Target length 5 → 4 letter slots; draft 'saa' leaves 1 letter slot
    expect(appendPiece('saa', 'ng', 5)).toEqual({
      ok: false,
      draft: 'saa',
      reason: 'pieceTooLong',
      key: 'ng',
    });
    // Target length 3 → 2 letter slots; draft 's' leaves 1 letter slot
    expect(appendPiece('s', 'aa', 3)).toEqual({
      ok: false,
      draft: 's',
      reason: 'pieceTooLong',
      key: 'aa',
    });
  });

  it('should refuse a letter piece on the tone slot with needTone instead of pieceTooLong', () => {
    expect(appendPiece('caan', 'aa', 5)).toEqual({
      ok: false,
      draft: 'caan',
      reason: 'needTone',
      key: 'aa',
    });
    expect(appendPiece('caan', 'n', 5)).toEqual({
      ok: false,
      draft: 'caan',
      reason: 'needTone',
      key: 'n',
    });
  });

  it('should enforce needLettersFirst for an early tone and full for a completed row', () => {
    expect(appendPiece('ca', '1', 5)).toEqual({
      ok: false,
      draft: 'ca',
      reason: 'needLettersFirst',
      key: '1',
    });
    expect(appendPiece('caan', '1', 5)).toEqual({ ok: true, draft: 'caan1' });
    expect(appendPiece('caan1', 'aa', 5)).toEqual({
      ok: false,
      draft: 'caan1',
      reason: 'full',
      key: 'aa',
    });
    expect(appendPiece('caan1', '2', 5)).toEqual({
      ok: false,
      draft: 'caan1',
      reason: 'full',
      key: '2',
    });
  });
});

describe('isPieceRuledOut', () => {
  const statuses = {
    b: 'absent',
    g: 'correct',
    w: 'absent',
    a: 'present',
    n: 'present',
  } as const;

  it('should rule out a piece when any letter of it is absent', () => {
    expect(isPieceRuledOut('b', statuses)).toBe(true);
    expect(isPieceRuledOut('gw', statuses)).toBe(true);
  });

  it('should not rule out a piece whose letters are right, misplaced or not tried', () => {
    expect(isPieceRuledOut('g', statuses)).toBe(false);
    expect(isPieceRuledOut('ng', statuses)).toBe(false);
    expect(isPieceRuledOut('aa', statuses)).toBe(false);
    expect(isPieceRuledOut('', statuses)).toBe(false);
  });
});
