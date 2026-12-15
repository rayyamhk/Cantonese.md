import { describe, expect, it } from 'vitest';
import { FINAL_ROWS, INITIALS } from '../jyutpingChart';
import { findChange, splitSyllable } from '../syllableParts';
import {
  explainCloseSyllable,
  findMistakenForms,
  findMistakes,
} from './commonMistakes';
import { diagnoseNonJyutping } from './nonJyutping';
import type { MistakeKind } from './types';

const KINDS: MistakeKind[] = [
  'nonJyutping',
  'misread',
  'lazySound',
  'hearing',
  'closeTone',
  'tone',
];

// What was typed for a character, what it reads, and the one mistake between
type Example = [
  character: string,
  typed: string,
  right: string,
  from: string,
  to: string,
  explanation: string,
];

// Each rule with a character that people write that way, through both functions
const itShouldExplain = (kind: MistakeKind, examples: Example[]) =>
  it.each(examples)(
    'should explain %s %s, which is %s',
    (_, typed, right, from, to, explanation) => {
      const mistake = { kind, from, to, explanation };
      expect(findMistakes(typed, right)).toEqual([mistake]);
      expect(findMistakenForms(right, [kind])).toContainEqual({
        form: typed,
        mistake,
      });
    },
  );

describe('an initial spelt another way', () => {
  itShouldExplain('nonJyutping', [
    ['有', 'yau5', 'jau5', 'j', 'y', '英文 y 嗰個音，粵拼寫 j。'],
    ['中', 'zhung1', 'zung1', 'z', 'zh', '粵拼冇 zh，寫 z。'],
    ['張', 'choeng1', 'zoeng1', 'z', 'ch', '粵拼冇 ch，寫 z。'],
    ['謝', 'tse6', 'ze6', 'z', 'ts', '粵拼冇 ts，寫 z。'],
    ['謝', 'tze6', 'ze6', 'z', 'tz', '粵拼冇 tz，寫 z。'],
    ['謝', 'dze6', 'ze6', 'z', 'dz', '粵拼冇 dz，寫 z。'],
    ['子', 'tszi2', 'zi2', 'z', 'tsz', '粵拼冇 tsz，寫 z。'],
    ['陳', 'chan4', 'can4', 'c', 'ch', '粵拼冇 ch，寫 c。'],
    ['徐', 'tseoi4', 'ceoi4', 'c', 'ts', '粵拼冇 ts，寫 c。'],
    ['清', 'qing1', 'cing1', 'c', 'q', '粵拼冇 q，寫 c。'],
    ['慈', 'tszi4', 'ci4', 'c', 'tsz', '粵拼冇 tsz，寫 c。'],
    ['石', 'shek6', 'sek6', 's', 'sh', '粵拼冇 sh，寫 s。'],
    ['先', 'xin1', 'sin1', 's', 'x', '粵拼冇 x，寫 s。'],
    ['瓜', 'guaa1', 'gwaa1', 'gw', 'gu', 'gw 係一個聲母，寫 w，唔寫 u。'],
    ['瓜', 'kuaa1', 'gwaa1', 'gw', 'ku', 'gw 係一個聲母，寫 w，唔寫 u。'],
    ['廣', 'quong2', 'gwong2', 'gw', 'qu', 'gw 係一個聲母，寫 w，唔寫 u。'],
    ['裙', 'kuan4', 'kwan4', 'kw', 'ku', 'kw 係一個聲母，寫 w，唔寫 u。'],
    ['裙', 'guan4', 'kwan4', 'kw', 'gu', 'kw 係一個聲母，寫 w，唔寫 u。'],
    ['裙', 'quan4', 'kwan4', 'kw', 'qu', 'kw 係一個聲母，寫 w，唔寫 u。'],
    ['官', 'gwun1', 'gun1', 'g', 'gw', '後面係 u，唔使加 w。'],
    ['姑', 'kwu1', 'gu1', 'g', 'kw', '後面係 u，唔使加 w。'],
    ['繪', 'kwui2', 'kui2', 'k', 'kw', '後面係 u，唔使加 w。'],
  ]);

  itShouldExplain('misread', [
    ['張', 'joeng1', 'zoeng1', 'z', 'j', '英文 j 嗰個音，粵拼寫 z。'],
    ['見', 'jin3', 'gin3', 'g', 'j', '普通話讀 j 嘅字，廣東話好多讀 g。'],
  ]);

  itShouldExplain('hearing', [
    ['爸', 'paa1', 'baa1', 'b', 'p', 'b 唔噴氣，p 噴氣。'],
    ['怕', 'baa3', 'paa3', 'p', 'b', 'b 唔噴氣，p 噴氣。'],
    ['打', 'taa2', 'daa2', 'd', 't', 'd 唔噴氣，t 噴氣。'],
    ['他', 'daa1', 'taa1', 't', 'd', 'd 唔噴氣，t 噴氣。'],
    ['雞', 'kai1', 'gai1', 'g', 'k', 'g 唔噴氣，k 噴氣。'],
    ['期', 'gei4', 'kei4', 'k', 'g', 'g 唔噴氣，k 噴氣。'],
    ['瓜', 'kwaa1', 'gwaa1', 'gw', 'kw', 'gw 唔噴氣，kw 噴氣。'],
    ['誇', 'gwaa1', 'kwaa1', 'kw', 'gw', 'gw 唔噴氣，kw 噴氣。'],
    ['早', 'cou2', 'zou2', 'z', 'c', 'z 唔噴氣，c 噴氣。'],
    ['草', 'zou2', 'cou2', 'c', 'z', 'z 唔噴氣，c 噴氣。'],
  ]);
});

