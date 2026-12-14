import { describe, expect, it } from 'vitest';
import { buildWordleDictionary } from './jyutpingWordle';
import {
  explainWordleInputRejection,
  explainWordleSubmitRejection,
} from './wordleNudges';

const dict = buildWordleDictionary({
  餐: ['caan1'],
  產: ['caan2'],
  殘: ['caan4'],
  親: ['can1'],
  友: ['jau2'],
  笑: ['siu3'],
  早: ['zou2'],
  風: ['fung1'],
  詩: ['si1'],
  不: ['bat1'],
  拔: ['bat6'],
});

describe('explainWordleInputRejection', () => {
  it('should give targeted hints for unused letters and ch/sh overflow onto tone slot', () => {
    expect(explainWordleInputRejection('unusedLetter', 'x', '', 4)).toBe(
      '粵拼冇 x，寫 s。',
    );
    expect(explainWordleInputRejection('unusedLetter', 'r', '', 4)).toBe(
      '粵拼唔會用到 r。',
    );
    expect(explainWordleInputRejection('needLettersFirst', '1', 'ca', 4)).toBe(
      '要打齊 4 個字母先入聲調。',
    );
    expect(explainWordleInputRejection('needTone', 'n', 'chaa', 4)).toBe(
      '粵拼冇 ch，寫 c 或者 z；最後一格要入聲調（1–6）。',
    );
    expect(explainWordleInputRejection('needTone', 'n', 'caan', 4)).toBe(
      '最後一格要入聲調（1–6）。',
    );
  });
});

describe('explainWordleSubmitRejection', () => {
  it('should catch Hong Kong romanization habits without knowing any target', () => {
    expect(explainWordleSubmitRejection('invalid', 'yau2', 4, dict)).toBe(
      '英文 y 嗰個音，粵拼寫 j。',
    );
    expect(explainWordleSubmitRejection('invalid', 'chan1', 5, dict)).toBe(
      '粵拼冇 ch，寫 c。',
    );
    expect(explainWordleSubmitRejection('invalid', 'shiu3', 5, dict)).toBe(
      '粵拼冇 sh，寫 s。',
    );
    expect(explainWordleSubmitRejection('invalid', 'tsou2', 5, dict)).toBe(
      '粵拼冇 ts，寫 z。',
    );
    expect(explainWordleSubmitRejection('invalid', 'foong1', 6, dict)).toBe(
      '粵拼冇 oo，寫 u。',
    );
    expect(explainWordleSubmitRejection('invalid', 'see1', 4, dict)).toBe(
      '粵拼冇 ee，寫 i。',
    );
  });

  it('should explain stopped-coda tone rules and missing tones for valid letter bases', () => {
    expect(explainWordleSubmitRejection('invalid', 'bat4', 4, dict)).toBe(
      '收 p、t、k，通常係 1、3、6 聲。',
    );
    expect(explainWordleSubmitRejection('invalid', 'caan5', 5, dict)).toBe(
      '「caan」冇第 5 聲，試下其他聲調。',
    );
    expect(explainWordleSubmitRejection('missingTone', 'caan', 5, dict)).toBe(
      '記得最後加聲調（1–6）。',
    );
    expect(explainWordleSubmitRejection('missingTone', 'yau', 4, dict)).toBe(
      '英文 y 嗰個音，粵拼寫 j。 記得最後加聲調（1–6）。',
    );
  });

  it('should fall back cleanly for unrecognized invalid syllables', () => {
    expect(explainWordleSubmitRejection('invalid', 'zzzz1', 5, dict)).toBe(
      '搵唔到對應嘅中文字，檢查下拼法。',
    );
    expect(explainWordleSubmitRejection('incomplete', 'ca', 5, dict)).toBe(
      '未打完，仲差 3 格。',
    );
    expect(explainWordleSubmitRejection('duplicate', 'caan1', 5, dict)).toBe(
      '你已經估過呢個音喇。',
    );
  });
});
