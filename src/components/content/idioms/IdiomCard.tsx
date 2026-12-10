import { useRef, useState } from 'react';
import { IconArrowRight, IconRefresh } from '@tabler/icons-react';
import type { Cards } from '@/components/content/CardGrid';
import { buttonVariants } from '@/components/ui/Button';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { CardContent } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { Typography } from '@/components/ui/Typography';
import type { EntrySummary } from '@/configurations/types';
import { addresses } from '@/lib/addresses';
import { cn } from '@/lib/utils';
import { Paper } from './Paper';

type IdiomCardProps = {
  summary: EntrySummary<'idioms'>;
};

export const IdiomCard = ({ summary }: IdiomCardProps) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const linkRef = useRef<HTMLAnchorElement>(null);

  const onClick = (e: React.MouseEvent<HTMLDivElement>) => {
    // Only flip when user clicks on the card itself, not the link
    if (e.target !== linkRef.current) {
      e.preventDefault();
      setIsFlipped((prev) => !prev);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) {
      // Only flip when user focuses on the card itself, not the link
      e.preventDefault();
      setIsFlipped((prev) => !prev);
    }
  };

  const onPointerEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse') {
      setIsFlipped(true);
    }
  };

  const onPointerLeave = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse') {
      setIsFlipped(false);
    }
  };

  const onBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    if (e.relatedTarget === linkRef.current) {
      // User is tabbing to the link, don't flip back
      return;
    }

    setIsFlipped(false);
  };

  return (
    <div
      className="group perspective-distant"
      tabIndex={0}
      role="button"
      onClick={onClick}
      onKeyDown={onKeyDown}
      onBlur={onBlur}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      aria-expanded={isFlipped}
      aria-label={`歇後語咭片: ${summary.term}`}
    >
      <div
        className={cn(
          'relative aspect-5/7 transition-transform duration-700 transform-3d',
          isFlipped ? 'rotate-y-180' : '',
        )}
      >
        <Paper className={cardClassNames} aria-hidden={isFlipped}>
          <CardContent>
            <Typography variant="h3">{summary.term}</Typography>
            <Typography variant="code" as="span" className="mt-1">
              {summary.termJyutping}
            </Typography>
          </CardContent>
          <span
            className={buttonVariants({
              variant: 'ghost',
              className: cn(cardButtonClassNames, 'pointer-events-none'),
            })}
          >
            <IconRefresh />
            翻轉
          </span>
        </Paper>
        <Paper
          className={cn(cardClassNames, 'rotate-y-180')}
          aria-hidden={!isFlipped}
        >
          <CardContent>
            <Typography variant="h3">{summary.answer}</Typography>
            <Typography variant="code" as="span" className="mt-1">
              {summary.answerJyutping}
            </Typography>
          </CardContent>
          <ButtonLink
            href={addresses.idiom(summary.fileName).path}
            variant="link"
            tabIndex={isFlipped ? 0 : -1} // Only focusable when card is flipped
            ref={linkRef}
            className={cardButtonClassNames}
          >
            深入瞭解
            <IconArrowRight />
          </ButtonLink>
        </Paper>
      </div>
    </div>
  );
};

export const IdiomCardSkeleton = () => <Skeleton className="aspect-5/7" />;

const cardClassNames =
  'absolute inset-0 backface-hidden grid place-items-center text-center';

const cardButtonClassNames =
  'absolute bottom-3 md:bottom-6 inset-x-0 text-muted-foreground';

export const idiomCards: Cards<EntrySummary<'idioms'>> = {
  Card: IdiomCard,
  CardSkeleton: IdiomCardSkeleton,
};