describe('a final spelt another way', () => {
  itShouldExplain('nonJyutping', [
    ['花', 'fa1', 'faa1', 'aa', 'a', '後面冇韻尾，一定寫 aa。'],
    ['花', 'fah1', 'faa1', 'aa', 'ah', '後面冇韻尾，一定寫 aa。'],
    ['花', 'far1', 'faa1', 'aa', 'ar', '後面冇韻尾，一定寫 aa。'],
    ['水', 'soei2', 'seoi2', 'eo', 'oe', 'i、n、t 前面寫 eo，唔寫 oe。'],
    ['春', 'ceun1', 'ceon1', 'eo', 'eu', 'i、n、t 前面寫 eo，唔寫 eu。'],
    ['水', 'seoy2', 'seoi2', 'eoi', 'eoy', '粵拼冇 eoy，寫 eoi。'],
    ['春', 'cuen1', 'ceon1', 'eon', 'uen', '粵拼冇 uen，寫 eon。'],
    ['香', 'heong1', 'hoeng1', 'oe', 'eo', 'ng、k 前面寫 oe。'],
    ['腳', 'geuk3', 'goek3', 'oe', 'eu', 'ng、k 前面寫 oe。'],
    ['靴', 'heo1', 'hoe1', 'oe', 'eo', '後面冇韻尾，寫 oe。'],
    ['書', 'sue1', 'syu1', 'yu', 'ue', 'yu 係一個音，兩個字母都要寫。'],
    ['算', 'syn3', 'syun3', 'yu', 'y', 'yu 係一個音，兩個字母都要寫。'],
    ['算', 'syuen3', 'syun3', 'yu', 'yue', 'yu 係一個音，兩個字母都要寫。'],
    ['魚', 'yu4', 'jyu4', 'jyu', 'yu', 'j 同 yu 都要寫：jyu。'],
    ['月', 'jyt6', 'jyut6', 'jyu', 'jy', 'j 同 yu 都要寫：jyu。'],
    ['月', 'yt6', 'jyut6', 'jyu', 'y', 'j 同 yu 都要寫：jyu。'],
    ['月', 'yuet6', 'jyut6', 'jyu', 'yue', 'j 同 yu 都要寫：jyu。'],
    ['李', 'lie5', 'lei5', 'ei', 'ie', '「飛」嗰個音，寫 ei。'],
    ['詩', 'sie1', 'si1', 'i', 'ie', '「詩」嗰個音，寫 i。'],
    ['詩', 'sze1', 'si1', 'i', 'ze', '「詩」嗰個音，寫 i。'],
    ['詩', 'sz1', 'si1', 'i', 'z', '「詩」嗰個音，寫 i。'],
    ['好', 'how2', 'hou2', 'ou', 'ow', '粵拼冇 ow，寫 ou。'],
    ['好', 'hoh2', 'hou2', 'ou', 'oh', '粵拼冇 oh，寫 ou。'],
    ['初', 'caw1', 'co1', 'o', 'aw', '粵拼冇 aw，寫 o。'],
    ['初', 'cor1', 'co1', 'o', 'or', '粵拼冇 or，寫 o。'],
    ['初', 'coh1', 'co1', 'o', 'oh', '粵拼冇 oh，寫 o。'],
    ['李', 'lee5', 'lei5', 'ei', 'ee', '粵拼冇 ee，寫 ei。'],
    ['李', 'lay5', 'lei5', 'ei', 'ay', '粵拼冇 ay，寫 ei。'],
    ['詩', 'see1', 'si1', 'i', 'ee', '粵拼冇 ee，寫 i。'],
    ['夫', 'foo1', 'fu1', 'u', 'oo', '粵拼冇 oo，寫 u。'],
    ['本', 'boon2', 'bun2', 'u', 'oo', '粵拼冇 oo，寫 u。'],
    ['福', 'fook1', 'fuk1', 'u', 'oo', '粵拼冇 oo，寫 u。'],
    ['東', 'doong1', 'dung1', 'u', 'oo', '粵拼冇 oo，寫 u。'],
    ['周', 'zow1', 'zau1', 'au', 'ow', '粵拼冇 ow，寫 au。'],
    ['笑', 'siew3', 'siu3', 'iu', 'iew', '粵拼冇 iew，寫 iu。'],
    ['笑', 'sew3', 'siu3', 'iu', 'ew', '粵拼冇 ew，寫 iu。'],
    ['雞', 'gay1', 'gai1', 'ai', 'ay', '粵拼冇 ay，寫 ai。'],
    ['街', 'gay1', 'gaai1', 'aai', 'ay', '粵拼冇 ay，寫 aai。'],
    ['米', 'my5', 'mai5', 'ai', 'y', '「米」嗰個音，寫 ai。'],
    ['四', 'sey3', 'sei3', 'ei', 'ey', '粵拼冇 ey，寫 ei。'],
    ['海', 'hoy2', 'hoi2', 'oi', 'oy', '粵拼冇 oy，寫 oi。'],
    ['寫', 'seh2', 'se2', 'e', 'eh', '粵拼冇 eh，寫 e。'],
    ['唔', 'mm4', 'm4', 'm', 'mm', '粵拼冇 mm，寫 m。'],
    ['唔', 'hm4', 'm4', 'm', 'hm', '粵拼冇 hm，寫 m。'],
    // As in pinyin
    ['爆', 'bao3', 'baau3', 'aau', 'ao', '粵拼冇 ao，寫 aau。'],
    ['口', 'hao2', 'hau2', 'au', 'ao', '粵拼冇 ao，寫 au。'],
    ['好', 'hao2', 'hou2', 'ou', 'ao', '粵拼冇 ao，寫 ou。'],
    ['小', 'siao2', 'siu2', 'iu', 'iao', '粵拼冇 iao，寫 iu。'],
    ['天', 'tian1', 'tin1', 'in', 'ian', '粵拼冇 ian，寫 in。'],
    ['多', 'duo1', 'do1', 'o', 'uo', '粵拼冇 uo，寫 o。'],
  ]);

  itShouldExplain('misread', [
    ['三', 'sam1', 'saam1', 'aa', 'a', 'aa 長（三），a 短（心）。'],
    ['心', 'saam1', 'sam1', 'a', 'aa', 'aa 長（三），a 短（心）。'],
  ]);

  itShouldExplain('hearing', [
    ['心', 'sum1', 'sam1', 'a', 'u', '英文 sum 嗰個 u，粵拼寫 a。'],
    ['七', 'cut1', 'cat1', 'a', 'u', '英文 sum 嗰個 u，粵拼寫 a。'],
    ['書', 'su1', 'syu1', 'yu', 'u', 'yu 係一個音，兩個字母都要寫。'],
    ['魚', 'ju4', 'jyu4', 'jyu', 'ju', 'j 同 yu 都要寫：jyu。'],
    ['高', 'go1', 'gou1', 'ou', 'o', '「高」嗰個音，寫 ou。'],
    ['我', 'ngou5', 'ngo5', 'o', 'ou', '「波」嗰個音，寫 o。'],
    ['飛', 'fi1', 'fei1', 'ei', 'i', '「飛」嗰個音，寫 ei。'],
    ['李', 'lai5', 'lei5', 'ei', 'ai', '「飛」嗰個音，寫 ei。'],
    ['詩', 'sei1', 'si1', 'i', 'ei', '「詩」嗰個音，寫 i。'],
  ]);

  it.each([
    ['飛', 'hei1', 'fei1'],
    ['國', 'gwoek3', 'gwok3'],
    ['靴', 'ho1', 'hoe1'],
    ['噷', 'hhm1', 'hm1'],
    ['噷', 'hmm1', 'hm1'],
  ])('should not explain %s %s, which is %s', (_, typed, right) => {
    expect(findMistakes(typed, right)).toEqual([]);
  });

  itShouldExplain('nonJyutping', [
    ['元', 'yuan4', 'jyun4', 'jyu', 'yua', 'j 同 yu 都要寫：jyu。'],
  ]);

  it('should not produce yua or yuat from jyu or jyut', () => {
    expect(findMistakes('yua4', 'jyu4')).toEqual([]);
    expect(findMistakes('yuat6', 'jyut6')).toEqual([]);
  });
});

