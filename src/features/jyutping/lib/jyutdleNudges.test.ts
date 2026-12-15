import { describe, expect, it } from 'vitest';
import { buildJyutdleDictionary } from './jyutdle';
import {
  explainJyutdleInputRejection,
  explainJyutdleSubmitRejection,
} from './jyutdleNudges';

const dict = buildJyutdleDictionary({
  caan1: { shown: '餐', characters: '餐' },
  caan2: { shown: '產', characters: '產' },
  caan4: { shown: '殘', characters: '殘' },
  can1: { shown: '親', characters: '親' },
  jau2: { shown: '友', characters: '友' },
  siu3: { shown: '笑', characters: '笑' },
  zou2: { shown: '早', characters: '早' },
  fung1: { shown: '風', characters: '風' },
  si1: { shown: '詩', characters: '詩' },
  bat1: { shown: '不', characters: '不' },
  bat6: { shown: '拔', characters: '拔' },
});

describe('explainJyutdleInputRejection', () => {
  it('should give targeted hints for unused letters and ch/sh overflow onto tone slot', () => {
    expect(explainJyutdleInputRejection('unusedLetter', 'x', '', 4)).toBe(
      '粵拼冇 x，寫 s。',
    );
    expect(explainJyutdleInputRejection('unusedLetter', 'r', '', 4)).toBe(
      '粵拼唔會用到 r。',
    );
    expect(explainJyutdleInputRejection('needLettersFirst', '1', 'ca', 4)).toBe(
      '要打齊 4 個字母先入聲調。',
    );
    expect(explainJyutdleInputRejection('needTone', 'n', 'chaa', 4)).toBe(
      '粵拼冇 ch，寫 c 或者 z；最後一格要入聲調（1–6）。',
    );
    expect(explainJyutdleInputRejection('needTone', 'n', 'guaa', 4)).toBe(
      'gw 或者 kw 係一個聲母，寫 w，唔寫 u；最後一格要入聲調（1–6）。',
    );
    expect(explainJyutdleInputRejection('needTone', 'n', 'caan', 4)).toBe(
      '最後一格要入聲調（1–6）。',
    );
  });

  it('should suggest both c and k when pressing unused letter q', () => {
    expect(explainJyutdleInputRejection('unusedLetter', 'q', '', 4)).toBe(
      '粵拼冇 q，試下用 c 或者 k。',
    );
  });

  it('should explain 7, 8, 9, 0 and other non-Jyutping keys', () => {
    expect(explainJyutdleInputRejection('invalidTone', '7', 'caan', 4)).toBe(
      '粵拼只有 1–6 聲，第 7 聲（陰入）寫做 1。',
    );
    expect(explainJyutdleInputRejection('invalidTone', '8', 'caan', 4)).toBe(
      '粵拼只有 1–6 聲，第 8 聲（中入）寫做 3。',
    );
    expect(explainJyutdleInputRejection('invalidTone', '9', '', 4)).toBe(
      '粵拼只有 1–6 聲，第 9 聲（陽入）寫做 6。',
    );
    expect(explainJyutdleInputRejection('invalidTone', '0', '', 4)).toBe(
      '粵拼只有 1–6 聲，冇第 0 聲。',
    );
    expect(explainJyutdleInputRejection('invalidKey', '-', '', 4)).toBe(
      '只可以打英文字母（a–z）同聲調（1–6）。',
    );
  });

  it('should explain pieceTooLong with the remaining letter slot count', () => {
    expect(explainJyutdleInputRejection('pieceTooLong', 'aa', 's', 2)).toBe(
      '得返 1 格，放唔落 aa。',
    );
    expect(explainJyutdleInputRejection('pieceTooLong', 'ng', 'saa', 4)).toBe(
      '得返 1 格，放唔落 ng。',
    );
  });
});

