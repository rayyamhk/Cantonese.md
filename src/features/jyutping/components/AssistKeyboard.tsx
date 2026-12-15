import { Fragment, useState } from 'react';
import { IconBackspace, IconCornerDownLeft } from '@tabler/icons-react';
import {
  type AssistChoice,
  type AssistPhase,
  getAssistState,
} from '@/features/jyutping/lib/assistKeyboard';
import { cn } from '@/lib/utils';
import {
  DEFAULT_KEY_CLASS_NAME,
  handlePointerSafeClick,
  JyutpingToneRow,
  type KeyStatusProps,
} from './JyutpingToneRow';

type AssistKeyboardProps = KeyStatusProps & {
  text: string;
  onPiece: (piece: string) => void;
  onBackspace: (count: number) => void;
  onSubmit: () => void;
};

type StoredChoice =
  | { kind: 'noInitial'; atText: string; pendingNasal?: string }
  | { kind: 'noCoda'; atText: string }
  | { kind: 'nasalFinal'; atText: string };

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

const pieceKeyBaseClassName =
  'focus-visible:ring-ring flex h-11 min-w-0 items-center justify-center rounded-lg px-1 text-sm font-semibold transition-colors select-none focus-visible:ring-2 focus-visible:outline-none';

// Game-agnostic 粵拼輔助鍵盤: builds a Jyutping syllable in three steps
// (聲母 → 韻母 → 聲調). Fully controlled by `text`; only remembers silent
// choices (無聲母, 無韻尾) and nasal disambiguation while `text` stays unchanged.
export const AssistKeyboard = ({
  text,
  statuses,
  statusColours,
  onPiece,
  onBackspace,
  onSubmit,
}: AssistKeyboardProps) => {
  const [prevText, setPrevText] = useState(text);
  const [choice, setChoice] = useState<StoredChoice | undefined>(undefined);

  if (prevText !== text) {
    setPrevText(text);
    if (
      choice?.kind === 'noInitial' &&
      choice.pendingNasal &&
      text === choice.atText + choice.pendingNasal
    ) {
      setChoice({ kind: 'nasalFinal', atText: text });
    } else if (choice !== undefined) {
      setChoice(undefined);
    }
  } else if (choice?.kind === 'noInitial' && choice.pendingNasal) {
    setChoice({ kind: 'noInitial', atText: choice.atText });
  }

  const activeChoice: AssistChoice | undefined = choice
    ? choice.kind === 'noInitial'
      ? { kind: 'noInitial', atText: choice.atText }
      : choice
    : undefined;
  const statusProps: KeyStatusProps =
    statuses && statusColours ? { statuses, statusColours } : {};

  const { step, backspaceCount, backspaceClearsChoice } = getAssistState(
    text,
    activeChoice,
    statuses,
  );

  const handleBackspace = () => {
    if (backspaceClearsChoice) {
      setChoice(undefined);
    }
    if (backspaceCount > 0) {
      onBackspace(backspaceCount);
    }
  };

  const withRuledOutLabel = (base: string, ruledOut: boolean) =>
    ruledOut ? `${base}（唔喺入面）` : base;

  const keyToneClassName = (ruledOut: boolean) =>
    ruledOut && statusColours
      ? statusColours.absent.key
      : DEFAULT_KEY_CLASS_NAME;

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

      {/* Step keys */}
      {step.kind === 'initial' && (
        <div className="grid w-full grid-cols-4 gap-1 sm:gap-1.5">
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
                onClick={(event) =>
                  handlePointerSafeClick(event, () => {
                    if (isNoInitial) {
                      setChoice({ kind: 'noInitial', atText: text });
                    } else {
                      onPiece(key.piece);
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
        <div className="grid w-full grid-cols-3 gap-1 sm:gap-1.5">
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
                onClick={(event) =>
                  handlePointerSafeClick(event, () => {
                    if (
                      key.kind === 'nasal' &&
                      activeChoice?.kind === 'noInitial'
                    ) {
                      setChoice({
                        kind: 'noInitial',
                        atText: text,
                        pendingNasal: key.piece,
                      });
                    }
                    onPiece(key.piece);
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
        <div className="grid w-full grid-cols-3 gap-1 sm:gap-1.5">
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
                onClick={(event) =>
                  handlePointerSafeClick(event, () => {
                    if (isNoCoda) {
                      setChoice({ kind: 'noCoda', atText: text });
                    } else {
                      onPiece(key.piece);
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
        <JyutpingToneRow {...statusProps} onTone={onPiece} />
      )}

      {/* Action row: 提交 and ⌫ appear on every step */}
      <div className="flex w-full gap-1 sm:gap-1.5">
        <button
          type="button"
          aria-label="提交"
          onKeyDown={(event) => {
            if (event.key === 'Enter' && event.repeat) {
              event.preventDefault();
            }
          }}
          onClick={(event) => handlePointerSafeClick(event, onSubmit)}
          className="bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:ring-ring flex h-11 flex-1 items-center justify-center rounded-lg px-2 text-xs font-semibold transition-colors select-none focus-visible:ring-2 focus-visible:outline-none"
        >
          <IconCornerDownLeft className="size-4" aria-hidden />
          <span className="ms-1">提交</span>
        </button>
        <button
          type="button"
          aria-label="刪除"
          onClick={(event) => handlePointerSafeClick(event, handleBackspace)}
          className={cn(
            'focus-visible:ring-ring flex h-11 flex-1 items-center justify-center rounded-lg px-2 text-xs font-semibold transition-colors select-none focus-visible:ring-2 focus-visible:outline-none',
            DEFAULT_KEY_CLASS_NAME,
          )}
        >
          <IconBackspace className="size-5" aria-hidden />
        </button>
      </div>
    </div>
  );
};
