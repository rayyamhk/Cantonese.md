import { type ReactNode, useEffect, useEffectEvent, useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Typography } from '@/components/ui/Typography';
import { Confetti } from '@/features/games/components/Confetti';
import {
  appendKey,
  getKeyboardStatuses,
  type GuessRejection,
  type InputRejection,
  submitGuess,
  type TileEvaluation,
  type TileStatus,
  TONE_GROUP_LABELS,
  WORDLE_MAX_GUESSES,
  type WordleDictionary,
  type WordleState,
} from '@/features/jyutping/lib/jyutpingWordle';
import { cn } from '@/lib/utils';
import { WordleKeyboard } from './WordleKeyboard';

type WordleBoardProps = {
  initialState: WordleState;
  dictionary: WordleDictionary;
  onStateChange: (state: WordleState) => void;
  onAnnounce: (message: string) => void;
  next: ReactNode;
};

const tileStatusClassNames: Record<TileStatus, string> = {
  correct:
    'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-700 dark:bg-emerald-700',
  present:
    'border-amber-500 bg-amber-500 text-white dark:border-amber-600 dark:bg-amber-600',
  absent:
    'border-zinc-500 bg-zinc-500 text-white dark:border-zinc-700 dark:bg-zinc-700',
};

const explainInputRejection = (
  reason: InputRejection,
  key: string,
  letterSlots: number,
) => {
  switch (reason) {
    case 'unusedLetter':
      return `粵拼唔會用到 ${key}。`;
    case 'needTone':
      return '最後一格要入聲調（1–6）。';
    case 'needLettersFirst':
      return `要打齊 ${letterSlots} 個字母先入聲調。`;
    case 'full':
      return '';
  }
};

const explainSubmitRejection = (
  reason: GuessRejection,
  draftLength: number,
  targetLength: number,
) => {
  switch (reason) {
    case 'missingTone':
      return '記得最後加聲調（1–6）。';
    case 'incomplete':
      return `未打完，仲差 ${targetLength - draftLength} 格。`;
    case 'duplicate':
      return '你已經估過呢個音喇。';
    case 'invalid':
      return '搵唔到對應嘅中文字，檢查下拼法。';
    case 'gameOver':
      return '';
  }
};

const isInteractiveTarget = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable ||
    Boolean(target.closest('[role="dialog"]'))
  );
};