describe('explainJyutdleSubmitRejection', () => {
  it('should catch Hong Kong romanization habits without knowing any target', () => {
    expect(explainJyutdleSubmitRejection('invalid', 'yau2', 4, dict)).toBe(
      '英文 y 嗰個音，粵拼寫 j。',
    );
    expect(explainJyutdleSubmitRejection('invalid', 'chan1', 5, dict)).toBe(
      '粵拼冇 ch，寫 c 或者 z。',
    );
    expect(explainJyutdleSubmitRejection('invalid', 'shiu3', 5, dict)).toBe(
      '粵拼冇 sh，寫 s。',
    );
    expect(explainJyutdleSubmitRejection('invalid', 'tsou2', 5, dict)).toBe(
      '粵拼冇 ts，寫 c 或者 z。',
    );
    expect(explainJyutdleSubmitRejection('invalid', 'foong1', 6, dict)).toBe(
      '粵拼冇 oo，寫 u。',
    );
    expect(explainJyutdleSubmitRejection('invalid', 'see1', 4, dict)).toBe(
      '粵拼冇 ee，寫 ei 或者 i。',
    );
  });

  it('should explain stopped-coda tone rules and missing tones for valid letter bases', () => {
    expect(explainJyutdleSubmitRejection('invalid', 'bat4', 4, dict)).toBe(
      '收 p、t、k，通常係 1、3、6 聲。',
    );
    expect(explainJyutdleSubmitRejection('invalid', 'caan5', 5, dict)).toBe(
      '「caan」冇第 5 聲，試下其他聲調。',
    );
    expect(explainJyutdleSubmitRejection('missingTone', 'caan', 5, dict)).toBe(
      '記得最後加聲調（1–6）。',
    );
    expect(explainJyutdleSubmitRejection('missingTone', 'yau', 4, dict)).toBe(
      '英文 y 嗰個音，粵拼寫 j。 記得最後加聲調（1–6）。',
    );
  });

  it('should fall back cleanly for unrecognized invalid syllables and valid-looking gaps', () => {
    expect(explainJyutdleSubmitRejection('invalid', 'zzzz1', 5, dict)).toBe(
      '粵拼冇「zzzz」呢個音。',
    );
    expect(explainJyutdleSubmitRejection('incomplete', 'ca', 5, dict)).toBe(
      '未打完，仲差 3 格。',
    );
    expect(explainJyutdleSubmitRejection('duplicate', 'caan1', 5, dict)).toBe(
      '你已經估過呢個音喇。',
    );
  });

  it('should give non-Jyutping nudges consistently across tones and fall back honestly for valid-looking gaps', () => {
    const gapDict = buildJyutdleDictionary({
      zaan3: { shown: '讚', characters: '讚' },
      jan4: { shown: '人', characters: '人' },
      caan1: { shown: '餐', characters: '餐' },
      zaan2: { shown: '盞', characters: '盞' },
      tyut3: { shown: '脫', characters: '脫' },
      teoi2: { shown: '腿', characters: '腿' },
      dak1: { shown: '得', characters: '得' },
      deon1: { shown: '敦', characters: '敦' },
      dan2: { shown: '等', characters: '等' },
      dyun3: { shown: '斷', characters: '斷' },
      am1: { shown: '庵', characters: '庵' },
      lem2: { shown: null, characters: '𦧷' },
      buk1: { shown: '卜', characters: '卜' },
      seoi2: { shown: '水', characters: '水' },
      sap6: { shown: '十', characters: '十' },
      faa1: { shown: '花', characters: '花' },
      faat3: { shown: '發', characters: '發' },
      ze6: { shown: '謝', characters: '謝' },
      ti4: { shown: null, characters: '𢚖' },
    });

    // Valid-looking Jyutping combinations that do not exist in the dictionary
    for (const typed of [
      'tyu2',
      'tui2',
      'tak1',
      'dun1',
      'dun2',
      'dun3',
      'aam1',
      'len1',
      'bu1',
      'jaan4',
    ]) {
      const letters = typed.slice(0, -1);
      expect(
        explainJyutdleSubmitRejection('invalid', typed, typed.length, gapDict),
      ).toBe(`粵拼冇「${letters}」呢個音。`);
    }

    // Missing tone on valid-looking gaps shows only the tone reminder
    for (const letters of ['tyu', 'tui', 'jaan']) {
      expect(
        explainJyutdleSubmitRejection(
          'missingTone',
          letters,
          letters.length + 1,
          gapDict,
        ),
      ).toBe('記得最後加聲調（1–6）。');
    }

    // True non-Jyutping spellings give the same nudge regardless of tone
    for (const tone of ['1', '2', '3', '4', '5', '6']) {
      expect(
        explainJyutdleSubmitRejection('invalid', `chaan${tone}`, 6, gapDict),
      ).toBe('粵拼冇 ch，寫 c 或者 z。');
      expect(
        explainJyutdleSubmitRejection('invalid', `fa${tone}`, 3, gapDict),
      ).toBe('後面冇韻尾，一定寫 aa。');
      expect(
        explainJyutdleSubmitRejection('invalid', `tze${tone}`, 4, gapDict),
      ).toBe('粵拼冇 tz，寫 z。');
    }
    expect(explainJyutdleSubmitRejection('invalid', 'soei2', 5, gapDict)).toBe(
      'i、n、t 前面寫 eo，唔寫 oe。',
    );
    expect(explainJyutdleSubmitRejection('invalid', 'sab6', 4, gapDict)).toBe(
      '粵拼收 p、t、k，唔寫 b、d、g。',
    );
  });

  it('should nudge y-initial spellings outside jyu when submitted with or without a tone', () => {
    for (const letters of [
      'yui',
      'yum',
      'yup',
      'yuu',
      'yau',
      'yeoi',
      'yuk',
      'yung',
    ]) {
      expect(
        explainJyutdleSubmitRejection(
          'invalid',
          `${letters}1`,
          letters.length + 1,
          dict,
        ),
      ).toBe('英文 y 嗰個音，粵拼寫 j。');
      expect(
        explainJyutdleSubmitRejection(
          'missingTone',
          letters,
          letters.length + 1,
          dict,
        ),
      ).toBe('英文 y 嗰個音，粵拼寫 j。 記得最後加聲調（1–6）。');
    }

    for (const letters of ['yu', 'yun', 'yut', 'yue', 'yuen']) {
      expect(
        explainJyutdleSubmitRejection(
          'invalid',
          `${letters}1`,
          letters.length + 1,
          dict,
        ),
      ).toBe('j 同 yu 都要寫：jyu。');
      expect(
        explainJyutdleSubmitRejection(
          'missingTone',
          letters,
          letters.length + 1,
          dict,
        ),
      ).toBe('j 同 yu 都要寫：jyu。 記得最後加聲調（1–6）。');
    }
  });

  it('should give Pinyin yuan the jyu nudge when submitted with or without a tone', () => {
    expect(explainJyutdleSubmitRejection('invalid', 'yuan4', 5, dict)).toBe(
      'j 同 yu 都要寫：jyu。',
    );
    expect(explainJyutdleSubmitRejection('missingTone', 'yuan', 5, dict)).toBe(
      'j 同 yu 都要寫：jyu。 記得最後加聲調（1–6）。',
    );
  });
});
