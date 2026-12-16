import { IconVolume } from '@tabler/icons-react';
import { Section } from '@/components/Section';
import { Button } from '@/components/ui/Button';
import { Link } from '@/components/ui/Link';
import {
  type CharacterSyllable,
  FINAL_ROWS,
  INITIALS,
  TONES,
} from '@/features/jyutping/lib/jyutpingChart';
import { useSyllableAudio } from '@/lib/syllableAudio';
import { cn } from '@/lib/utils';

const LSHK_CHART_URL = 'https://lshk.org/jyutping-scheme/';
const ALL_TONES_KEY = 'all-tones';
const TONE_SYLLABLES = TONES.map(({ syllable }) => syllable);

// What names each box: the caption of its table, or the label of its list
const titleClassName = 'text-muted-foreground mb-3 text-left text-sm';

const tileClassName =
  'flex w-full cursor-pointer flex-col items-center rounded-lg px-1 py-1.5 transition-colors hover:bg-muted active:bg-muted/80 focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none';

const playingTileClassName =
  'bg-primary/10 text-primary ring-1 ring-primary/30 hover:bg-primary/15';

// 粵拼對照表, always open under the board of 粵拼練習, 粵拼Ladder and Jyutdle,
// so a reader can look a part up mid-question or tap any example to hear it.
// It shares no game state with the board, though audio stops whatever else is
// playing on the page.
// Boxes: the tones across the top, and below them the initials beside the
// finals, in two columns as the finals have ten rows. Too narrow for both,
// the three stack.
export const JyutpingReference = () => {
  const { play, playing } = useSyllableAudio();

  return (
    <Section
      title="粵拼對照表"
      subtitle={
        <span className="inline-flex items-center gap-1.5">
          <IconVolume aria-hidden className="size-4" />
          撳任何一個字聽讀音
        </span>
      }
      className="space-y-6"
    >
      <div className="grid gap-4 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <Box className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p
              id="jyutping-tones"
              className="text-muted-foreground text-left text-sm"
            >
              六個聲調
            </p>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-foreground -my-1.5"
              onClick={() => play(TONE_SYLLABLES, ALL_TONES_KEY)}
            >
              <IconVolume />
              依次聽
            </Button>
          </div>
          <ul
            aria-labelledby="jyutping-tones"
            className="grid grid-cols-6 gap-1 sm:gap-2"
          >
            {TONES.map(({ tone, character, syllable }, index) => {
              const tileKey = `tone-${tone}`;
              const isPlaying =
                playing?.key === tileKey ||
                (playing?.key === ALL_TONES_KEY && playing.index === index);
              return (
                <li key={tone}>
                  <button
                    type="button"
                    aria-label={`聽「${character}」第 ${tone} 聲 ${syllable} 讀音`}
                    data-playing={isPlaying ? '' : undefined}
                    onClick={() => play([syllable], tileKey)}
                    className={cn(
                      tileClassName,
                      'gap-0.5 py-2',
                      isPlaying && playingTileClassName,
                    )}
                  >
                    <span
                      className={cn(
                        'text-muted-foreground text-xs font-medium',
                        isPlaying && 'text-primary/80',
                      )}
                    >
                      {tone}
                    </span>
                    <span className="text-xl font-bold">{character}</span>
                    <span
                      className={cn(
                        'text-muted-foreground text-xs whitespace-nowrap',
                        isPlaying && 'text-primary/80',
                      )}
                    >
                      {syllable}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Box>
        <Box>
          <p id="jyutping-initials" className={titleClassName}>
            聲母
          </p>
          <ul
            aria-labelledby="jyutping-initials"
            className="grid grid-cols-4 gap-2 lg:grid-cols-2"
          >
            {INITIALS.map(({ initial, example }) => {
              const tileKey = `initial-${initial || 'none'}`;
              return (
                <li key={initial || 'none'}>
                  <Part
                    name={initial || '冇'}
                    example={example}
                    isPlaying={playing?.key === tileKey}
                    onPlay={() => play([example.syllable], tileKey)}
                  />
                </li>
              );
            })}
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
                      {finals.map(({ final, example }) => {
                        const tileKey = `final-${final}`;
                        return (
                          <li key={final} className="w-16">
                            <Part
                              name={final}
                              example={example}
                              isPlaying={playing?.key === tileKey}
                              onPlay={() => play([example.syllable], tileKey)}
                            />
                          </li>
                        );
                      })}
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
};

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

type PartProps = {
  name: string;
  example: CharacterSyllable;
  isPlaying: boolean;
  onPlay: () => void;
};

// An initial or a final, with an example character and its syllable under it
const Part = ({
  name,
  example: { character, syllable },
  isPlaying,
  onPlay,
}: PartProps) => (
  <button
    type="button"
    aria-label={`聽「${character}」${syllable} 讀音`}
    data-playing={isPlaying ? '' : undefined}
    onClick={onPlay}
    className={cn(tileClassName, isPlaying && playingTileClassName)}
  >
    <span className="font-semibold">{name}</span>
    <span
      className={cn(
        'text-muted-foreground text-xs whitespace-nowrap',
        isPlaying && 'text-primary/80',
      )}
    >
      {`${character} ${syllable}`}
    </span>
  </button>
);
