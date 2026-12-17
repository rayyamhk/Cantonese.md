import { Fragment, useState } from 'react';
import { IconBackspace, IconCornerDownLeft } from '@tabler/icons-react';
import {
  type AssistChoice,
  type AssistPhase,
  getAssistState,
  type IsPieceRuledOut,
  KEY_COLUMNS,
  MOST_KEY_ROWS,
} from '@/features/jyutping/lib/assistKeyboard';
import { cn } from '@/lib/utils';
import {
  DEFAULT_KEY_CLASS_NAME,
  handlePointerSafeClick,
  JyutpingToneRow,
  RULED_OUT_KEY_CLASS_NAME,
  type ToneMark,
} from './JyutpingToneRow';

type AssistKeyboardProps = {
  text: string;
  // The keyboard offers no piece that takes text past this; no limit if left out
  maxLength?: number;
  isRuledOut?: IsPieceRuledOut;
  toneMark?: (tone: number) => ToneMark | undefined;
  disabled?: boolean; // Every key, 提交 and ⌫ too
  onPiece: (piece: string) => void;
  // The letters to remove from the end of the text, or 0 when ⌫ has nothing
  // to remove, so that the host may step back itself
  onBackspace: (count: number) => void;
  onSubmit: () => void;
};

// The choices that typed nothing, oldest first, each at the text it applies to
type Choices = AssistChoice[];

// The text the keyboard's last piece or ⌫ should make, and the choice that
// comes with it: a nasal picked after 無聲母, kept only once the host takes it
type Expected = { text: string; choice?: AssistChoice };

// Keeps the choices that still lie on the way to `text`
const keepChoicesBefore = (choices: Choices, text: string) =>
  choices.filter(({ atText }) => text.startsWith(atText));

// The latest choice made at exactly this text
const findChoiceAt = (choices: Choices, text: string) =>
  choices.findLast(({ atText }) => atText === text);

const PHASES: readonly { phase: AssistPhase; label: string }[] = [
  { phase: 'initial', label: '聲母' },
  { phase: 'final', label: '韻母' },
  { phase: 'tone', label: '聲調' },
];

const PHASE_LABELS: Record<AssistPhase, string> = {
  initial: '聲母',
  final: '韻母',
  tone: '聲調',
};

// A grid of piece keys, as many to a row as the lib says
const keyGridStyle = (columns: number) => ({
  gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
});

// As tall as the step with the most rows, with fewer rows at its top
const keyAreaStyle = {
  minHeight: `calc(${MOST_KEY_ROWS} * var(--key-height) + ${MOST_KEY_ROWS - 1} * var(--key-gap))`,
};

const pieceKeyBaseClassName =
  'focus-visible:ring-ring flex h-(--key-height) min-w-0 items-center justify-center rounded-lg px-1 text-sm font-semibold transition-colors select-none focus-visible:ring-2 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40';

