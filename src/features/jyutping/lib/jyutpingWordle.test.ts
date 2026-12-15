import { describe, expect, it } from 'vitest';
import {
  appendKey,
  buildWordleDictionary,
  createWordle,
  evaluateGuess,
  getKeyboardStatuses,
  getToneGroup,
  submitGuess,
} from './jyutpingWordle';
import { buildSyllableDictionary } from './syllables';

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

describe('buildWordleDictionary', () => {
  it('should collect valid syllables, sort CJK Basic chars first, and group tones by letters', () => {
    const dict = buildWordleDictionary(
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
  const dict = buildWordleDictionary(
    buildSyllableDictionary(sampleReadings, {}),
  );
  const target = { character: '餐', syllable: 'caan1' };

  it('should reject incomplete, missing tone, invalid, and duplicate guesses', () => {
    const initial = createWordle(target);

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
    const initial = createWordle(target);
    const won = submitGuess(initial, 'caan1', dict);
    expect(won.accepted).toBe(true);
    expect(won.state.status).toBe('won');

    // Also test losing after 6 valid distinct wrong guesses
    const extraDict = buildWordleDictionary(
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
    let state = createWordle(target);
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

  it('should upgrade keyboard statuses only for keys actually guessed', () => {
    const initial = createWordle(target);
    const r1 = submitGuess(initial, 'saan1', dict);
    const r2 = submitGuess(r1.state, 'caan4', dict);
    const r3 = submitGuess(r2.state, 'caan2', dict);
    const statuses = getKeyboardStatuses(r3.state.guesses);

    expect(statuses['s']).toBe('absent');
    expect(statuses['c']).toBe('correct');
    expect(statuses['4']).toBe('absent');
    expect(statuses['2']).toBe('present');
    expect(statuses['1']).toBe('correct');
    // Untried tones in the eliminated yang group stay undefined
    expect(statuses['5']).toBeUndefined();
    expect(statuses['6']).toBeUndefined();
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
