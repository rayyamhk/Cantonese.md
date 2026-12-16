import { IconVolume } from '@tabler/icons-react';
import { Section } from '@/components/Section';
import { Button } from '@/components/ui/Button';
import { Link } from '@/components/ui/Link';
import { Typography } from '@/components/ui/Typography';
import {
  type CharacterSyllable,
  FINAL_ROWS,
  INITIALS,
} from '@/features/jyutping/lib/jyutpingChart';
import { TONES } from '@/features/jyutping/lib/syllableParts';
import { useSyllableAudio } from '@/lib/syllableAudio';
import { cn } from '@/lib/utils';

const LSHK_CHART_URL = 'https://lshk.org/jyutping-scheme/';
const TONE_SYLLABLES = TONES.map(({ syllable }) => syllable);
// Each tone's tile, so that 聽聲調 lights each in turn
const TONE_TILES = TONES.map(({ tone }) => `tone-${tone}`);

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
              onClick={() => play(TONE_SYLLABLES, { ids: TONE_TILES })}
            >
              <IconVolume />
              聽聲調
            </Button>
          </div>
          <ul
            aria-labelledby="jyutping-tones"
            className="grid grid-cols-6 gap-1 sm:gap-2"
          >
            {TONES.map(({ tone, character, syllable }, index) => {
              const tile = TONE_TILES[index]!;
              const isPlayingTile = isPlaying(tile);
              return (
                <li key={tone}>
                  <Button
                    type="button"
                    variant="ghost"
                    aria-label={`聽「${character}」第 ${tone} 聲 ${syllable} 讀音`}
                    data-playing={isPlayingTile ? '' : undefined}
                    onClick={() => play([syllable], { ids: [tile] })}
                    className={cn(
                      tileClassName,
                      'gap-0.5 py-2',
                      isPlayingTile && playingTileClassName,
                    )}
                  >
                    <span
                      className={cn(
                        'text-muted-foreground text-xs font-medium',
                        isPlayingTile && 'text-primary/80',
                      )}
                    >
                      {tone}
                    </span>
                    <span className="text-xl leading-snug font-bold">
                      {character}
                    </span>
                    <span
                      className={cn(
                        'text-muted-foreground text-xs whitespace-nowrap',
                        isPlayingTile && 'text-primary/80',
                      )}
                    >
                      {syllable}
                    </span>
                  </Button>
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