// Game-agnostic 粵拼輔助鍵盤: builds a Jyutping syllable in three steps
// (聲母 → 韻母 → 聲調). Fully controlled by `text`. Its only state is the
// choices that typed nothing (無聲母, 無韻尾, and a lone m or ng picked as a
// nasal), so that ⌫ can step back through them one at a time.
//
// The keyboard tells its own changes from the host's by the text it expects
// next: the text plus the piece it sent, or minus the letters ⌫ asked to
// remove. Any other new text, such as the host clearing it after a guess or a
// physical keyboard, counts as from outside and forgets every choice. So a host
// must apply a piece or a removal exactly as asked, in the same update that
// calls for it, or not at all; one that rewrites the text, or applies it later,
// makes the keyboard forget, and a lone m or ng then waits at 韻母.
//
// ⌫ with nothing to remove, no letter and no choice, as on empty text, calls
// onBackspace(0), so that a host may step back further itself, such as to the
// syllable before.
export const AssistKeyboard = ({
  text,
  maxLength,
  isRuledOut,
  toneMark,
  disabled = false,
  onPiece,
  onBackspace,
  onSubmit,
}: AssistKeyboardProps) => {
  const [prevText, setPrevText] = useState(text);
  const [expected, setExpected] = useState<Expected | undefined>();
  const [choices, setChoices] = useState<Choices>([]);

  if (prevText !== text) {
    setPrevText(text);
    setExpected(undefined);
    if (text === expected?.text) {
      const kept = keepChoicesBefore(choices, text);
      setChoices(expected.choice ? [...kept, expected.choice] : kept);
    } else {
      setChoices([]);
    }
  } else if (expected) {
    // The host has had its turn, in the same update as the keyboard's, and the
    // text did not change: it refused. Forget what was expected, or text typed
    // later that happens to equal it would pass for the piece it refused.
    setExpected(undefined);
  }

  const activeChoice = findChoiceAt(choices, text);

  const { step, backspaceCount, backspaceClearsChoice } = getAssistState(
    text,
    activeChoice,
    { maxLength, isRuledOut },
  );

  const sendPiece = (piece: string, choice?: AssistChoice) => {
    setExpected({ text: text + piece, choice });
    onPiece(piece);
  };

  const handleBackspace = () => {
    if (backspaceClearsChoice) {
      setChoices(choices.filter((choice) => choice !== activeChoice));
    }
    if (backspaceCount > 0) {
      setExpected({
        text: text.slice(0, Math.max(0, text.length - backspaceCount)),
      });
      onBackspace(backspaceCount);
    } else if (!backspaceClearsChoice) {
      onBackspace(0);
    }
  };

  const addChoice = (choice: AssistChoice) => {
    setChoices([...choices, choice]);
  };

  const withRuledOutLabel = (base: string, ruledOut: boolean) =>
    ruledOut ? `${base}（唔喺入面）` : base;

  const keyToneClassName = (ruledOut: boolean) =>
    ruledOut ? RULED_OUT_KEY_CLASS_NAME : DEFAULT_KEY_CLASS_NAME;

  return (
    <div
      role="group"
      aria-label={`粵拼輔助鍵盤：${PHASE_LABELS[step.phase]}`}
      className="flex w-full flex-col gap-1.5"
    >
      {/* Step indicator: 聲母 › 韻母 › 聲調 */}
      <div className="flex items-center justify-center gap-1.5 pb-0.5 text-xs">
        {PHASES.map(({ phase, label }, index) => {
          const isCurrent = step.phase === phase;
          return (
            <Fragment key={phase}>
              {index > 0 && (
                <span aria-hidden className="text-muted-foreground/60">
                  ›
                </span>
              )}
              <span
                aria-current={isCurrent ? 'step' : undefined}
                className={cn(
                  'rounded-full px-2 py-0.5 transition-colors',
                  isCurrent
                    ? 'bg-secondary text-foreground font-semibold'
                    : 'text-muted-foreground',
                )}
              >
                {label}
              </span>
            </Fragment>
          );
        })}
      </div>

      {/* Step keys, in an area of one height, so that the action row below
          never moves */}
      <div
        className="flex w-full flex-col [--key-gap:--spacing(1)] [--key-height:--spacing(11)] sm:[--key-gap:--spacing(1.5)]"
        style={keyAreaStyle}
      >
        {step.kind === 'initial' && (
          <div
            className="grid w-full gap-(--key-gap)"
            style={keyGridStyle(KEY_COLUMNS.initial)}
          >
            {step.keys.map((key) => {
              const isNoInitial = key.piece === '';
              const ariaLabel = isNoInitial
                ? '無聲母'
                : withRuledOutLabel(`聲母 ${key.piece}`, key.ruledOut);
              return (
                <button
                  key={key.piece || 'none'}
                  type="button"
                  aria-label={ariaLabel}
                  disabled={disabled || !key.fits}
                  onClick={(event) =>
                    handlePointerSafeClick(event, () => {
                      if (isNoInitial) {
                        addChoice({ kind: 'noInitial', atText: text });
                      } else {
                        sendPiece(key.piece);
                      }
                    })
                  }
                  className={cn(
                    pieceKeyBaseClassName,
                    isNoInitial && 'text-xs font-medium',
                    keyToneClassName(key.ruledOut),
                  )}
                >
                  {key.label}
                </button>
              );
            })}
          </div>
        )}

        {step.kind === 'nucleus' && (
          <div
            className="grid w-full gap-(--key-gap)"
            style={keyGridStyle(KEY_COLUMNS.final)}
          >
            {step.keys.map((key) => {
              const ariaLabel = withRuledOutLabel(
                `韻母 ${key.piece}`,
                key.ruledOut,
              );
              return (
                <button
                  key={key.piece}
                  type="button"
                  aria-label={ariaLabel}
                  disabled={disabled || !key.fits}
                  onClick={(event) =>
                    handlePointerSafeClick(event, () => {
                      const isNasalAfterNoInitial =
                        key.kind === 'nasal' &&
                        activeChoice?.kind === 'noInitial';
                      sendPiece(
                        key.piece,
                        isNasalAfterNoInitial
                          ? { kind: 'nasalFinal', atText: text + key.piece }
                          : undefined,
                      );
                    })
                  }
                  className={cn(
                    pieceKeyBaseClassName,
                    keyToneClassName(key.ruledOut),
                  )}
                >
                  {key.label}
                </button>
              );
            })}
          </div>
        )}

        {step.kind === 'coda' && (
          <div
            className="grid w-full gap-(--key-gap)"
            style={keyGridStyle(KEY_COLUMNS.final)}
          >
            {step.keys.map((key) => {
              const isNoCoda = key.piece === '';
              const ariaLabel = isNoCoda
                ? '無韻尾'
                : withRuledOutLabel(
                    `韻尾 ${key.piece}（${key.label}）`,
                    key.ruledOut,
                  );
              return (
                <button
                  key={key.label}
                  type="button"
                  aria-label={ariaLabel}
                  disabled={disabled || !key.fits}
                  onClick={(event) =>
                    handlePointerSafeClick(event, () => {
                      if (isNoCoda) {
                        addChoice({ kind: 'noCoda', atText: text });
                      } else {
                        sendPiece(key.piece);
                      }
                    })
                  }
                  className={cn(
                    pieceKeyBaseClassName,
                    isNoCoda && 'text-xs font-medium',
                    keyToneClassName(key.ruledOut),
                  )}
                >
                  {key.label}
                </button>
              );
            })}
          </div>
        )}

        {step.kind === 'tone' && (
          <JyutpingToneRow
            toneMark={toneMark}
            disabled={disabled || !step.keys.every(({ fits }) => fits)}
            onTone={(tone) => sendPiece(tone)}
          />
        )}
      </div>

      {/* Action row: 提交 and ⌫ appear on every step */}
      <div className="flex w-full gap-1 sm:gap-1.5">
        <button
          type="button"
          aria-label="提交"
          disabled={disabled}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && event.repeat) {
              event.preventDefault();
            }
          }}
          onClick={(event) => handlePointerSafeClick(event, onSubmit)}
          className="bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:ring-ring flex h-11 flex-1 items-center justify-center rounded-lg px-2 text-xs font-semibold transition-colors select-none focus-visible:ring-2 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40"
        >
          <IconCornerDownLeft className="size-4" aria-hidden />
          <span className="ms-1">提交</span>
        </button>
        <button
          type="button"
          aria-label="刪除"
          disabled={disabled}
          onClick={(event) => handlePointerSafeClick(event, handleBackspace)}
          className={cn(
            'focus-visible:ring-ring flex h-11 flex-1 items-center justify-center rounded-lg px-2 text-xs font-semibold transition-colors select-none focus-visible:ring-2 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40',
            DEFAULT_KEY_CLASS_NAME,
          )}
        >
          <IconBackspace className="size-5" aria-hidden />
        </button>
      </div>
    </div>
  );
};
