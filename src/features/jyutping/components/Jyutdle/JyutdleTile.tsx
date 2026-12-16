import {
  type TileStatus,
  TONE_GROUP_LABELS,
} from '@/features/jyutping/lib/jyutdle';
import {
  describeTileAriaLabel,
  type DigraphPosition,
} from '@/features/jyutping/lib/jyutdleCues';
import type { ToneGroup } from '@/features/jyutping/lib/syllableParts';
import { cn } from '@/lib/utils';
import { jyutdleStatusColours } from './jyutdleColours';

export type JyutdleTileSize = 'sm' | 'md' | 'board-4' | 'board-5' | 'board-6';

const sizeClassNames: Record<JyutdleTileSize, string> = {
  sm: 'size-10 text-base',
  md: 'size-11 text-lg',
  'board-4': 'size-11 text-lg sm:size-12 sm:text-xl',
  'board-5': 'size-10 text-lg min-[375px]:size-11 sm:size-12 sm:text-xl',
  'board-6':
    'size-8 text-sm min-[375px]:size-9 min-[375px]:text-base min-[400px]:size-10 sm:size-12 sm:text-xl',
};

export const getBoardTileSize = (targetLength: number): JyutdleTileSize =>
  targetLength >= 6 ? 'board-6' : targetLength === 5 ? 'board-5' : 'board-4';

type JyutdleTileProps = {
  char: string;
  status?: TileStatus;
  isTone?: boolean;
  toneGroup?: ToneGroup;
  isActive?: boolean;
  animatePop?: boolean;
  digraph?: DigraphPosition;
  size?: JyutdleTileSize;
};

// One tile of Jyutdle — evaluated or draft — shared by the board and both
// steps of the 玩法 dialog, including digraph underlines and 陰／陽 marks.
export const JyutdleTile = ({
  char,
  status,
  isTone = false,
  toneGroup,
  isActive = false,
  animatePop = false,
  digraph,
  size = 'md',
}: JyutdleTileProps) => {
  const colours = status ? jyutdleStatusColours[status] : undefined;
  const toneLabel = toneGroup ? TONE_GROUP_LABELS[toneGroup] : '';
  const shownDigraph = status || char ? digraph : undefined;

  return (
    <div
      role={status ? 'img' : undefined}
      aria-label={
        status
          ? describeTileAriaLabel(char, status, isTone, toneGroup)
          : undefined
      }
      className={cn(
        'relative flex items-center justify-center rounded-xl border-2 font-mono font-bold transition-colors select-none',
        sizeClassNames[size],
        colours
          ? colours.tile
          : char
            ? cn(
                'border-foreground/50 bg-background text-foreground',
                animatePop && 'motion-safe:animate-pop',
              )
            : isTone
              ? 'border-border bg-muted/40 border-dashed'
              : 'border-border bg-muted/20',
        !status && isActive && 'ring-ring/60 ring-2',
      )}
    >
      {status ? (
        <span aria-hidden>{char}</span>
      ) : (
        char ||
        (isTone && (
          <span
            aria-hidden
            className="text-muted-foreground/50 font-sans text-[11px] font-normal"
          >
            調
          </span>
        ))
      )}
      {shownDigraph && (
        <DigraphBar
          position={shownDigraph}
          className={colours ? colours.digraph : 'bg-foreground/35'}
        />
      )}
      {status && isTone && toneLabel && (
        <span
          aria-hidden
          className={cn(
            'absolute right-0.5 bottom-0.5 font-sans text-[8px] leading-none font-medium sm:right-1 sm:text-[9px]',
            colours?.subtext,
          )}
        >
          {toneLabel}
        </span>
      )}
    </div>
  );
};

const DigraphBar = ({
  position,
  className,
}: {
  position: DigraphPosition;
  className: string;
}) => (
  <span
    aria-hidden
    data-digraph={position}
    className={cn(
      'pointer-events-none absolute bottom-1 h-0.5',
      className,
      position === 'start'
        ? 'right-[-5px] left-2 rounded-l-full min-[375px]:right-[-6px]'
        : 'right-2 left-[-5px] rounded-r-full min-[375px]:left-[-6px]',
    )}
  />
);
