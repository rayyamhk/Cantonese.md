import { useImperativeHandle, useRef } from 'react';
import { IconSparkles } from '@tabler/icons-react';
import { ListenButton } from '@/components/ListenButton';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Typography } from '@/components/ui/Typography';
import { Confetti } from '@/features/games/components/Confetti';
import type { DailyGameBoardProps } from '@/features/games/components/DailyGame';
import { getJyutdleToneMark } from '@/features/jyutdle/components/jyutdleColours';
import {
  getBoardTileSize,
  JyutdleTile,
} from '@/features/jyutdle/components/JyutdleTile';
import { useJyutdleKeyPresses } from '@/features/jyutdle/hooks/useJyutdleKeyPresses';
import {
  getKeyboardStatuses,
  isPieceRuledOut,
  JYUTDLE_MAX_GUESSES,
  type JyutdleDictionary,
} from '@/features/jyutdle/lib/jyutdle';
import {
  getDigraphPositions,
  getLivePreview,
  getPreviewCharacter,
} from '@/features/jyutdle/lib/jyutdleCues';
import {
  getJyutdleStarter,
  type JyutdleAction,
  type JyutdleFocusTarget,
} from '@/features/jyutdle/lib/jyutdlePlay';
import { AssistKeyboard } from '@/features/jyutping/components/AssistKeyboard';
import { AssistKeyboardSwitch } from '@/features/jyutping/components/AssistKeyboardSwitch';
import { useAssistSwitch } from '@/features/jyutping/hooks/useAssistSwitch';
import { cn } from '@/lib/utils';
import { JyutdleEnd } from './JyutdleEnd';
import type { DailyPlay } from './jyutdleGame';
import { JyutdleKeyboard } from './JyutdleKeyboard';

