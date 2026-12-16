import { describe, expect, it } from 'vitest';
import { explainTyped } from './nonJyutping';

const explainLetters = (letters: string) =>
  explainTyped({ letters })?.explanation;
const explainStart = (start: string) => explainTyped({ start })?.explanation;
const explainKey = (key: string) => explainTyped({ key })?.explanation;
const explainTone = (letters: string, tone: string, tones: string[]) =>
  explainTyped({ letters, tone, tones })?.explanation;

describe('explainTyped', () => {
  it('should give the mistake, naming each right part it could be', () => {
    expect(explainTyped({ letters: 'chan' })).toEqual({
      kind: 'nonJyutping',
      from: 'c 或者 z',
      to: 'ch',
      explanation: '粵拼冇 ch，寫 c 或者 z。',
    });
    expect(
      explainTyped({ letters: 'bat', tone: '4', tones: ['1', '6'] }),
    ).toEqual({
      kind: 'nonJyutping',
      from: '1 或者 6',
      to: '4',
      explanation: '收 p、t、k，通常係 1、3、6 聲。',
    });
  });
});

describe('explainLetters', () => {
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
      expect(explainLetters(letters)).toBe(expected);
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
    expect(explainLetters(letters)).toBeUndefined();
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
    expect(explainLetters(letters)).toBe(expected);
  });

  it('should diagnose Pinyin yuan with the jyu nudge', () => {
    expect(explainLetters('yuan')).toBe('j 同 yu 都要寫：jyu。');
  });
});

