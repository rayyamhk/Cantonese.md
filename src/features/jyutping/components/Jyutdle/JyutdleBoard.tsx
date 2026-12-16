import { useRef, useState } from 'react';
import { IconKeyboard, IconSparkles } from '@tabler/icons-react';
import { ListenButton } from '@/components/ListenButton';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Toggle } from '@/components/ui/Toggle';
import { Typography } from '@/components/ui/Typography';
import { Confetti } from '@/features/games/components/Confetti';
import { AssistKeyboard } from '@/features/jyutping/components/AssistKeyboard';
import { useJyutdlePlay } from '@/features/jyutping/hooks/useJyutdlePlay';
import {
  JYUTDLE_MAX_GUESSES,
  type JyutdleDictionary,
  type JyutdleState,
} from '@/features/jyutping/lib/jyutdle';
import {
  getDigraphPositions,
  getPreviewCharacter,
} from '@/features/jyutping/lib/jyutdleCues';
import { cn } from '@/lib/utils';
import { DevBar } from '../DevBar';
import { jyutdleStatusColours } from './jyutdleColours';
import { JyutdleEnd } from './JyutdleEnd';
import { JyutdleKeyboard } from './JyutdleKeyboard';
import { getBoardTileSize, JyutdleTile } from './JyutdleTile';

type JyutdleBoardProps = {
  day: string;
  initialState: JyutdleState;
  dictionary: JyutdleDictionary;
  isFocused?: boolean;
  onStateChange: (state: JyutdleState) => void;
  onAnnounce: (message: string) => void;
  onNewDay: () => void;
  onReplay: () => void; // Development only: clears saved board and restarts
};

export const JyutdleBoard = ({
  day,
  initialState,
  dictionary,
  isFocused = false,
  onStateChange,
  onAnnounce,
  onNewDay,
  onReplay,
}: JyutdleBoardProps) => {
  const boardRef = useRef<HTMLDivElement | null>(null);
  const endTitleRef = useRef<HTMLParagraphElement | null>(null);
  // Off on every visit — never saved to localStorage
  const [isAssistOn, setIsAssistOn] = useState(false);

  const {
    state,
    wasOver,
    isOver,
    draft,
    message,
    shakeCount,
    targetLength,
    letterSlots,
    keyboardStatuses,
    preview,
    activeDigraphs,
    starter,
    pressKey,
    pressPiece,
    backspace,
    submit,
    fillStarter,
  } = useJyutdlePlay({
    initialState,
    dictionary,
    isFocused,
    isAssistOn,
    onFocus: (target) => {
      if (target === 'end') {
        endTitleRef.current?.focus();
      } else if (document.activeElement !== boardRef.current) {
        boardRef.current?.focus();
      }
    },
    onStateChange,
    onAnnounce,
  });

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
            aria-label="聲調對應字預覽"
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
            <Toggle
              variant="outline"
              size="sm"
              pressed={isAssistOn}
              onPressedChange={setIsAssistOn}
              onClick={(event) => {
                if (event.detail > 0) {
                  event.currentTarget.blur();
                }
              }}
              className="h-7 gap-1.5 px-2.5 text-xs"
            >
              <IconKeyboard className="size-3.5" aria-hidden />
              輔助鍵盤
            </Toggle>
          </div>
          {isAssistOn ? (
            <AssistKeyboard
              text={draft}
              statuses={keyboardStatuses}
              statusColours={jyutdleStatusColours}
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
        <JyutdleEnd
          day={day}
          state={state}
          titleRef={endTitleRef}
          onAnnounce={onAnnounce}
          onNewDay={onNewDay}
        />
      )}
      {/* Only in pnpm dev: the build leaves it out */}
      {process.env.NODE_ENV === 'development' && (
        <DevBar
          hint={`開發模式・答案：${state.target.character} ${state.target.syllable}`}
          onReplay={onReplay}
        />
      )}
    </Card>
  );
};
