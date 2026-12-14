import {
  type ReactNode,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from 'react';
import { IconSparkles } from '@tabler/icons-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Typography } from '@/components/ui/Typography';
import { Confetti } from '@/features/games/components/Confetti';
import {
  appendKey,
  getKeyboardStatuses,
  submitGuess,
  type TileEvaluation,
  type TileStatus,
  TONE_GROUP_LABELS,
  WORDLE_MAX_GUESSES,
  type WordleDictionary,
  type WordleState,
} from '@/features/jyutping/lib/jyutpingWordle';
import {
  type DigraphPosition,
  getDigraphPositions,
  getLivePreview,
} from '@/features/jyutping/lib/wordleCues';
import {
  explainWordleInputRejection,
  explainWordleSubmitRejection,
} from '@/features/jyutping/lib/wordleNudges';
import { pickStarterWord } from '@/features/jyutping/lib/wordleStarter';
import { cn } from '@/lib/utils';
import { WordleEnd } from './WordleEnd';
import { WordleKeyboard } from './WordleKeyboard';

type WordleBoardProps = {
  day: string;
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

const tileSizeClass = (targetLength: number) =>
  targetLength >= 6
    ? 'size-9 text-base min-[375px]:size-10 sm:size-12 sm:text-xl'
    : targetLength === 5
      ? 'size-10 text-lg min-[375px]:size-11 sm:size-12 sm:text-xl'
      : 'size-11 text-lg sm:size-12 sm:text-xl';

const tileStatusWords: Record<TileStatus, string> = {
  correct: '啱位',
  present: '喺入面但錯位',
  absent: '唔喺入面',
};

const toneStatusWords: Record<TileStatus, string> = {
  correct: '聲調啱',
  present: '同組聲調',
  absent: '唔係呢組聲調',
};

const describeTileAriaLabel = (tile: TileEvaluation) => {
  if (tile.isTone && tile.toneGroup) {
    const groupName = tile.toneGroup === 'yin' ? '陰調' : '陽調';
    return `第 ${tile.char} 聲（${groupName}），${toneStatusWords[tile.status]}`;
  }
  return `${tile.char}，${tileStatusWords[tile.status]}`;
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
  day,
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
  const endTitleRef = useRef<HTMLParagraphElement | null>(null);
  const wasOver = useRef(initialState.status !== 'playing');

  const targetLength = state.target.syllable.length;
  const letterSlots = targetLength - 1;
  const isOver = state.status !== 'playing';
  const keyboardStatuses = getKeyboardStatuses(state.guesses);
  const preview = isOver
    ? ({ stage: 'none' } as const)
    : getLivePreview(draft, targetLength, dictionary);
  const activeDigraphs = getDigraphPositions(draft.slice(0, letterSlots));
  const starter =
    !isOver && state.guesses.length === 0
      ? pickStarterWord(state.target.syllable)
      : undefined;

  const handleUseStarter = () => {
    if (!starter || isOver) {
      return;
    }
    setDraft(starter.syllable);
    setMessage('');
    onAnnounce(
      `已填入起手字：${starter.character} ${starter.syllable}，按提交就可以試估。`,
    );
  };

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
      reportError(
        explainWordleInputRejection(result.reason, key, draft, letterSlots),
      );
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
        explainWordleSubmitRejection(
          result.reason,
          draft,
          targetLength,
          dictionary,
        ),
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

  useEffect(() => {
    if (isOver && !wasOver.current) {
      endTitleRef.current?.focus();
    }
    wasOver.current = isOver;
  }, [isOver]);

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
        className="flex flex-col gap-1 sm:gap-2"
      >
        {rows.map(({ rowIndex, submitted, isActive }) => {
          const rowDigraphs = submitted
            ? getDigraphPositions(submitted.syllable.slice(0, letterSlots))
            : isActive
              ? activeDigraphs
              : {};
          const sizeClass = tileSizeClass(targetLength);

          return (
            <div
              key={isActive ? `active-${shakeCount}` : rowIndex}
              className={cn(
                'flex items-center justify-center gap-1 sm:gap-2',
                isActive && shakeCount > 0 && 'motion-safe:animate-shake',
              )}
            >
              {Array.from({ length: targetLength }, (_, colIndex) => {
                const isToneSlot = colIndex === targetLength - 1;
                const digraph = isToneSlot ? undefined : rowDigraphs[colIndex];
                if (submitted) {
                  const tile = submitted.tiles[colIndex]!;
                  return (
                    <SubmittedTile
                      key={colIndex}
                      tile={tile}
                      sizeClass={sizeClass}
                      digraph={digraph}
                    />
                  );
                }
                const char = isActive ? (draft[colIndex] ?? '') : '';
                return (
                  <DraftTile
                    key={colIndex}
                    char={char}
                    sizeClass={sizeClass}
                    isToneSlot={isToneSlot}
                    isActive={isActive && colIndex === draft.length}
                    digraph={char ? digraph : undefined}
                  />
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Live character preview + inline feedback / error nudge area */}
      <div className="flex min-h-9 w-full flex-col items-center justify-center gap-1 text-center">
        {preview.stage === 'tones' && (
          <div
            role="group"
            aria-label="聲調對應字預覽"
            className="flex flex-wrap items-center justify-center gap-1.5"
          >
            {preview.options.map(({ tone, character }) => (
              <button
                key={tone}
                type="button"
                onClick={() => handleKey(tone)}
                aria-label={`選第 ${tone} 聲：${character}`}
                className="bg-secondary/80 hover:bg-secondary text-foreground focus-visible:ring-ring inline-flex items-baseline gap-1 rounded-full px-2.5 py-0.5 text-xs transition-colors focus-visible:ring-2 focus-visible:outline-none"
              >
                <span className="text-muted-foreground font-mono">{tone}</span>
                <span className="font-medium">{character}</span>
              </button>
            ))}
          </div>
        )}
        {preview.stage === 'syllable' && (
          <div
            aria-label={`拼字預覽：${preview.character} ${preview.syllable}`}
            className="bg-secondary/70 inline-flex items-baseline gap-1.5 rounded-full px-3 py-0.5 text-sm"
          >
            <span className="font-semibold">{preview.character}</span>
            <span className="text-muted-foreground font-mono text-xs">
              {preview.syllable}
            </span>
          </div>
        )}
        {message && (
          <Typography
            variant="caption"
            className="text-destructive font-medium"
          >
            {message}
          </Typography>
        )}
        {starter && draft.length === 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleUseStarter}
            className="text-muted-foreground hover:text-foreground h-7 text-xs"
          >
            <IconSparkles className="size-3.5" aria-hidden />
            唔知點開波？試個起手字
          </Button>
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
        <WordleEnd
          day={day}
          state={state}
          dictionary={dictionary}
          titleRef={endTitleRef}
          onAnnounce={onAnnounce}
          next={next}
        />
      )}

      {process.env.NODE_ENV === 'development' && (
        <Typography variant="caption" className="text-muted-foreground">
          開發模式・答案：{state.target.character} {state.target.syllable}
        </Typography>
      )}
    </Card>
  );
};

const DigraphBar = ({
  position,
  tone,
}: {
  position: DigraphPosition;
  tone: 'light' | 'muted';
}) => (
  <span
    aria-hidden
    data-digraph={position}
    className={cn(
      'pointer-events-none absolute bottom-1 h-0.5',
      tone === 'light' ? 'bg-white/60' : 'bg-foreground/35',
      position === 'start'
        ? 'right-[-5px] left-2 rounded-l-full sm:right-[-6px]'
        : 'right-2 left-[-5px] rounded-r-full sm:left-[-6px]',
    )}
  />
);

const SubmittedTile = ({
  tile,
  sizeClass,
  digraph,
}: {
  tile: TileEvaluation;
  sizeClass: string;
  digraph?: DigraphPosition;
}) => {
  const toneLabel = tile.toneGroup ? TONE_GROUP_LABELS[tile.toneGroup] : '';
  return (
    <div
      aria-label={describeTileAriaLabel(tile)}
      className={cn(
        'relative flex items-center justify-center rounded-xl border-2 font-mono font-bold transition-colors select-none',
        sizeClass,
        tileStatusClassNames[tile.status],
      )}
    >
      <span>{tile.char}</span>
      {digraph && <DigraphBar position={digraph} tone="light" />}
      {tile.isTone && toneLabel && (
        <span
          aria-hidden
          className="absolute right-0.5 bottom-0.5 font-sans text-[8px] leading-none font-medium text-white/85 sm:right-1 sm:text-[9px]"
        >
          {toneLabel}
        </span>
      )}
    </div>
  );
};

type DraftTileProps = {
  char: string;
  sizeClass: string;
  isToneSlot: boolean;
  isActive: boolean;
  digraph?: DigraphPosition;
};

const DraftTile = ({
  char,
  sizeClass,
  isToneSlot,
  isActive,
  digraph,
}: DraftTileProps) => (
  <div
    className={cn(
      'relative flex items-center justify-center rounded-xl border-2 font-mono font-bold transition-colors select-none',
      sizeClass,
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
    {digraph && <DigraphBar position={digraph} tone="muted" />}
  </div>
);