describe('a final written as another', () => {
  const eoi = '「水」嗰個音寫 eoi，「杯」寫 ui。';
  const eon = '「春」嗰個音寫 eon，「門」寫 un。';
  const eot = '「出」嗰個音寫 eot，「活」寫 ut。';
  const ung = '「風」嗰個音寫 ung，「方」寫 ong。';
  const ong = '「方」嗰個音寫 ong，「風」寫 ung。';
  const ing = '「英」嗰個音寫 ing，「鏡」寫 eng。';
  const eng = '「鏡」嗰個音寫 eng，「英」寫 ing。';
  const ik = '「色」嗰個音寫 ik，「石」寫 ek。';
  const ek = '「石」嗰個音寫 ek，「色」寫 ik。';
  const m = '「唔」嗰個音寫 m，「五」寫 ng。';
  const au = '「口」嗰個音寫 au，「好」寫 ou。';

  itShouldExplain('misread', [
    ['水', 'sui2', 'seoi2', 'eoi', 'ui', eoi],
    ['信', 'sun3', 'seon3', 'eon', 'un', eon],
    ['律', 'lut6', 'leot6', 'eot', 'ut', eot],
    ['風', 'fong1', 'fung1', 'ung', 'ong', ung],
    ['江', 'gung1', 'gong1', 'ong', 'ung', ong],
    ['英', 'jeng1', 'jing1', 'ing', 'eng', ing],
    ['病', 'bing6', 'beng6', 'eng', 'ing', eng],
    ['食', 'sek6', 'sik6', 'ik', 'ek', ik],
    ['石', 'sik6', 'sek6', 'ek', 'ik', ek],
    ['手', 'sou2', 'sau2', 'au', 'ou', au], // As in pinyin shou
  ]);

  itShouldExplain('hearing', [['唔', 'ng4', 'm4', 'm', 'ng', m]]);
});