export const WordleBoard = ({
  initialState,
  dictionary,
  onStateChange,
  onAnnounce,
  next,
}: WordleBoardProps) => {
  const [state, setState] = useState(initialState);
  const [draft, setDraft] = useState('');
  const [message, setMessage] = useState('');
  const [shakeCount, setShakeCount] = useState(0);

  const targetLength = state.target.syllable.length;
  const letterSlots = targetLength - 1;
  const isOver = state.status !== 'playing';
  const keyboardStatuses = getKeyboardStatuses(state.guesses);

  const reportError = (text: string) => {
    if (!text) {
      return;
    }
    setMessage(text);
    setShakeCount((count) => count + 1);
    onAnnounce(text);
  };

  const handleKey = (key: string) => {
    if (isOver) {
      return;
    }
    const result = appendKey(draft, key, targetLength);
    if (result.ok) {
      setDraft(result.draft);
      setMessage('');
    } else {
      reportError(explainInputRejection(result.reason, key, letterSlots));
    }
  };

  const handleBackspace = () => {
    if (isOver || draft.length === 0) {
      return;
    }
    setDraft((current) => current.slice(0, -1));
    setMessage('');
  };

  const handleSubmit = () => {
    if (isOver) {
      return;
    }
    const result = submitGuess(state, draft, dictionary);
    if (!result.accepted) {
      reportError(
        explainSubmitRejection(result.reason, draft.length, targetLength),
      );
      return;
    }

    setState(result.state);
    setDraft('');
    setMessage('');
    onStateChange(result.state);

    if (result.state.status === 'won') {
      onAnnounce(
        `估中咗！答案係${state.target.character} ${state.target.syllable}，用咗 ${result.state.guesses.length} 次。`,
      );
    } else if (result.state.status === 'lost') {
      onAnnounce(
        `今次估唔中。答案係${state.target.character} ${state.target.syllable}。`,
      );
    } else {
      onAnnounce(`已提交 ${result.guess.syllable}。`);
    }
  };

  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (
      isOver ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      event.isComposing ||
      isInteractiveTarget(event.target)
    ) {
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      handleSubmit();
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      handleBackspace();
    } else if (/^[a-zA-Z1-6]$/.test(event.key)) {
      event.preventDefault();
      handleKey(event.key.toLowerCase());
    }
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      handleKeyDown(event);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const rows = Array.from({ length: WORDLE_MAX_GUESSES }, (_, rowIndex) => {
    const submitted = state.guesses[rowIndex];
    const isActive = !isOver && rowIndex === state.guesses.length;
    return { rowIndex, submitted, isActive };
  });

  return (
    <Card className="relative mx-auto flex w-full max-w-md flex-col items-center gap-4 px-3 py-5 sm:px-5 sm:py-6">
      {state.status === 'won' && <Confetti />}

      {/* Grid of 6 guesses × variable syllable length */}
      <div
        role="group"
        aria-label={`粵拼Wordle 拼字格，共 ${targetLength} 格，最後一格係聲調`}
        className="flex flex-col gap-1.5 sm:gap-2"
      >
        {rows.map(({ rowIndex, submitted, isActive }) => (
          <div
            key={isActive ? `active-${shakeCount}` : rowIndex}
            className={cn(
              'flex items-center justify-center gap-1.5 sm:gap-2',
              isActive && shakeCount > 0 && 'motion-safe:animate-shake',
            )}
          >
            {Array.from({ length: targetLength }, (_, colIndex) => {
              const isToneSlot = colIndex === targetLength - 1;
              if (submitted) {
                const tile = submitted.tiles[colIndex]!;
                return <SubmittedTile key={colIndex} tile={tile} />;
              }
              const char = isActive ? (draft[colIndex] ?? '') : '';
              return (
                <DraftTile
                  key={colIndex}
                  char={char}
                  isToneSlot={isToneSlot}
                  isActive={isActive && colIndex === draft.length}
                />
              );
            })}
          </div>
        ))}
      </div>

      {/* Inline feedback / error nudge area */}
      <div className="min-h-6 text-center">
        {message && (
          <Typography
            variant="caption"
            className="text-destructive font-medium"
          >
            {message}
          </Typography>
        )}
      </div>

      {/* On-screen keyboard while playing, or end-of-game panel once finished */}
      {!isOver ? (
        <WordleKeyboard
          statuses={keyboardStatuses}
          onKey={handleKey}
          onBackspace={handleBackspace}
          onSubmit={handleSubmit}
        />
      ) : (
        <div className="flex w-full flex-col items-center gap-4 border-t pt-4 text-center">
          <Typography variant="h4">
            {state.status === 'won'
              ? `估中咗！用咗 ${state.guesses.length} / ${WORDLE_MAX_GUESSES} 次`
              : '差少少，聽日再挑戰！'}
          </Typography>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold">{state.target.character}</span>
            <span className="text-muted-foreground font-mono text-lg">
              {state.target.syllable}
            </span>
          </div>
          {next}
        </div>
      )}

      {process.env.NODE_ENV === 'development' && (
        <Typography variant="caption" className="text-muted-foreground">
          開發模式・答案：{state.target.character} {state.target.syllable}
        </Typography>
      )}
    </Card>
  );
};

const SubmittedTile = ({ tile }: { tile: TileEvaluation }) => {
  const toneLabel = tile.toneGroup ? TONE_GROUP_LABELS[tile.toneGroup] : '';
  return (
    <div
      className={cn(
        'relative flex size-11 items-center justify-center rounded-xl border-2 font-mono text-lg font-bold transition-colors select-none sm:size-12 sm:text-xl',
        tileStatusClassNames[tile.status],
      )}
    >
      <span>{tile.char}</span>
      {tile.isTone && toneLabel && (
        <span
          aria-hidden
          className="absolute right-1 bottom-0.5 font-sans text-[9px] leading-none font-medium text-white/85"
        >
          {toneLabel}
        </span>
      )}
    </div>
  );
};

type DraftTileProps = {
  char: string;
  isToneSlot: boolean;
  isActive: boolean;
};

const DraftTile = ({ char, isToneSlot, isActive }: DraftTileProps) => (
  <div
    className={cn(
      'relative flex size-11 items-center justify-center rounded-xl border-2 font-mono text-lg font-bold transition-colors select-none sm:size-12 sm:text-xl',
      char
        ? 'border-foreground/50 bg-background text-foreground motion-safe:animate-pop'
        : isToneSlot
          ? 'border-border bg-muted/40 border-dashed'
          : 'border-border bg-muted/20',
      isActive && 'ring-ring/60 ring-2',
    )}
  >
    {char ||
      (isToneSlot && (
        <span
          aria-hidden
          className="text-muted-foreground/50 font-sans text-[11px] font-normal"
        >
          調
        </span>
      ))}
  </div>
);