// One day's grid, from its first guess to its end
export const JyutdleBoard = ({
  board: { play },
  prepared: dictionary,
  act,
  focusRef,
  wasOver,
  end,
  devBar,
}: DailyGameBoardProps<
  JyutdleDictionary,
  DailyPlay,
  JyutdleAction,
  JyutdleFocusTarget
>) => {
  const boardRef = useRef<HTMLDivElement | null>(null);
  const endTitleRef = useRef<HTMLParagraphElement | null>(null);
  useImperativeHandle(focusRef, () => {
    const targets = { board: boardRef, end: endTitleRef };
    return (target) => targets[target].current;
  }, []);
  // One setting for every game, kept for the reader's next visit
  const assist = useAssistSwitch();

  const { state, draft, message, shakeCount } = play;
  const targetLength = state.target.syllable.length;
  const letterSlots = targetLength - 1;
  const isOver = state.status !== 'playing';
  useJyutdleKeyPresses({
    boardRef,
    isOver,
    hasRoom: draft.length < targetLength,
    act,
  });

  const keyboardStatuses = getKeyboardStatuses(state.guesses);
  const preview = isOver
    ? ({ stage: 'none' } as const)
    : getLivePreview(draft, targetLength, dictionary);
  const activeDigraphs = getDigraphPositions(draft.slice(0, letterSlots));
  const starter = getJyutdleStarter(play, dictionary);

  const pressKey = (key: string) => act({ type: 'key', key });
  const pressPiece = (piece: string) => act({ type: 'piece', piece });
  const backspace = (count = 1) => act({ type: 'backspace', count });
  const submit = () => act({ type: 'submit' });
  const fillStarter = () => act({ type: 'starter' });

  const tileSize = getBoardTileSize(targetLength);
  const rows = Array.from({ length: JYUTDLE_MAX_GUESSES }, (_, rowIndex) => {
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
        aria-label={`Jyutdle 拼字格，共 ${targetLength} 格，最後一格係聲調`}
        className="flex flex-col gap-1 outline-none min-[375px]:gap-1.5 sm:gap-2"
      >
        {rows.map(({ rowIndex, submitted, isActive }) => {
          const rowDigraphs = submitted
            ? getDigraphPositions(submitted.syllable.slice(0, letterSlots))
            : isActive
              ? activeDigraphs
              : {};
          const guessCharacter = submitted
            ? getPreviewCharacter(submitted.syllable, dictionary)
            : undefined;

          return (
            <div
              key={isActive ? `active-${shakeCount}` : rowIndex}
              role="group"
              aria-label={`第 ${rowIndex + 1} 次估`}
              className={cn(
                'relative flex items-center justify-center gap-1 min-[375px]:gap-1.5 sm:gap-2',
                isActive && shakeCount > 0 && 'motion-safe:animate-shake',
              )}
            >
              {/* Positioned outside the flex row so the tiles stay centered at every width */}
              {guessCharacter && (
                <span
                  className={cn(
                    'text-muted-foreground absolute right-full me-1 flex w-5 items-center justify-center font-medium select-none min-[375px]:me-1.5 sm:me-2 sm:w-6',
                    targetLength >= 6
                      ? 'text-sm sm:text-base'
                      : 'text-base sm:text-lg',
                  )}
                >
                  {guessCharacter}
                </span>
              )}
              {Array.from({ length: targetLength }, (_, colIndex) => {
                const isToneSlot = colIndex === targetLength - 1;
                const digraph = isToneSlot ? undefined : rowDigraphs[colIndex];
                if (submitted) {
                  const tile = submitted.tiles[colIndex]!;
                  return (
                    <JyutdleTile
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
                  <JyutdleTile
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
              {submitted && (
                <ListenButton
                  syllables={[submitted.syllable]}
                  variant="ghost"
                  size="icon-xs"
                  aria-label={
                    guessCharacter
                      ? `聽「${guessCharacter}」${submitted.syllable} 讀音`
                      : `聽 ${submitted.syllable} 讀音`
                  }
                  onClick={(event) => {
                    if (event.detail > 0) {
                      event.currentTarget.blur();
                    }
                  }}
                  className="text-muted-foreground hover:text-foreground absolute left-full ms-0.5 min-[375px]:ms-1.5 sm:ms-2 sm:size-7"
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Live character preview + inline feedback / error nudge area */}
      <div className="flex min-h-9 w-full flex-col items-center justify-center gap-1 text-center">
        {preview.stage === 'tones' && (
          <div
            role="group"
            aria-label="每個聲調嘅字"
            className="flex flex-wrap items-center justify-center gap-1.5"
          >
            {preview.options.map(({ tone, character }) => (
              <Button
                key={tone}
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => pressKey(tone)}
                aria-label={`選第 ${tone} 聲：${character}`}
                className="bg-secondary/80 hover:bg-secondary text-foreground items-baseline font-normal"
              >
                <span className="text-muted-foreground font-mono">{tone}</span>
                <span className="font-medium">{character}</span>
              </Button>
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
            onClick={fillStarter}
            className="text-muted-foreground hover:text-foreground h-7 text-xs"
          >
            <IconSparkles className="size-3.5" aria-hidden />
            唔知點開波？試個起手字
          </Button>
        )}
      </div>

      {/* On-screen keyboard while playing, or end-of-game panel once finished */}
      {!isOver ? (
        <div className="flex w-full flex-col gap-2">
          <div className="flex justify-end">
            <AssistKeyboardSwitch {...assist} />
          </div>
          {assist.isOn ? (
            <AssistKeyboard
              text={draft}
              maxLength={targetLength}
              isRuledOut={(piece) => isPieceRuledOut(piece, keyboardStatuses)}
              toneMark={getJyutdleToneMark(keyboardStatuses)}
              onPiece={pressPiece}
              onBackspace={backspace}
              onSubmit={submit}
            />
          ) : (
            <JyutdleKeyboard
              statuses={keyboardStatuses}
              onKey={pressKey}
              onBackspace={() => backspace()}
              onSubmit={submit}
            />
          )}
        </div>
      ) : (
        <JyutdleEnd state={state} titleRef={endTitleRef}>
          {end}
        </JyutdleEnd>
      )}
      {devBar}
    </Card>
  );
};
