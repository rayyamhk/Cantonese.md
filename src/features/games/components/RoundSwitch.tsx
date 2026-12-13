import { Toggle } from '@/components/ui/Toggle';
import type { Rounds } from '@/features/games/hooks/useRounds';
import type { Round } from '@/features/games/lib/round';

// Above the board of a game: whether its rounds ask about everything, or only
// what is in the mistake bank, with how much that is. Until the questions load
// there is nothing to choose, and no number.
export const RoundSwitch = <R extends Round<unknown, unknown, unknown>>({
  rounds,
}: {
  rounds: Rounds<R>;
}) => {
  const ready = rounds.status === 'ready' ? rounds : null;
  const kind = ready?.kind ?? 'all';

  return (
    <div
      role="group"
      aria-label="題目範圍"
      className="bg-muted/60 mx-auto flex w-fit gap-1 rounded-full p-1"
    >
      <Toggle
        className="bg-transparent"
        pressed={kind === 'all'}
        onPressedChange={() => ready?.switchTo('all')}
        disabled={!ready}
      >
        全部題目
      </Toggle>
      <Toggle
        className="gap-1.5 bg-transparent"
        pressed={kind === 'mistakes'}
        onPressedChange={() => ready?.switchTo('mistakes')}
        disabled={!ready || ready.mistakeCount === 0}
        aria-label={ready ? `錯題庫 ${ready.mistakeCount} 題` : undefined}
      >
        錯題庫
        {/* Room for the number before it shows, so that nothing moves */}
        <span className="min-w-[1ch] tabular-nums">{ready?.mistakeCount}</span>
      </Toggle>
    </div>
  );
};
