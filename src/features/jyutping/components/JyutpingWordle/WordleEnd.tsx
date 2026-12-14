import { type ReactNode, type RefObject, useState } from 'react';
import { IconShare } from '@tabler/icons-react';
import { CopyButton } from '@/components/CopyButton';
import { Button } from '@/components/ui/Button';
import { Link } from '@/components/ui/Link';
import { Typography } from '@/components/ui/Typography';
import {
  WORDLE_MAX_GUESSES,
  type WordleDictionary,
  type WordleState,
} from '@/features/jyutping/lib/jyutpingWordle';
import { splitSyllable } from '@/features/jyutping/lib/syllableParts';
import {
  getToneFamily,
  getWordleHomophones,
  getWordleMinimalPairs,
  getWordleReportUrl,
  getWordleShareText,
} from '@/features/jyutping/lib/wordleBreakdown';

const hasShareMenu = () =>
  typeof navigator !== 'undefined' &&
  'share' in navigator &&
  typeof matchMedia === 'function' &&
  matchMedia('(pointer: coarse)').matches;

type WordleEndProps = {
  day: string;
  state: WordleState;
  dictionary: WordleDictionary;
  titleRef?: RefObject<HTMLParagraphElement | null>;
  onAnnounce: (message: string) => void;
  next: ReactNode;
};

export const WordleEnd = ({
  day,
  state,
  dictionary,
  titleRef,
  onAnnounce,
  next,
}: WordleEndProps) => {
  const [canShare, setCanShare] = useState(hasShareMenu);
  const { target, status, guesses } = state;
  const parts = splitSyllable(target.syllable);
  const homophones = getWordleHomophones(target, dictionary);
  const toneFamily = getToneFamily(target);
  const minimalPairs = getWordleMinimalPairs(target);
  const hasBreakdown =
    homophones.length > 1 || toneFamily.length > 0 || minimalPairs.length > 0;
  const shareText = getWordleShareText(day, state);

  const share = async () => {
    try {
      await navigator.share({ text: shareText });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        setCanShare(false);
      }
    }
  };

  const shareProps = {
    size: 'lg',
    className: 'w-full max-w-xs gap-2',
  } as const;

  return (
    <div className="flex w-full flex-col items-center gap-4 border-t pt-4 text-center">
      <div className="flex flex-col items-center gap-1">
        <Typography
          ref={titleRef}
          variant="h4"
          as="p"
          tabIndex={-1}
          className="outline-none"
        >
          {status === 'won'
            ? `估中咗！用咗 ${guesses.length} / ${WORDLE_MAX_GUESSES} 次`
            : '差少少，聽日再挑戰！'}
        </Typography>
        <div className="mt-1 flex items-baseline gap-2.5">
          <span className="text-3xl font-bold">{target.character}</span>
          <span className="text-muted-foreground font-mono text-lg">
            {target.syllable}
          </span>
        </div>
        <Typography variant="caption" className="text-muted-foreground">
          {`聲母：${parts.initial || '冇'} ・ 韻母：${parts.final} ・ 第 ${parts.tone} 聲`}
        </Typography>
      </div>

      {/* Learning breakdown: homophones, tone family, minimal pairs */}
      {hasBreakdown && (
        <div className="bg-muted/35 flex w-full flex-col gap-3 rounded-2xl p-3.5 text-left text-sm">
          {homophones.length > 1 && (
            <div className="flex flex-col gap-1">
              <Typography
                variant="caption"
                className="text-muted-foreground font-medium"
              >
                同音字（{target.syllable}）
              </Typography>
              <div className="flex flex-wrap gap-1.5">
                {homophones.map((ch, index) => (
                  <span
                    key={ch}
                    className={
                      index === 0
                        ? 'bg-primary text-primary-foreground rounded-md px-2 py-0.5 font-semibold'
                        : 'bg-background border-border rounded-md border px-2 py-0.5'
                    }
                  >
                    {ch}
                  </span>
                ))}
              </div>
            </div>
          )}

          {toneFamily.length > 0 && (
            <div className="flex flex-col gap-1">
              <Typography
                variant="caption"
                className="text-muted-foreground font-medium"
              >
                同音唔同調
              </Typography>
              <div className="flex flex-wrap gap-1.5">
                {toneFamily.map(({ character, syllable }) => (
                  <span
                    key={syllable}
                    className="bg-background border-border inline-flex items-baseline gap-1 rounded-md border px-2 py-0.5 text-xs"
                  >
                    <span className="text-sm font-medium">{character}</span>
                    <span className="text-muted-foreground font-mono">
                      {syllable}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {minimalPairs.length > 0 && (
            <div className="flex flex-col gap-1">
              <Typography
                variant="caption"
                className="text-muted-foreground font-medium"
              >
                易撈亂對比
              </Typography>
              <div className="flex flex-wrap gap-1.5">
                {minimalPairs.map(({ character, syllable, label }) => (
                  <span
                    key={syllable}
                    className="bg-background border-border inline-flex items-baseline gap-1 rounded-md border px-2 py-0.5 text-xs"
                  >
                    <span className="text-muted-foreground">{label}</span>
                    <span className="text-sm font-medium">{character}</span>
                    <span className="text-muted-foreground font-mono">
                      {syllable}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {canShare ? (
        <Button {...shareProps} onClick={share}>
          <IconShare className="size-4" aria-hidden />
          分享成績
        </Button>
      ) : (
        <CopyButton
          {...shareProps}
          text={shareText}
          icon={<IconShare className="size-4" aria-hidden />}
          onAnnounce={onAnnounce}
        >
          分享成績
        </CopyButton>
      )}

      {next}

      <Link
        href={getWordleReportUrl(target)}
        className="text-muted-foreground text-xs"
      >
        讀音有錯？話我哋知
      </Link>
    </div>
  );
};
