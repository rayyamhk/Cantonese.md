import { describe, expect, it } from 'vitest';
import {
  diagnoseNonJyutping,
  explainNonJyutpingPrefix,
  explainStoppedCodaTone,
  explainUnusedLetter,
} from './nonJyutping';

describe('diagnoseNonJyutping', () => {
  it.each([
    ['yau', '英文 y 嗰個音，粵拼寫 j。'],
    ['yuk', '英文 y 嗰個音，粵拼寫 j。'],
    ['yung', '英文 y 嗰個音，粵拼寫 j。'],
    ['chan', '粵拼冇 ch，寫 c 或者 z。'],
    ['tsou', '粵拼冇 ts，寫 c 或者 z。'],
    ['shiu', '粵拼冇 sh，寫 s。'],
    ['cheung', '粵拼冇 ch，寫 c 或者 z。'],
    ['sheung', '粵拼冇 sh，寫 s。'],
    ['shui', '粵拼冇 sh，寫 s。'],
    ['cha', '粵拼冇 ch，寫 c 或者 z。'],
    ['quong', 'gw 或者 kw 係一個聲母，寫 w，唔寫 u。'],
    ['guaa', 'gw 或者 kw 係一個聲母，寫 w，唔寫 u。'],
    ['qing', '粵拼冇 q，寫 c。'],
    ['gwun', '後面係 u，唔使加 w。'],
    ['fa', '後面冇韻尾，一定寫 aa。'],
    ['soei', 'i、n、t 前面寫 eo，唔寫 oe。'],
    ['ceun', 'i、n、t 前面寫 eo，唔寫 eu。'],
    ['heong', 'ng、k 前面寫 oe。'],
    ['heo', '後面冇韻尾，寫 oe。'],
    ['sue', 'yu 係一個音，兩個字母都要寫。'],
    ['syn', 'yu 係一個音，兩個字母都要寫。'],
    ['guen', 'yu 係一個音，兩個字母都要寫。'],
    ['kuet', 'yu 係一個音，兩個字母都要寫。'],
    ['yu', 'j 同 yu 都要寫：jyu。'],
    ['jyt', 'j 同 yu 都要寫：jyu。'],
    ['yt', 'j 同 yu 都要寫：jyu。'],
    ['y', 'j 同 yu 都要寫：jyu。'],
    ['see', '粵拼冇 ee，寫 ei 或者 i。'],
    ['sie', '粵拼冇 ie，寫 ei 或者 i。'],
    ['sze', '「詩」嗰個音，寫 i。'],
    ['sz', '「詩」嗰個音，寫 i。'],
    ['foong', '粵拼冇 oo，寫 u。'],
    ['my', '「米」嗰個音，寫 ai。'],
    ['sab', '粵拼收 p、t、k，唔寫 b、d、g。'],
    ['jad', '粵拼收 p、t、k，唔寫 b、d、g。'],
    ['sig', '粵拼收 p、t、k，唔寫 b、d、g。'],
    ['mm', '粵拼冇 mm，寫 m。'],
  ])(
    'should diagnose %s directly without a dictionary',
    (letters, expected) => {
      expect(diagnoseNonJyutping(letters)).toBe(expected);
    },
  );

  it.each([
    'tyu',
    'tui',
    'tak',
    'boi',
    'dun',
    'aam',
    'len',
    'bu',
    'ju',
    'jaan',
    'zzzz',
    'hhm',
    'hmm',
  ])('should return undefined for %s', (letters) => {
    expect(diagnoseNonJyutping(letters)).toBeUndefined();
  });

  it.each([
    ['yui', '英文 y 嗰個音，粵拼寫 j。'],
    ['yum', '英文 y 嗰個音，粵拼寫 j。'],
    ['yup', '英文 y 嗰個音，粵拼寫 j。'],
    ['yuu', '英文 y 嗰個音，粵拼寫 j。'],
    ['yeoi', '英文 y 嗰個音，粵拼寫 j。'],
    ['yun', 'j 同 yu 都要寫：jyu。'],
    ['yut', 'j 同 yu 都要寫：jyu。'],
    ['yue', 'j 同 yu 都要寫：jyu。'],
    ['yuen', 'j 同 yu 都要寫：jyu。'],
  ])('should diagnose y-initial %s', (letters, expected) => {
    expect(diagnoseNonJyutping(letters)).toBe(expected);
  });

  it('should diagnose Pinyin yuan with the jyu nudge', () => {
    expect(diagnoseNonJyutping('yuan')).toBe('j 同 yu 都要寫：jyu。');
  });
});

describe('explainUnusedLetter', () => {
  it('should explain q and x and return undefined for r and v', () => {
    expect(explainUnusedLetter('q')).toBe('粵拼冇 q，試下用 c 或者 k。');
    expect(explainUnusedLetter('x')).toBe('粵拼冇 x，寫 s。');
    expect(explainUnusedLetter('r')).toBeUndefined();
    expect(explainUnusedLetter('v')).toBeUndefined();
  });

  it('should explain y using the y initial rule', () => {
    expect(explainUnusedLetter('y')).toBe('英文 y 嗰個音，粵拼寫 j。');
  });
});

describe('explainNonJyutpingPrefix', () => {
  it.each([
    ['chaa', '粵拼冇 ch，寫 c 或者 z'],
    ['shiu', '粵拼冇 sh，寫 s'],
    ['yau', '英文 y 嗰個音，粵拼寫 j'],
    ['guaa', 'gw 或者 kw 係一個聲母，寫 w，唔寫 u'],
    ['kuan', 'gw 或者 kw 係一個聲母，寫 w，唔寫 u'],
  ])('should explain non-Jyutping initial prefix %s', (letters, expected) => {
    expect(explainNonJyutpingPrefix(letters)).toBe(expected);
  });

  it.each(['caan', 'yu', 'mm', 'hm'])(
    'should return undefined for %s',
    (letters) => {
      expect(explainNonJyutpingPrefix(letters)).toBeUndefined();
    },
  );

  it.each(['yui', 'yum', 'yup', 'yuu'])(
    'should explain y-initial prefix %s',
    (letters) => {
      expect(explainNonJyutpingPrefix(letters)).toBe('英文 y 嗰個音，粵拼寫 j');
    },
  );

  it('should exclude Pinyin yuan from the initial prefix nudge', () => {
    expect(explainNonJyutpingPrefix('yuan')).toBeUndefined();
  });
});

describe('explainStoppedCodaTone', () => {
  it('should explain non-stopped tones on stopped codas only when a stopped tone exists', () => {
    expect(explainStoppedCodaTone('bat', '4', ['1', '6'])).toBe(
      '收 p、t、k，通常係 1、3、6 聲。',
    );
    expect(explainStoppedCodaTone('bat', '3', ['1', '6'])).toBeUndefined();
    expect(explainStoppedCodaTone('luk', '5', ['2'])).toBeUndefined();
    expect(explainStoppedCodaTone('caan', '5', ['1', '4'])).toBeUndefined();
  });
});
