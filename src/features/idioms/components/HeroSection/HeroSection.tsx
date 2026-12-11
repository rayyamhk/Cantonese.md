import { useState, type ReactNode } from 'react';
import {
  IconBrandGithub,
  IconCalendar,
  IconCheck,
  IconGitCommit,
  IconShare,
  IconUsers,
} from '@tabler/icons-react';
import { Backdrop } from '@/components/Backdrop';
import { JyutpingAccuracyNote } from '@/components/JyutpingAccuracyNote';
import { Section } from '@/components/Section';
import { Button } from '@/components/ui/Button';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { Typography } from '@/components/ui/Typography';
import type { JyutpingReadingsState } from '@/features/idioms/hooks/useJyutpingReadings';
import type { IdiomEntry } from '@/features/idioms/lib/idiomSchema';
import { addresses, githubAddresses } from '@/lib/addresses';
import { getDateString } from '@/lib/utils';
import { ContributorAvatars } from './ContributorAvatars';
import { JyutpingFailure, JyutpingToggle } from './JyutpingToggle';

export const HeroSection = ({
  entry,
  jyutping,
  children,
}: {
  entry: IdiomEntry;
  jyutping: JyutpingReadingsState;
  children: ReactNode; // The heading, which differs between content types
}) => {
  const [isCopied, setIsCopied] = useState(false);

  const handleShare = async () => {
    if (typeof navigator === 'undefined') {
      return;
    }

    const { shareUrl } = addresses.idiom(entry.fileName);
    await navigator.clipboard.writeText(shareUrl);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <Section className="flex flex-col items-center gap-6 text-center">
      <Backdrop />
      {children}
      <div className="mt-2 flex items-center gap-3">
        <Button
          onClick={handleShare}
          className={
            isCopied
              ? 'bg-green-600 text-white hover:bg-green-700 dark:bg-green-600 dark:text-white dark:hover:bg-green-700'
              : ''
          }
        >
          {isCopied ? (
            <IconCheck className="animate-in zoom-in spin-in" />
          ) : (
            <IconShare className="animate-in zoom-in" />
          )}
          {isCopied ? '已複製' : '分享'}
        </Button>
        <ButtonLink
          href={githubAddresses.idiomSource(entry.fileName)}
          variant="outline"
        >
          <IconBrandGithub />
          編輯
        </ButtonLink>
        <JyutpingToggle jyutping={jyutping} />
      </div>
      {jyutping.isPressed && <JyutpingAccuracyNote />}
      {jyutping.hasFailed && <JyutpingFailure />}
      <div className="text-muted-foreground flex flex-col items-center justify-center gap-4 text-sm sm:flex-row sm:gap-8">
        {entry.contributors.length > 0 && (
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <IconUsers size={16} />
              <Typography variant="muted">貢獻者</Typography>
            </div>
            <ContributorAvatars contributors={entry.contributors} />
          </div>
        )}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <IconCalendar size={16} />
            <Typography variant="muted">創建日期</Typography>
          </div>
          <Typography className="text-sm" as="time" dateTime={entry.createdAt}>
            {getDateString(new Date(entry.createdAt))}
          </Typography>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <IconGitCommit size={16} />
            <Typography variant="muted">最後更新</Typography>
          </div>
          <Typography className="text-sm" as="time" dateTime={entry.updatedAt}>
            {getDateString(new Date(entry.updatedAt))}
          </Typography>
        </div>
      </div>
    </Section>
  );
};