describe('an ending spelt another way, or left out', () => {
  const m = '收 m 要合埋嘴（三），收 n 唔使（山）。';
  const stop = '粵拼收 p、t、k，唔寫 b、d、g。';

  itShouldExplain('nonJyutping', [
    ['十', 'sab6', 'sap6', '-p', '-b', stop],
    ['一', 'jad1', 'jat1', '-t', '-d', stop],
    ['色', 'sig1', 'sik1', '-k', '-g', stop],
  ]);

  itShouldExplain('hearing', [
    ['三', 'saan1', 'saam1', '-m', '-n', m],
    ['鴨', 'aa3', 'aap3', '-p', '', '收尾有個短促嘅 p，要寫埋。'],
    ['紮', 'zaa3', 'zaat3', '-t', '', '收尾有個短促嘅 t，要寫埋。'],
    ['一', 'ja1', 'jat1', '-t', '', '收尾有個短促嘅 t，要寫埋。'],
    ['一', 'jaa1', 'jat1', '-t', '', '收尾有個短促嘅 t，要寫埋。'],
    ['福', 'fu1', 'fuk1', '-k', '', '收尾有個短促嘅 k，要寫埋。'],
  ]);
});

describe('懶音', () => {
  itShouldExplain('lazySound', [
    ['你', 'lei5', 'nei5', 'n', 'l', '好多人將 n 讀成 l。'],
    ['李', 'nei5', 'lei5', 'l', 'n', '好多人將 l 讀成 n。'],
    ['我', 'o5', 'ngo5', 'ng', '', '好多人漏咗 ng。'],
    ['愛', 'ngoi3', 'oi3', '', 'ng', '好多人喺前面加咗 ng。'],
    ['國', 'gok3', 'gwok3', 'gw', 'g', '好多人將 gw 讀成 g。'],
    ['狂', 'kong4', 'kwong4', 'kw', 'k', '好多人將 kw 讀成 k。'],
    ['五', 'm5', 'ng5', 'ng', 'm', '好多人將 ng 讀成 m。'],
    ['生', 'saan1', 'saang1', '-ng', '-n', '好多人將 -ng 讀成 -n。'],
    ['山', 'saang1', 'saan1', '-n', '-ng', '好多人將 -n 讀成 -ng。'],
    ['北', 'bat1', 'bak1', '-k', '-t', '好多人將 -k 讀成 -t。'],
    ['八', 'baak3', 'baat3', '-t', '-k', '好多人將 -t 讀成 -k。'],
  ]);

  it.each([
    ['瓜', 'gaa1', 'gwaa1'], // Only before o
    ['唔', 'ngm4', 'm4'], // A syllabic m takes no initial
    ['五', 'n5', 'ng5'], // And a syllabic ng has no ending
  ])('should not explain %s %s, which is %s', (_, typed, right) => {
    expect(findMistakes(typed, right)).toEqual([]);
  });
});

