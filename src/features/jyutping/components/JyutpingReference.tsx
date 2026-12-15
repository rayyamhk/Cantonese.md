import { Section } from '@/components/Section';
import { Link } from '@/components/ui/Link';
import {
  type CharacterSyllable,
  FINAL_ROWS,
  INITIALS,
  TONES,
} from '@/features/jyutping/lib/jyutpingChart';
import { cn } from '@/lib/utils';

const LSHK_CHART_URL = 'https://lshk.org/jyutping-scheme/';

// What names each box: the caption of its table, or the label of its list
const titleClassName = 'text-muted-foreground mb-3 text-left text-sm';

// 粵拼對照表, always open under the board of 粵拼練習, 粵拼Ladder and Jyutdle,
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
