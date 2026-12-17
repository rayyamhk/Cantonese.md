import type { ReactNode } from 'react';
import {
  IconBrandGithub,
  IconCalendar,
  IconGitCommit,
  IconShare,
  IconUsers,
} from '@tabler/icons-react';
import { Backdrop } from '@/components/Backdrop';
import { CopyButton } from '@/components/CopyButton';
import { JyutpingAccuracyNote } from '@/components/JyutpingAccuracyNote';
import { ListenButton } from '@/components/ListenButton';
import { Section } from '@/components/Section';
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
  const syllables = [
    ...entry.termJyutping.split(' '),
    ...entry.answerJyutping.split(' '),
  ].filter(Boolean);

  return (
    <Section className="flex flex-col items-center gap-6 text-center">
      <Backdrop />
      {children}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
        <CopyButton
          text={addresses.idiom(entry.fileName).shareUrl}
          icon={<IconShare className="animate-in zoom-in" />}
        >
          分享
        </CopyButton>
        <ButtonLink
          href={githubAddresses.idiomSource(entry.fileName)}
          variant="outline"
        >
          <IconBrandGithub />
          編輯
        </ButtonLink>
        <JyutpingToggle jyutping={jyutping} />
        <ListenButton
          syllables={syllables}
          pace="sentence"
          pressAgain="stop"
          variant="outline"
        >
          聽讀音
        </ListenButton>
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
            <Typography variant="muted">建立日期</Typography>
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
