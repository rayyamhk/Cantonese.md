import { Toggle } from '@/components/ui/Toggle';
import type { RoundKind, Rounds } from '@/features/games/hooks/useRounds';
import type { Round } from '@/features/games/lib/round';

// Above the board of a game: whether its rounds ask about everything, or only
// what is in the mistake bank, with how much that is. Until the questions load
// there is nothing to choose, and no number. A game with a warm-up offers it
// first, whatever the questions do, as it has its own.
export const RoundSwitch = <R extends Round<unknown, unknown, unknown>>({
  rounds,
  warmUp,
}: {
  rounds: Rounds<R>;
  warmUp?: {
    isOn: boolean;
    start: () => void;
    // Goes on to a round of a kind, once the questions load if need be
    leaveFor: (kind: RoundKind) => void;
  };
}) => {
  const ready = rounds.status === 'ready' ? rounds : null;
  const isWarmingUp = warmUp?.isOn ?? false;
  const kind = isWarmingUp ? null : (ready?.kind ?? 'all');
  const switchTo = isWarmingUp ? warmUp?.leaveFor : ready?.switchTo;

  return (
    <div
      role="group"
      aria-label="題目範圍"
      className="bg-muted/60 mx-auto flex w-fit gap-1 rounded-full p-1"
    >
      {warmUp && (
        <Toggle
          className="bg-transparent"
          pressed={isWarmingUp}
          onPressedChange={(isPressed) => isPressed && warmUp.start()}
        >
          熱身
        </Toggle>
      )}
      <Toggle
        className="bg-transparent"
        pressed={kind === 'all'}
        onPressedChange={() => switchTo?.('all')}
        disabled={!ready && !isWarmingUp}
      >
        全部題目
      </Toggle>
      <Toggle
        className="gap-1.5 bg-transparent"
        pressed={kind === 'mistakes'}
        onPressedChange={() => switchTo?.('mistakes')}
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