// Letters that more than one mistake could make, from different syllables.
// Without the target, Jyutdle names one of them, always the same one.
describe('explainLetters when letters could be more than one mistake', () => {
  const YU = 'yu 係一個音，兩個字母都要寫。';
  const JYU = 'j 同 yu 都要寫：jyu。';
  const GW_KW = 'gw 或者 kw 係一個聲母，寫 w，唔寫 u。';
  const AI = '「米」嗰個音，寫 ai。';
  const initials = [
    ...['b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'ng', 'h'],
    ...['gw', 'kw', 'w', 'z', 'c', 's'],
  ];

  // Such as suen, from syun with ue or seon with uen
  it.each(initials.map((initial) => `${initial}uen`))(
    'should name yu, not eon, for %s',
    (letters) => {
      expect(explainLetters(letters)).toBe(YU);
    },
  );

  // Such as my, from mai with y or myu with y
  it.each(
    initials
      .filter((initial) => !['z', 'c', 's'].includes(initial))
      .map((initial) => `${initial}y`),
  )('should name ai, not yu, for %s', (letters) => {
    expect(explainLetters(letters)).toBe(AI);
  });

  it.each(['zy', 'cy', 'sy'])('should name yu, not ai, for %s', (letters) => {
    expect(explainLetters(letters)).toBe(YU);
  });

  it.each(['y', 'jy', 'yu', 'yun', 'yut', 'yuen'])(
    'should name jyu, not ai or a j written y, for %s',
    (letters) => {
      expect(explainLetters(letters)).toBe(JYU);
    },
  );

  it.each(['guo', 'kuo', 'quo', 'gue', 'kue', 'que', 'qui'])(
    'should name gw or kw, not uo, yu or q, for %s',
    (letters) => {
      expect(explainLetters(letters)).toBe(GW_KW);
    },
  );

  it.each([
    ['chaab', '粵拼冇 ch，寫 c 或者 z。'],
    ['zhue', '粵拼冇 zh，寫 z。'],
    ['chie', '粵拼冇 ch，寫 c 或者 z。'],
    ['shz', '粵拼冇 sh，寫 s。'],
    ['xz', '粵拼冇 x，寫 s。'],
    ['guaab', GW_KW],
    ['gueung', GW_KW],
    ['yaab', '英文 y 嗰個音，粵拼寫 j。'],
    ['yie', '英文 y 嗰個音，粵拼寫 j。'],
    ['yeung', '英文 y 嗰個音，粵拼寫 j。'],
  ])(
    'should name the initial spelt outside Jyutping first in %s',
    (letters, expected) => {
      expect(explainLetters(letters)).toBe(expected);
    },
  );

  it.each([
    ['kwoo', '粵拼冇 oo，寫 u。'],
    ['gwooi', '粵拼冇 oo，寫 u。'],
    ['gwud', '粵拼收 p、t、k，唔寫 b、d、g。'],
  ])('should name the final before the w of %s', (letters, expected) => {
    expect(explainLetters(letters)).toBe(expected);
  });

  // gwyu is spelt like tyu, though no syllable has it. guyu could as well be g
  // or k, then u and yu, so Jyutdle names nothing.
  it.each(['gwyu', 'guyu', 'kuyu', 'guyun', 'kuyut'])(
    'should name nothing for %s',
    (letters) => {
      expect(explainLetters(letters)).toBeUndefined();
    },
  );

  it.each([
    ['gwyn', YU],
    ['kwuet', YU],
    ['quyu', '粵拼冇 q，寫 c。'],
  ])('should explain %s', (letters, expected) => {
    expect(explainLetters(letters)).toBe(expected);
  });
});

describe('explainLetters on letters no syllable is spelt with', () => {
  it.each([
    ['ch', '粵拼冇 ch，寫 c 或者 z。'],
    ['chzz', '粵拼冇 ch，寫 c 或者 z。'],
    ['tszz', '粵拼冇 tsz，寫 c 或者 z。'],
    ['yzz', '英文 y 嗰個音，粵拼寫 j。'],
    ['yuzz', '英文 y 嗰個音，粵拼寫 j。'],
    ['quzz', '粵拼冇 q，寫 c。'],
    ['quu', 'gw 或者 kw 係一個聲母，寫 w，唔寫 u。'],
    ['quyz', '粵拼冇 q，寫 c。'],
    ['guix', 'gw 或者 kw 係一個聲母，寫 w，唔寫 u。'],
    ['guenx', 'gw 或者 kw 係一個聲母，寫 w，唔寫 u。'],
  ])(
    'should name an initial spelt outside Jyutping at the start of %s',
    (letters, expected) => {
      expect(explainLetters(letters)).toBe(expected);
    },
  );

  it.each(['gu', 'guzz', 'gunx'])(
    'should name nothing for %s, as gu starts syllables',
    (letters) => {
      expect(explainLetters(letters)).toBeUndefined();
    },
  );

  // Finals outside 粵拼對照表, such as 夾 gep6, end in p, t or k too
  it.each(['geb', 'zeb', 'ped', 'wed', 'zoed', 'oed'])(
    'should name the stopped coda of %s',
    (letters) => {
      expect(explainLetters(letters)).toBe('粵拼收 p、t、k，唔寫 b、d、g。');
    },
  );
});

describe('explainKey', () => {
  it('should explain q and x and return undefined for r and v', () => {
    expect(explainKey('q')).toBe('粵拼冇 q，試下用 c 或者 k。');
    expect(explainKey('x')).toBe('粵拼冇 x，寫 s。');
    expect(explainKey('r')).toBeUndefined();
    expect(explainKey('v')).toBeUndefined();
  });

  it('should explain y using the y initial rule', () => {
    expect(explainKey('y')).toBe('英文 y 嗰個音，粵拼寫 j。');
  });

  it.each([
    ['7', '粵拼只有 1–6 聲，第 7 聲（陰入）寫做 1。'],
    ['8', '粵拼只有 1–6 聲，第 8 聲（中入）寫做 3。'],
    ['9', '粵拼只有 1–6 聲，第 9 聲（陽入）寫做 6。'],
  ])('should explain the tone %s of nine', (key, expected) => {
    expect(explainKey(key)).toBe(expected);
  });

  it.each(['0', '1', '2', '5'])('should not explain the tone %s', (key) => {
    expect(explainKey(key)).toBeUndefined();
  });
});

describe('explainStart', () => {
  it.each([
    ['chaa', '粵拼冇 ch，寫 c 或者 z。'],
    ['shiu', '粵拼冇 sh，寫 s。'],
    ['yau', '英文 y 嗰個音，粵拼寫 j。'],
    ['guaa', 'gw 或者 kw 係一個聲母，寫 w，唔寫 u。'],
    ['kuan', 'gw 或者 kw 係一個聲母，寫 w，唔寫 u。'],
  ])('should explain non-Jyutping initial prefix %s', (letters, expected) => {
    expect(explainStart(letters)).toBe(expected);
  });

  it.each([
    ['cheung', '粵拼冇 ch，寫 c 或者 z。'],
    ['chzz', '粵拼冇 ch，寫 c 或者 z。'],
    ['quzz', '粵拼冇 q，寫 c。'],
    ['quo', 'gw 或者 kw 係一個聲母，寫 w，唔寫 u。'],
    ['guenx', 'gw 或者 kw 係一個聲母，寫 w，唔寫 u。'],
  ])('should explain the initial of %s', (letters, expected) => {
    expect(explainStart(letters)).toBe(expected);
  });

  it.each(['caan', 'yu', 'mm', 'hm', 'guen', 'kwoo', 'sab', 'guzz'])(
    'should return undefined for %s',
    (letters) => {
      expect(explainStart(letters)).toBeUndefined();
    },
  );

  it.each(['yui', 'yum', 'yup', 'yuu'])(
    'should explain y-initial prefix %s',
    (letters) => {
      expect(explainStart(letters)).toBe('英文 y 嗰個音，粵拼寫 j。');
    },
  );

  it('should exclude Pinyin yuan from the initial prefix nudge', () => {
    expect(explainStart('yuan')).toBeUndefined();
  });
});

describe('explainTone', () => {
  it('should explain non-stopped tones on stopped codas only when a stopped tone exists', () => {
    expect(explainTone('bat', '4', ['1', '6'])).toBe(
      '收 p、t、k，通常係 1、3、6 聲。',
    );
    expect(explainTone('bat', '3', ['1', '6'])).toBeUndefined();
    expect(explainTone('luk', '5', ['2'])).toBeUndefined();
    expect(explainTone('caan', '5', ['1', '4'])).toBeUndefined();
  });
});