describe('a wrong tone', () => {
  itShouldExplain('closeTone', [
    ['史', 'si5', 'si2', '2', '5', '2 升到高（史），5 升到中（市）。'],
    ['市', 'si2', 'si5', '5', '2', '2 升到高（史），5 升到中（市）。'],
    ['試', 'si6', 'si3', '3', '6', '3 係中（試），6 係低（事）。'],
    ['事', 'si3', 'si6', '6', '3', '3 係中（試），6 係低（事）。'],
    ['時', 'si6', 'si4', '4', '6', '4 最低（時），6 高少少（事）。'],
    ['事', 'si4', 'si6', '6', '4', '4 最低（時），6 高少少（事）。'],
    ['八', 'baat6', 'baat3', '3', '6', '3 係中（試），6 係低（事）。'],
  ]);

  itShouldExplain('nonJyutping', [
    ['一', 'jat5', 'jat1', '1', '5', '收 p、t、k，通常係 1、3、6 聲。'],
    ['日', 'jat4', 'jat6', '6', '4', '收 p、t、k，通常係 1、3、6 聲。'],
  ]);

  itShouldExplain('tone', [
    ['詩', 'si3', 'si1', '1', '3', '同「詩」一樣，係第 1 聲。'],
    ['史', 'si1', 'si2', '2', '1', '同「史」一樣，係第 2 聲。'],
    ['試', 'si1', 'si3', '3', '1', '同「試」一樣，係第 3 聲。'],
    ['時', 'si1', 'si4', '4', '1', '同「時」一樣，係第 4 聲。'],
    ['市', 'si4', 'si5', '5', '4', '同「市」一樣，係第 5 聲。'],
    ['事', 'si1', 'si6', '6', '1', '同「事」一樣，係第 6 聲。'],
    ['八', 'baat1', 'baat3', '3', '1', '同「試」一樣，係第 3 聲。'],
    // A changed tone, so it can't be told that its ending takes 1, 3 or 6
    ['六', 'luk5', 'luk2', '2', '5', '同「史」一樣，係第 2 聲。'],
  ]);
});

