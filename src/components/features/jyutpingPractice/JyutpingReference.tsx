import { Link } from '@/components/ui/Link';
import { Section } from '@/components/Section';
import {
  TONES,
  TRICKY_SPELLINGS,
  type CharacterSyllable,
} from '@/lib/jyutpingReference';
import { cn } from '@/lib/utils';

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
