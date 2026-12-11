import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';

const CONFETTI_COLOURS = [
  '#16a34a',
  '#dc2626',
  '#f59e0b',
  '#0ea5e9',
  '#ec4899',
];

// A low-discrepancy sequence spreads the pieces like random ones would, while
// keeping every render the same
const spread = (index: number, step: number) => (index * step) % 1;

const CONFETTI_SHAPES = [
  'h-3 w-1.5 rounded-[1px]',
  'size-2 rounded-[1px]',
  'size-2 rounded-full',
];

const confettiPieces = Array.from({ length: 40 }, (_, index) => {
  // Mostly upwards, up to 80° either side of straight up
  const angle = (spread(index, 0.618034) - 0.5) * ((160 * Math.PI) / 180);
  const distance = 4 + spread(index, 0.414214) * 6;

  return {
    className: CONFETTI_SHAPES[index % CONFETTI_SHAPES.length],
    style: {
      backgroundColor: CONFETTI_COLOURS[index % CONFETTI_COLOURS.length],
      '--confetti-x': `${(Math.sin(angle) * distance * 1.4).toFixed(2)}rem`,
      '--confetti-y': `${(-Math.cos(angle) * distance).toFixed(2)}rem`,
      '--confetti-delay': `${(spread(index, 0.732051) * 0.15).toFixed(2)}s`,
      '--confetti-duration': `${(1.6 + spread(index, 0.236068) * 0.8).toFixed(2)}s`,
      '--confetti-spin': `${(index % 2 ? 1 : -1) * (240 + (index % 5) * 90)}deg`,
    } as CSSProperties,
  };
});

// Bursts once from the middle of the nearest positioned box around it, behind
// whatever is positioned after it. With reduce motion, there is none.
export const Confetti = () => (
  <div
    aria-hidden
    data-confetti
    className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden"
  >
    {confettiPieces.map(({ className, style }, index) => (
      <span
        key={index}
        className={cn(
          'motion-safe:animate-confetti absolute top-1/2 left-1/2 opacity-0',
          className,
        )}
        style={style}
      />
    ))}
  </div>
);
