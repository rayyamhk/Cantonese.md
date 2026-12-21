import { IconVolume } from '@tabler/icons-react';
import { Section } from '@/components/Section';
import { Button } from '@/components/ui/Button';
import { Link } from '@/components/ui/Link';
import { Typography } from '@/components/ui/Typography';
import type { CharacterSyllable } from '@/features/jyutping/lib/characterSyllable';
import { FINAL_ROWS, INITIALS } from '@/features/jyutping/lib/jyutpingChart';
import {
  ENTERING_TONES,
  type ToneExample,
  TONES,
} from '@/features/jyutping/lib/syllableParts';
import { useSyllableAudio } from '@/lib/syllableAudio';
import { cn } from '@/lib/utils';

const LSHK_CHART_URL = 'https://lshk.org/jyutping-scheme/';
// Each tone's tile and each 入聲's, so that 聽聲調 lights each in turn
const TONE_TILES = TONES.map(({ tone }) => `tone-${tone}`);
const ENTERING_TONE_TILES = ENTERING_TONES.map(
  ({ tone }) => `entering-${tone}`,
);
// 聽聲調 plays the six tones, then the three 入聲
const ALL_TONE_SYLLABLES = [...TONES, ...ENTERING_TONES].map(
  ({ syllable }) => syllable,
);
const ALL_TONE_TILES = [...TONE_TILES, ...ENTERING_TONE_TILES];

// Each 入聲 sits under the tone it shares its pitch with
const ENTERING_TONE_COLUMNS: Record<number, string> = {
  1: 'col-start-1',
  3: 'col-start-3',
  6: 'col-start-6',
};

// What names each box of the reference
const titleClassName = 'text-muted-foreground mb-3 text-left text-sm';

const tileClassName =
  'h-auto w-full flex-col gap-0 rounded-lg px-1 py-1.5 text-base font-normal';

const playingTileClassName =
  'bg-primary/10 text-primary ring-1 ring-primary/30 hover:bg-primary/15 hover:text-primary dark:bg-primary/15 dark:hover:bg-primary/20';

