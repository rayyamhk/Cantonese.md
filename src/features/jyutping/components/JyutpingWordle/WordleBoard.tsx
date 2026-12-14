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
import { useFocusRequest } from '@/features/games/hooks/useFocusRequest';
import {
  appendKey,
  getKeyboardStatuses,
  submitGuess,
  WORDLE_MAX_GUESSES,
  type WordleDictionary,
  type WordleState,
} from '@/features/jyutping/lib/jyutpingWordle';
import {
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
import {
  describeGuessAnnouncement,
  getBoardTileSize,
  WordleTile,
} from './WordleTile';

type FocusTarget = 'board' | 'end';

type WordleBoardProps = {
  day: string;
  initialState: WordleState;
  dictionary: WordleDictionary;
  isFocused?: boolean;
  onStateChange: (state: WordleState) => void;
  onAnnounce: (message: string) => void;
  next: ReactNode;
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

const isActivatableTarget = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  Boolean(
    target.closest(
      'a[href], button, [role="button"], [role="link"], [role="combobox"], [role="menuitem"]',
    ),
  );

export const WordleBoard = ({
  day,
  initialState,
  dictionary,
  isFocused = false,
  onStateChange,
  onAnnounce,
  next,
}: WordleBoardProps) => {
  const [state, setState] = useState(initialState);
  const [draft, setDraft] = useState('');
  const [message, setMessage] = useState('');
  const [shakeCount, setShakeCount] = useState(0);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const endTitleRef = useRef<HTMLParagraphElement | null>(null);
  const wasOver = initialState.status !== 'playing';
  const requestFocus = useFocusRequest<FocusTarget>(
    isFocused ? (wasOver ? 'end' : 'board') : null,
    (target) => {
      if (target === 'end') {
        endTitleRef.current?.focus();
      } else {
        boardRef.current?.focus();
      }
    },
  );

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
      onAnnounce('');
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
    onAnnounce('');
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
      requestFocus('end');
    } else if (result.state.status === 'lost') {
      onAnnounce(
        `今次估唔中。答案係${state.target.character} ${state.target.syllable}。`,
      );
      requestFocus('end');
    } else {
      onAnnounce(describeGuessAnnouncement(result.guess));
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
      if (isActivatableTarget(event.target)) {
        return;
      }
      event.preventDefault();
      if (event.repeat) {
        return;
      }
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
      {state.status === 'won' && !wasOver && <Confetti />}

      {/* Grid of 6 guesses × variable syllable length */}
      <div
        ref={boardRef}
        tabIndex={-1}
        role="group"
        aria-label={`粵拼Wordle 拼字格，共 ${targetLength} 格，最後一格係聲調`}
        className="flex flex-col gap-1 outline-none sm:gap-2"
      >
        {rows.map(({ rowIndex, submitted, isActive }) => {
          const rowDigraphs = submitted
            ? getDigraphPositions(submitted.syllable.slice(0, letterSlots))
            : isActive
              ? activeDigraphs
              : {};
          const tileSize = getBoardTileSize(targetLength);

          return (
            <div
              key={isActive ? `active-${shakeCount}` : rowIndex}
              role="group"
              aria-label={`第 ${rowIndex + 1} 次估`}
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
                    <WordleTile
                      key={colIndex}
                      char={tile.char}
                      status={tile.status}
                      isTone={tile.isTone}
                      toneGroup={tile.toneGroup}
                      size={tileSize}
                      digraph={digraph}
                    />
                  );
                }
                const char = isActive ? (draft[colIndex] ?? '') : '';
                return (
                  <WordleTile
                    key={colIndex}
                    char={char}
                    isTone={isToneSlot}
                    isActive={isActive && colIndex === draft.length}
                    animatePop
                    size={tileSize}
                    digraph={digraph}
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
            role="img"
            aria-label={`拼字預覽：${preview.character} ${preview.syllable}`}
            className="bg-secondary/70 inline-flex items-baseline gap-1.5 rounded-full px-3 py-0.5 text-sm"
          >
            <span aria-hidden className="font-semibold">
              {preview.character}
            </span>
            <span
              aria-hidden
              className="text-muted-foreground font-mono text-xs"
            >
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
