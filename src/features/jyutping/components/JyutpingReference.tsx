import { Section } from '@/components/Section';
import { Link } from '@/components/ui/Link';
import { cn } from '@/lib/utils';

// What 粵拼對照表 teaches: the three parts of a syllable, each with an
// everyday example. Every example is checked against to-jyutping, and against
// the part it shows, so a typo here fails the tests. The colloquial finals eu,
// em, ep and oet are left out: no everyday character reads them, and LSHK's
// full chart, linked below, has them.

// An example character, and the syllable it is written as
type CharacterSyllable = { character: string; syllable: string };

type ToneExample = CharacterSyllable & { tone: number };

// No initial is the empty string, as in 鴉 aa1
type InitialExample = { initial: string; example: CharacterSyllable };

type FinalExample = { final: string; example: CharacterSyllable };

// The finals that start with one vowel, by their ending: none, -i, -u, -m,
// -n, -ng, -p, -t, -k. The last row is the syllabic nasals.
type FinalRow = { vowel: string; finals: FinalExample[] };

const example = (character: string, syllable: string) => ({
  character,
  syllable,
});

// In LSHK's order, four to a row: the lips, the tongue tip, the back of the
// tongue, rounded, and the hissing sounds. No initial fills the gap.
export const INITIALS: InitialExample[] = [
  { initial: 'b', example: example('爸', 'baa1') },
  { initial: 'p', example: example('怕', 'paa3') },
  { initial: 'm', example: example('媽', 'maa1') },
  { initial: 'f', example: example('花', 'faa1') },
  { initial: 'd', example: example('打', 'daa2') },
  { initial: 't', example: example('他', 'taa1') },
  { initial: 'n', example: example('拿', 'naa4') },
  { initial: 'l', example: example('啦', 'laa1') },
  { initial: 'g', example: example('家', 'gaa1') },
  { initial: 'k', example: example('卡', 'kaa1') },
  { initial: 'ng', example: example('牙', 'ngaa4') },
  { initial: 'h', example: example('蝦', 'haa1') },
  { initial: 'gw', example: example('瓜', 'gwaa1') },
  { initial: 'kw', example: example('誇', 'kwaa1') },
  { initial: 'w', example: example('蛙', 'waa1') },
  { initial: '', example: example('鴉', 'aa1') },
  { initial: 'z', example: example('渣', 'zaa1') },
  { initial: 'c', example: example('茶', 'caa4') },
  { initial: 's', example: example('沙', 'saa1') },
  { initial: 'j', example: example('也', 'jaa5') },
];

const final = (
  name: string,
  character: string,
  syllable: string,
): FinalExample => ({ final: name, example: example(character, syllable) });

export const FINAL_ROWS: FinalRow[] = [
  {
    vowel: 'aa',
    finals: [
      final('aa', '家', 'gaa1'),
      final('aai', '街', 'gaai1'),
      final('aau', '交', 'gaau1'),
      final('aam', '三', 'saam1'),
      final('aan', '山', 'saan1'),
      final('aang', '生', 'saang1'),
      final('aap', '鴨', 'aap3'),
      final('aat', '八', 'baat3'),
      final('aak', '白', 'baak6'),
    ],
  },
  {
    vowel: 'a',
    finals: [
      final('ai', '雞', 'gai1'),
      final('au', '狗', 'gau2'),
      final('am', '心', 'sam1'),
      final('an', '新', 'san1'),
      final('ang', '燈', 'dang1'),
      final('ap', '濕', 'sap1'),
      final('at', '七', 'cat1'),
      final('ak', '北', 'bak1'),
    ],
  },
  {
    vowel: 'e',
    finals: [
      final('e', '車', 'ce1'),
      final('ei', '四', 'sei3'),
      final('eng', '鏡', 'geng3'),
      final('ek', '石', 'sek6'),
    ],
  },
  {
    vowel: 'i',
    finals: [
      final('i', '詩', 'si1'),
      final('iu', '笑', 'siu3'),
      final('im', '甜', 'tim4'),
      final('in', '天', 'tin1'),
      final('ing', '星', 'sing1'),
      final('ip', '接', 'zip3'),
      final('it', '熱', 'jit6'),
      final('ik', '色', 'sik1'),
    ],
  },
  {
    vowel: 'o',
    finals: [
      final('o', '歌', 'go1'),
      final('oi', '愛', 'oi3'),
      final('ou', '好', 'hou2'),
      final('on', '安', 'on1'),
      final('ong', '江', 'gong1'),
      final('ot', '渴', 'hot3'),
      final('ok', '學', 'hok6'),
    ],
  },
  {
    vowel: 'u',
    finals: [
      final('u', '夫', 'fu1'),
      final('ui', '杯', 'bui1'),
      final('un', '碗', 'wun2'),
      final('ung', '東', 'dung1'),
      final('ut', '活', 'wut6'),
      final('uk', '屋', 'uk1'),
    ],
  },
  {
    vowel: 'oe',
    finals: [
      final('oe', '靴', 'hoe1'),
      final('oeng', '香', 'hoeng1'),
      final('oek', '腳', 'goek3'),
    ],
  },
  {
    vowel: 'eo',
    finals: [
      final('eoi', '水', 'seoi2'),
      final('eon', '春', 'ceon1'),
      final('eot', '出', 'ceot1'),
    ],
  },
  {
    vowel: 'yu',
    finals: [
      final('yu', '書', 'syu1'),
      final('yun', '船', 'syun4'),
      final('yut', '月', 'jyut6'),
    ],
  },
  {
    vowel: '鼻音',
    finals: [final('m', '唔', 'm4'), final('ng', '五', 'ng5')],
  },
];

