import { Section } from '@/shared/layout/Section';
import { cn } from '@/shared/lib/utils';
import { Link } from '@/shared/ui/Link';

// What 粵拼對照表 teaches: the six tones, and the spellings that readers who
// speak Cantonese but have never written it usually get wrong. Every example
// is checked against to-jyutping, so a typo here fails the tests.

// An example character, and the syllable it is written as
type CharacterSyllable = { character: string; syllable: string };

type ToneExample = CharacterSyllable & { tone: number };

type TrickySpelling = {
  label: string;
  tip: string;
  examples: CharacterSyllable[];
};

export const TONES: ToneExample[] = [
  { tone: 1, character: '詩', syllable: 'si1' },
  { tone: 2, character: '史', syllable: 'si2' },
  { tone: 3, character: '試', syllable: 'si3' },
  { tone: 4, character: '時', syllable: 'si4' },
  { tone: 5, character: '市', syllable: 'si5' },
  { tone: 6, character: '事', syllable: 'si6' },
];

export const TRICKY_SPELLINGS: TrickySpelling[] = [
  {
    label: 'z、c、s 定 j',
    tip: 'j 讀英文 y 嘅音，唔係 z。',
    examples: [
      { character: '之', syllable: 'zi1' },
      { character: '衣', syllable: 'ji1' },
      { character: '字', syllable: 'zi6' },
      { character: '二', syllable: 'ji6' },
    ],
  },
  {
    label: 'oe 定 eo',
    tip: 'eo 後面一定跟 i、n 或者 t，其他寫 oe。',
    examples: [
      { character: '靴', syllable: 'hoe1' },
      { character: '香', syllable: 'hoeng1' },
      { character: '出', syllable: 'ceot1' },
      { character: '水', syllable: 'seoi2' },
    ],
  },
  {
    label: 'yu',
    tip: 'yu、yun、yut 前面冇聲母就加 j，唔會寫 y。',
    examples: [
      { character: '魚', syllable: 'jyu4' },
      { character: '書', syllable: 'syu1' },
      { character: '月', syllable: 'jyut6' },
    ],
  },
  {
    label: 'aa 定 a',
    tip: '拖長嘅 a 寫 aa，短嘅寫 a。',
    examples: [
      { character: '三', syllable: 'saam1' },
      { character: '心', syllable: 'sam1' },
      { character: '街', syllable: 'gaai1' },
      { character: '雞', syllable: 'gai1' },
    ],
  },
  {
    label: '-p、-t、-k 結尾',
    tip: 'p 結尾合埋嘴，t 用舌尖頂住，k 用舌根頂住。',
    examples: [
      { character: '濕', syllable: 'sap1' },
      { character: '失', syllable: 'sat1' },
      { character: '塞', syllable: 'sak1' },
    ],
  },
];

const LSHK_CHART_URL = 'https://lshk.org/jyutping-scheme/';

// 粵拼對照表, always open under the board of 粵拼練習, so a reader can look
// something up mid-question. It shares nothing with the round.
export const JyutpingReference = ({ className }: { className?: string }) => (
  <Section title="粵拼對照表" className={cn('space-y-6', className)}>
    <table className="w-full table-fixed border-collapse text-center">
      <caption className="text-muted-foreground mb-2 text-sm">六個聲調</caption>
      <thead>
        <tr>
          <th scope="row" className={rowHeaderClassName}>
            聲調
          </th>
          {TONES.map(({ tone }) => (
            <th key={tone} scope="col" className="font-medium">
              {tone}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row" className={rowHeaderClassName}>
            字
          </th>
          {TONES.map(({ character }) => (
            <td key={character} className="text-xl font-bold">
              {character}
            </td>
          ))}
        </tr>
        <tr>
          <th scope="row" className={rowHeaderClassName}>
            粵拼
          </th>
          {TONES.map(({ syllable }) => (
            <td key={syllable} className="text-muted-foreground">
              {syllable}
            </td>
          ))}
        </tr>
      </tbody>
    </table>
    <table className="w-full border-collapse text-left">
      <caption className="text-muted-foreground mb-2 text-sm">
        易錯嘅拼法
      </caption>
      <tbody>
        {TRICKY_SPELLINGS.map(({ label, tip, examples }) => (
          <tr key={label} className="border-border border-t">
            <th scope="row" className="w-2/5 py-3 pe-4 align-top font-normal">
              <span className="block font-semibold">{label}</span>
              <span className="text-muted-foreground block text-sm">{tip}</span>
            </th>
            <td className="py-3 align-top">
              <span className="flex flex-wrap gap-x-4 gap-y-2">
                {examples.map((example) => (
                  <CharacterWithSyllable key={example.character} {...example} />
                ))}
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
    <Link href={LSHK_CHART_URL} className="mx-auto flex w-fit text-sm">
      完整粵拼表（香港語言學學會）
    </Link>
  </Section>
);

const rowHeaderClassName = 'text-muted-foreground w-16 text-sm font-normal';

// An example character, with its syllable beside it
const CharacterWithSyllable = ({ character, syllable }: CharacterSyllable) => (
  <span className="inline-flex items-baseline gap-1">
    <span className="text-lg font-bold">{character}</span>
    <span className="text-muted-foreground">{syllable}</span>
  </span>
);
