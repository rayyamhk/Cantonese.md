import { Typography } from '@/components/ui/Typography';
import type { TileStatus } from '@/features/jyutping/lib/jyutdle';
import { cn } from '@/lib/utils';
import { jyutdleStatusColours } from './jyutdleColours';

const TITLE_TILES: readonly { char: string; status: TileStatus }[] = [
  { char: '粵', status: 'correct' },
  { char: '拼', status: 'present' },
];

// Page title with 粵 and 拼 styled as green and yellow game tiles beside Jyutdle.
export const JyutdleHeading = () => (
  <Typography
    variant="h1"
    aria-label="粵拼Jyutdle"
    className="flex flex-wrap items-center justify-center gap-2 md:gap-2.5"
  >
    <span aria-hidden className="inline-flex items-center gap-1 md:gap-1.5">
      {TITLE_TILES.map(({ char, status }) => (
        <span
          key={char}
          className={cn(
            'inline-flex size-10 items-center justify-center rounded-xl border-2 text-2xl leading-none select-none md:size-12 md:text-3xl lg:size-14 lg:text-4xl',
            jyutdleStatusColours[status].tile,
          )}
        >
          {char}
        </span>
      ))}
    </span>
    <span aria-hidden>Jyutdle</span>
  </Typography>
);
