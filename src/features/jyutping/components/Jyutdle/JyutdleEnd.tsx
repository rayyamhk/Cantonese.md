import type { RefObject } from 'react';
import { Link } from '@/components/ui/Link';
import { Typography } from '@/components/ui/Typography';
import type { JyutdleState } from '@/features/jyutping/lib/jyutdle';
import {
  getJyutdleReportUrl,
  getJyutdleShareText,
} from '@/features/jyutping/lib/jyutdleBreakdown';
import { splitSyllable } from '@/features/jyutping/lib/syllableParts';
import { NextDay } from '../NextDay';
import { ShareButton } from '../ShareButton';

type JyutdleEndProps = {
  day: string;
  state: JyutdleState;
  titleRef?: RefObject<HTMLParagraphElement | null>;
  onAnnounce: (message: string) => void;
  onNewDay: () => void;
};

export const JyutdleEnd = ({
  day,
  state,
  titleRef,
  onAnnounce,
  onNewDay,
}: JyutdleEndProps) => {
  const { target, status, guesses } = state;
  const parts = splitSyllable(target.syllable);
  const shareText = getJyutdleShareText(day, state);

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
            ? `估中咗！用咗 ${guesses.length} 次`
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

      <ShareButton text={shareText} onAnnounce={onAnnounce} />

      <NextDay
        day={day}
        readyMessage="今日嘅Jyutdle出咗喇！"
        onNewDay={onNewDay}
      />

      <Link
        href={getJyutdleReportUrl(target)}
        className="text-muted-foreground text-xs"
      >
        讀音有錯？話我哋知
      </Link>
    </div>
  );
};