describe('findMistakes', () => {
  const explain = (typed: string, right: string) =>
    findMistakes(typed, right).map(({ explanation }) => explanation);

  it('should find none in the right syllable', () => {
    expect(findMistakes('jau5', 'jau5')).toEqual([]);
  });

  it('should explain the initial, the final and the tone, in that order', () => {
    // 張 as in the name Cheung
    expect(explain('cheung3', 'zoeng1')).toEqual([
      '粵拼冇 ch，寫 z。',
      'ng、k 前面寫 oe。',
      '同「詩」一樣，係第 1 聲。',
    ]);
  });

  it('should take one mistake over two', () => {
    // Not l for n, then ee for i
    expect(explain('lee5', 'lei5')).toEqual(['粵拼冇 ee，寫 ei。']);
  });

  it('should explain the tone alone where it can’t explain all the letters', () => {
    // y for j is a common mistake, but the rest is none
    expect(explain('yong4', 'jan4')).toEqual([]);
    expect(explain('yong6', 'jan4')).toEqual([
      '4 最低（時），6 高少少（事）。',
    ]);
  });

  it('should explain the letters of a syllable without a tone', () => {
    expect(explain('yau', 'jau5')).toEqual(['英文 y 嗰個音，粵拼寫 j。']);
    expect(explain('jau', 'jau5')).toEqual([]);
  });

  it.each(['', '5', 'y', '有', 'ＪＡＵ５', 'jau55', 'jau 5', 'jau0', 'jau9'])(
    'should find nothing to explain in %o',
    (typed) => {
      expect(findMistakes(typed, 'jau5')).toEqual([]);
    },
  );
});

describe('explainCloseSyllable', () => {
  const explain = (typed: string, right: string) =>
    explainCloseSyllable(typed, right).map(({ explanation }) => explanation);

  it('should explain a syllable whose letters match or differ by common mistakes, and drop tone-only matches when letters are unrelated', () => {
    expect(explain('lei5', 'nei5')).toEqual(['好多人將 n 讀成 l。']);
    expect(explain('nei2', 'nei5')).toEqual([
      '2 升到高（史），5 升到中（市）。',
    ]);
    expect(explain('lei2', 'nei5')).toEqual([
      '好多人將 n 讀成 l。',
      '2 升到高（史），5 升到中（市）。',
    ]);
    expect(explain('hou2', 'nei5')).toEqual([]);
    expect(explain('hou5', 'jat1')).toEqual([]);
    expect(explain('nei5', 'nei5')).toEqual([]);
  });
});

describe('findMistakenForms', () => {
  const formsOf = (right: string, kinds: MistakeKind[]) =>
    findMistakenForms(right, kinds).map(({ form }) => form);

  it('should give only the kinds asked for', () => {
    expect(formsOf('gwok3', ['lazySound'])).toEqual(['gok3', 'gwot3']);
    expect(formsOf('gwok3', ['closeTone'])).toEqual(['gwok6']);
    expect(formsOf('gwok3', ['lazySound', 'closeTone'])).toEqual([
      'gok3',
      'gwot3',
      'gwok6',
    ]);
    expect(formsOf('zung1', ['misread'])).toEqual(['jung1', 'zong1']);
    expect(formsOf('saam1', ['misread'])).toEqual(['sam1']);
    expect(formsOf('baa3', ['misread'])).toEqual([]);
    expect(formsOf('gwok3', [])).toEqual([]);
  });
});

