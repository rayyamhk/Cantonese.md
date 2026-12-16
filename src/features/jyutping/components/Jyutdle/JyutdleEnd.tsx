import type { ReactNode, RefObject } from 'react';
import { Link } from '@/components/ui/Link';
import { Typography } from '@/components/ui/Typography';
import type { JyutdleState } from '@/features/jyutping/lib/jyutdle';
import { getJyutdleReportUrl } from '@/features/jyutping/lib/jyutdleBreakdown';
import { splitSyllable } from '@/features/jyutping/lib/syllableParts';

type JyutdleEndProps = {
  state: JyutdleState;
  titleRef?: RefObject<HTMLParagraphElement | null>;
  children: ReactNode; // Sharing, and what is next
};

// Once a day's Jyutdle is over: how it went and the answer, to share, then the
// next day
export const JyutdleEnd = ({ state, titleRef, children }: JyutdleEndProps) => {
  const { target, status, guesses } = state;
  const parts = splitSyllable(target.syllable);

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

      {children}

      <Link
        href={getJyutdleReportUrl(target)}
        className="text-muted-foreground text-xs"
      >
        讀音有錯？話我哋知
      </Link>
    </div>
  );
};