// 粵拼對照表, always open under the board of 粵拼練習, 粵拼Ladder and Jyutdle,
// so a reader can look a part up mid-question or tap any example to hear it.
// It shares no game state with the board, though audio stops whatever else is
// playing on the page.
// Boxes: the tones across the top, and below them the initials beside the
// finals, in two columns as the finals have ten rows. Too narrow for both,
// the three stack.
export const JyutpingReference = () => {
  const { play, isPlaying } = useSyllableAudio();

  return (
    <Section
      title="粵拼對照表"
      subtitle="撳任何一個字聽讀音"
      className="space-y-6"
    >
      <div className="grid gap-4 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <Box className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between gap-2">
            <Typography
              variant="muted"
              id="jyutping-tones"
              className="text-left text-sm"
            >
              六個聲調
            </Typography>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-foreground -my-1.5"
              onClick={() => play(ALL_TONE_SYLLABLES, { ids: ALL_TONE_TILES })}
            >
              <IconVolume />
              聽聲調
            </Button>
          </div>
          <ul
            aria-labelledby="jyutping-tones"
            className="grid grid-cols-6 gap-1 sm:gap-2"
          >
            {TONES.map((example, index) => {
              const tile = TONE_TILES[index]!;
              return (
                <li
                  key={example.tone}
                  className={cn(
                    // The divider between 陰調 1–3 and 陽調 4–6, in the gap
                    example.tone === 4 &&
                      'before:bg-border relative before:absolute before:inset-y-2 before:-left-0.5 before:w-px sm:before:-left-1',
                  )}
                >
                  <ToneTile
                    example={example}
                    isPlaying={isPlaying(tile)}
                    onPlay={() => play([example.syllable], { ids: [tile] })}
                  />
                </li>
              );
            })}
          </ul>
          <Typography
            variant="muted"
            className="mt-4 mb-2 text-left text-xs sm:mt-6"
          >
            <span id="jyutping-entering-tones">入聲</span>
            ：-p、-t、-k 收尾，音高同第 1、3、6 聲，只係短促啲
          </Typography>
          <ul
            aria-labelledby="jyutping-entering-tones"
            className="grid grid-cols-6 gap-1 sm:gap-2"
          >
            {ENTERING_TONES.map((example, index) => {
              const tile = ENTERING_TONE_TILES[index]!;
              return (
                <li
                  key={example.tone}
                  className={ENTERING_TONE_COLUMNS[example.tone]}
                >
                  <ToneTile
                    example={example}
                    isPlaying={isPlaying(tile)}
                    onPlay={() => play([example.syllable], { ids: [tile] })}
                  />
                </li>
              );
            })}
          </ul>
        </Box>
        <Box>
          <Typography
            variant="muted"
            id="jyutping-initials"
            className={titleClassName}
          >
            聲母
          </Typography>
          <ul
            aria-labelledby="jyutping-initials"
            className="grid grid-cols-4 gap-2 lg:grid-cols-2"
          >
            {INITIALS.map(({ initial, example }) => {
              const tile = `initial-${initial || 'none'}`;
              return (
                <li key={initial || 'none'}>
                  <Part
                    name={initial || '冇'}
                    example={example}
                    isPlaying={isPlaying(tile)}
                    onPlay={() => play([example.syllable], { ids: [tile] })}
                  />
                </li>
              );
            })}
          </ul>
        </Box>
        <Box>
          <Typography
            variant="muted"
            id="jyutping-finals"
            className={titleClassName}
          >
            韻母
          </Typography>
          <div
            role="group"
            aria-labelledby="jyutping-finals"
            className="divide-border divide-y"
          >
            {FINAL_ROWS.map(({ vowel, finals }) => {
              const labelId = `jyutping-finals-${vowel}`;
              return (
                <div key={vowel} className="flex py-1 first:pt-0 last:pb-0">
                  <Typography
                    as="span"
                    variant="muted"
                    id={labelId}
                    className="w-10 shrink-0 py-3 pe-2 text-left text-sm"
                  >
                    {vowel}
                  </Typography>
                  <ul
                    aria-labelledby={labelId}
                    className="flex flex-1 flex-wrap gap-1"
                  >
                    {finals.map(({ final, example }) => {
                      const tile = `final-${final}`;
                      return (
                        <li key={final} className="w-16">
                          <Part
                            name={final}
                            example={example}
                            isPlaying={isPlaying(tile)}
                            onPlay={() =>
                              play([example.syllable], { ids: [tile] })
                            }
                          />
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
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

type ToneTileProps = {
  example: ToneExample;
  isPlaying: boolean;
  onPlay: () => void;
};

// A tone, or a 入聲: its number, a line of its pitch, its character and
// syllable, and its name
const ToneTile = ({
  example: { tone, character, syllable, name, pitch },
  isPlaying,
  onPlay,
}: ToneTileProps) => {
  const subtextClassName = cn(
    'text-muted-foreground text-xs whitespace-nowrap',
    isPlaying && 'text-primary/80',
  );
  return (
    <Button
      type="button"
      variant="ghost"
      aria-label={`聽「${character}」第 ${tone} 聲，${name}，${pitch}，${syllable} 讀音`}
      data-playing={isPlaying ? '' : undefined}
      onClick={onPlay}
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
      <PitchLine pitch={pitch} isPlaying={isPlaying} />
      <span className="text-xl leading-snug font-bold">{character}</span>
      <span className={subtextClassName}>{syllable}</span>
      <span className={subtextClassName}>{name}</span>
    </Button>
  );
};

// How high each pitch from 1 (low) to 5 (high) sits in a pitch line
const PITCH_HEIGHTS: Record<string, number> = {
  '1': 18,
  '2': 14,
  '3': 10,
  '4': 6,
  '5': 2,
};

type PitchLineProps = { pitch: string; isPlaying: boolean };

// How a tone's pitch moves, as a line from where it starts to where it ends,
// or a short flat one for a 入聲.
// Every line shares one scale, so tone 1 sits above tone 3 and tone 3 above
// tone 6. A screen reader skips it: the label gives the pitch.
const PitchLine = ({ pitch, isPlaying }: PitchLineProps) => {
  const [start, end] = [...pitch].map((level) => PITCH_HEIGHTS[level]);
  const points =
    end === undefined ? `4,${start} 14,${start}` : `4,${start} 26,${end}`;
  return (
    <svg
      viewBox="0 0 30 20"
      aria-hidden="true"
      // size-auto keeps the button from shrinking it as it does an icon
      className={cn(
        'text-muted-foreground my-0.5 size-auto h-5 w-7.5',
        isPlaying && 'text-primary',
      )}
    >
      <polyline
        points={points}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
};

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
  <Button
    type="button"
    variant="ghost"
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
  </Button>
);