export const TONES: ToneExample[] = [
  { tone: 1, character: '詩', syllable: 'si1' },
  { tone: 2, character: '史', syllable: 'si2' },
  { tone: 3, character: '試', syllable: 'si3' },
  { tone: 4, character: '時', syllable: 'si4' },
  { tone: 5, character: '市', syllable: 'si5' },
  { tone: 6, character: '事', syllable: 'si6' },
];

const LSHK_CHART_URL = 'https://lshk.org/jyutping-scheme/';

// What names each box: the caption of its table, or the label of its list
const titleClassName = 'text-muted-foreground mb-3 text-left text-sm';

// 粵拼對照表, always open under the board of 粵拼練習, 粵拼Ladder and 粵拼Wordle,
// so a reader can look a part up mid-question. It shares nothing with the game.
// Boxes: the tones across the top, and below them the initials beside the
// finals, in two columns as the finals have ten rows. Too narrow for both,
// the three stack.
export const JyutpingReference = () => (
  <Section title="粵拼對照表" className="space-y-6">
    <div className="grid gap-4 lg:grid-cols-[15rem_minmax(0,1fr)]">
      <Box className="lg:col-span-2">
        <table className="w-full table-fixed border-collapse text-center">
          <caption className={titleClassName}>六個聲調</caption>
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
      </Box>
      <Box>
        <p id="jyutping-initials" className={titleClassName}>
          聲母
        </p>
        <ul
          aria-labelledby="jyutping-initials"
          className="grid grid-cols-4 gap-2 lg:grid-cols-2"
        >
          {INITIALS.map(({ initial, example }) => (
            <li key={initial || 'none'}>
              <Part name={initial || '冇'} example={example} />
            </li>
          ))}
        </ul>
      </Box>
      <Box>
        <table className="w-full border-collapse text-left">
          <caption className={titleClassName}>韻母</caption>
          <tbody>
            {FINAL_ROWS.map(({ vowel, finals }) => (
              <tr
                key={vowel}
                className="border-border border-t first:border-t-0"
              >
                <th
                  scope="row"
                  className="text-muted-foreground w-10 py-3 pe-2 align-top text-sm font-normal"
                >
                  {vowel}
                </th>
                <td className="py-1">
                  <ul className="flex flex-wrap gap-1">
                    {finals.map(({ final, example }) => (
                      <li key={final} className="w-16">
                        <Part name={final} example={example} />
                      </li>
                    ))}
                  </ul>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Box>
    </div>
    <Link href={LSHK_CHART_URL} className="mx-auto flex w-fit text-sm">
      完整粵拼表（香港語言學學會）
    </Link>
  </Section>
);

const rowHeaderClassName = 'text-muted-foreground w-16 text-sm font-normal';

type BoxProps = { children: React.ReactNode; className?: string };

// One box of the bento, which looks like a card but is not one, as the page
// has one card: the board
const Box = ({ children, className }: BoxProps) => (
  <div
    className={cn(
      'bg-card ring-foreground/5 dark:ring-foreground/10 rounded-3xl p-4 shadow-sm ring-1 sm:p-6',
      className,
    )}
  >
    {children}
  </div>
);

type PartProps = { name: string; example: CharacterSyllable };

// An initial or a final, with an example character and its syllable under it
const Part = ({ name, example: { character, syllable } }: PartProps) => (
  <span className="flex flex-col items-center rounded-lg px-1 py-1.5">
    <span className="font-semibold">{name}</span>
    <span className="text-muted-foreground text-xs whitespace-nowrap">
      {`${character} ${syllable}`}
    </span>
  </span>
);