// Whatever rule is added, it must hold for any syllable. So these try each that
// the scheme can spell, whether or not a character reads it.
describe('every syllable', () => {
  const initials = [
    ...['', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'ng', 'h'],
    ...['gw', 'kw', 'w', 'z', 'c', 's', 'j'],
  ];
  const vowels = ['aa', 'a', 'e', 'i', 'o', 'u', 'oe', 'eo', 'yu'];
  const endings = ['', 'i', 'u', 'm', 'n', 'ng', 'p', 't', 'k'];
  const tones = ['1', '2', '3', '4', '5', '6'];
  const finals = vowels.flatMap((vowel) => endings.map((end) => vowel + end));
  const letters = [
    ...initials.flatMap((initial) => finals.map((final) => initial + final)),
    ...['m', 'ng'],
  ];
  const syllables = letters.flatMap((each) => tones.map((tone) => each + tone));

  const forms = syllables.flatMap((right) =>
    findMistakenForms(right, KINDS).map((made) => ({ right, ...made })),
  );

  it('should have no mistake that changes nothing', () => {
    expect(forms.filter(({ form, right }) => form === right)).toEqual([]);
  });

  const chartInitials = new Set(INITIALS.map(({ initial }) => initial));
  const chartFinals = new Set(
    FINAL_ROWS.flatMap(({ finals: row }) => row.map(({ final }) => final)),
  );
  const isLegalJyutping = (syllable: string) => {
    const letters = syllable.slice(0, -1);
    if (letters === 'm' || letters === 'ng') {
      return true;
    }
    const { initial, final } = splitSyllable(syllable);
    if (!chartInitials.has(initial) || !chartFinals.has(final)) {
      return false;
    }
    if (final === 'm' || final === 'ng') {
      return false;
    }
    if ((initial === 'gw' || initial === 'kw') && final.startsWith('u')) {
      return false;
    }
    if (initial === '' && final.startsWith('yu')) {
      return false;
    }
    return true;
  };
  const legalSyllables = syllables.filter(isLegalJyutping);

  // The ladder compares them with 粵拼 part by part, so dz would be d there
  it('should produce only legal Jyutping parts for misread and lazySound', () => {
    const legalForms = syllables.flatMap((right) =>
      findMistakenForms(right, ['misread', 'lazySound']).map(({ form }) => ({
        right,
        form,
      })),
    );
    const unreal = legalForms.filter(({ right, form }) => {
      const change = findChange(right, form);
      return !change || ![...initials, ...finals].includes(change.to);
    });

    expect(legalForms).not.toEqual([]);
    expect(unreal).toEqual([]);
  });

  // Non-Jyutping letter rules must never produce a legal LSHK Jyutping syllable
  it('should never produce a legal Jyutping syllable from a nonJyutping letter rule', () => {
    const nonJyutpingLetters = legalSyllables.flatMap((right) =>
      findMistakenForms(right, ['nonJyutping'])
        .filter(({ form }) => form.slice(0, -1) !== right.slice(0, -1))
        .map(({ form }) => ({ right, form })),
    );
    const legal = nonJyutpingLetters.filter(({ form }) =>
      isLegalJyutping(form),
    );

    expect(nonJyutpingLetters).not.toEqual([]);
    expect(legal).toEqual([]);
  });

  it('should return undefined from diagnoseNonJyutping for every legal Jyutping syllable', () => {
    const legalBases = new Set(legalSyllables.map((s) => s.slice(0, -1)));
    const falsePositives = [...legalBases].filter(
      (letters) => diagnoseNonJyutping(letters) !== undefined,
    );

    expect(falsePositives).toEqual([]);
  });

  it('should agree between nonJyutping letter rules and diagnoseNonJyutping on every legal syllable', () => {
    const agreesWithForward = (
      diagnosed: string | undefined,
      from: string,
      to: string,
      forward: string,
    ): boolean => {
      if (!diagnosed) {
        return false;
      }
      if (diagnosed === forward) {
        return true;
      }
      // Wider `粵拼冇 <to>，寫 <a 或者 b>。` naming `from` among several options
      // (covers shared non-Jyutping initials/finals and the explicit `ie` check).
      const widerNotIn = /^粵拼冇 ([^，]+)，寫 (.+)。$/.exec(diagnosed);
      if (widerNotIn?.[1] === to) {
        const options = widerNotIn[2]!.split(' 或者 ');
        return options.length > 1 && options.includes(from);
      }
      // Wider template with `from` expanded to `… 或者 <from> …` (e.g. `gw 或者 kw`).
      const widerTemplate = diagnosed.replace(
        /[a-z]+(?: 或者 [a-z]+)+/,
        (group) => (group.split(' 或者 ').includes(from) ? from : group),
      );
      return widerTemplate === forward;
    };

    const nonEmptyOrJInitials = initials.filter(
      (initial) => initial !== '' && initial !== 'j',
    );
    const nonBareYuInitials = nonEmptyOrJInitials.filter(
      (initial) => initial !== 'z' && initial !== 'c' && initial !== 's',
    );

    const knownDisagreements: ReadonlyArray<{
      cases: readonly string[];
      reason: string;
    }> = [
      {
        cases: nonEmptyOrJInitials.map((i) => `${i}uen <- ${i}eon`),
        reason:
          'ambiguous between -eon (uen -> eon) and -yun (ue -> yu); Jyutdle picks yu',
      },
      {
        cases: nonBareYuInitials.map((i) => `${i}y <- ${i}yu`),
        reason:
          'ambiguous between -yu (y -> yu) and -ai (y -> ai); Jyutdle picks ai outside z/c/s',
      },
      {
        cases: ['zy <- zai', 'cy <- cai', 'sy <- sai'],
        reason:
          'ambiguous between -ai (y -> ai) and -yu (y -> yu); Jyutdle picks yu after z/c/s',
      },
      {
        cases: ['y <- ai', 'jy <- jai'],
        reason: 'ambiguous between ai/jai (y -> ai) and jyu; Jyutdle picks jyu',
      },
      {
        cases: ['yu <- ju', 'yun <- jun', 'yut <- jut'],
        reason:
          'ambiguous between ju/jun/jut (y -> j) and jyu/jyun/jyut; Jyutdle picks jyu',
      },
      {
        cases: ['guo <- go', 'kuo <- ko'],
        reason:
          'ambiguous between go/ko (uo -> o) and gwo/kwo (gu/ku -> gw/kw); Jyutdle picks gw/kw',
      },
      {
        cases: ['gue <- gyu', 'kue <- kyu'],
        reason:
          'ambiguous between gyu/kyu (ue -> yu) and gwe/kwe (gu/ku -> gw/kw); Jyutdle picks gw/kw',
      },
      {
        cases: ['qui <- cui'],
        reason:
          'ambiguous between cui (q -> c) and gwi/kwi (qu -> gw/kw); Jyutdle picks gw/kw',
      },
      {
        cases: ['gw', 'kw'].flatMap((initial) =>
          ['yu', 'yun', 'yut'].flatMap((final) =>
            ['gu', 'ku', 'qu'].map(
              (wrong) => `${wrong}${final} <- ${initial}${final}`,
            ),
          ),
        ),
        reason:
          'gwyu/kwyu are valid-looking gaps like tyu; guyu/kuyu could be g/k + yu so Jyutdle names nothing (quyu falls through to q -> c)',
      },
    ];

    const disagreements = new Map<string, string>();
    for (const right of legalSyllables) {
      const rightBase = right.slice(0, -1);
      for (const { form, mistake } of findMistakenForms(right, [
        'nonJyutping',
      ])) {
        const formBase = form.slice(0, -1);
        if (formBase === rightBase) {
          continue;
        }
        const diagnosed = diagnoseNonJyutping(formBase);
        if (
          !agreesWithForward(
            diagnosed,
            mistake.from,
            mistake.to,
            mistake.explanation,
          )
        ) {
          const key = `${formBase} <- ${rightBase}`;
          disagreements.set(
            key,
            `${key} (forward: ${mistake.explanation} | direct: ${diagnosed ?? 'undefined'})`,
          );
        }
      }
    }

    const expected = new Set(knownDisagreements.flatMap(({ cases }) => cases));
    const unexpected = [...disagreements.entries()]
      .filter(([key]) => !expected.has(key))
      .map(([, detail]) => detail);
    const stale = [...expected].filter((key) => !disagreements.has(key));

    expect(unexpected).toEqual([]);
    expect(stale).toEqual([]);
  });

  it('should have no form that two mistakes would make', () => {
    const made = forms.map(({ form, right }) => `${form} for ${right}`);
    const seen = new Set<string>();
    const twice = made.filter((each) => seen.size === seen.add(each).size);

    expect(twice).toEqual([]);
  });

  it('should explain each form by the mistake that made it', () => {
    const wrong = forms.filter(({ form, right, mistake }) => {
      const [found, ...rest] = findMistakes(form, right);
      return (
        rest.length > 0 ||
        found?.kind !== mistake.kind ||
        found.explanation !== mistake.explanation
      );
    });

    expect(wrong).toEqual([]);
  });

  it('should explain every wrong tone', () => {
    const unexplained = syllables.flatMap((right) =>
      tones
        .map((tone) => right.slice(0, -1) + tone)
        .filter(
          (typed) => typed !== right && findMistakes(typed, right).length !== 1,
        ),
    );

    expect(unexplained).toEqual([]);
  });
});
