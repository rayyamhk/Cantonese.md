import type { RefObject } from 'react';
import { Link } from '@/components/ui/Link';
import { Typography } from '@/components/ui/Typography';
import {
  WORDLE_MAX_GUESSES,
  type WordleDictionary,
  type WordleState,
} from '@/features/jyutping/lib/jyutpingWordle';
import { splitSyllable } from '@/features/jyutping/lib/syllableParts';
import {
  getCloseGuessNotes,
  getToneFamily,
  getWordleHomophones,
  getWordleMinimalPairs,
  getWordleReportUrl,
  getWordleShareText,
} from '@/features/jyutping/lib/wordleBreakdown';
import { NextDay } from '../NextDay';
import { ShareButton } from '../ShareButton';

type WordleEndProps = {
  day: string;
  state: WordleState;
  dictionary: WordleDictionary;
  titleRef?: RefObject<HTMLParagraphElement | null>;
  onAnnounce: (message: string) => void;
  onNewDay: () => void;
};

export const WordleEnd = ({
  day,
  state,
  dictionary,
  titleRef,
  onAnnounce,
  onNewDay,
}: WordleEndProps) => {
  const { target, status, guesses } = state;
  const parts = splitSyllable(target.syllable);
  const closeGuesses = getCloseGuessNotes(guesses, target);
  const homophones = getWordleHomophones(target, dictionary);
  const toneFamily = getToneFamily(target, dictionary.shownCharacters);
  const minimalPairs = getWordleMinimalPairs(
    target,
    dictionary.shownCharacters,
  );
  const hasBreakdown =
    closeGuesses.length > 0 ||
    homophones.length > 1 ||
    toneFamily.length > 0 ||
    minimalPairs.length > 0;
  const shareText = getWordleShareText(day, state);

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

      {/* Learning breakdown: close guesses, homophones, tone family, minimal pairs */}
      {hasBreakdown && (
        <div className="bg-muted/35 flex w-full flex-col gap-3 rounded-2xl p-3.5 text-left text-sm">
          {closeGuesses.length > 0 && (
            <div className="flex flex-col gap-1">
              <Typography
                variant="caption"
                className="text-muted-foreground font-medium"
              >
                你估過嘅近音
              </Typography>
              <ul className="flex flex-col gap-1 text-xs leading-relaxed">
                {closeGuesses.map(({ guesses: matched, explanation }) => (
                  <li key={explanation} className="wrap-break-word">
                    <span className="font-mono font-medium">
                      {matched.join('、')}
                    </span>
                    {`：${explanation}`}
                  </li>
                ))}
              </ul>
            </div>
          )}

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
              <ul className="flex flex-col gap-1.5 text-xs leading-relaxed">
                {minimalPairs.map(({ character, syllable, label, reason }) => (
                  <li
                    key={syllable}
                    className="bg-background border-border flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 rounded-md border px-2.5 py-1.5"
                  >
                    <span className="inline-flex shrink-0 items-baseline gap-1">
                      <span className="text-sm font-medium">{character}</span>
                      <span className="text-muted-foreground font-mono">
                        {syllable}
                      </span>
                    </span>
                    <span className="text-muted-foreground wrap-break-word">
                      {reason ?? label}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <ShareButton text={shareText} onAnnounce={onAnnounce} />

      <NextDay
        day={day}
        readyMessage="今日嘅Wordle出咗喇！"
        onNewDay={onNewDay}
      />

      <Link
        href={getWordleReportUrl(target)}
        className="text-muted-foreground text-xs"
      >
        讀音有錯？話我哋知
      </Link>
    </div>
  );
};
