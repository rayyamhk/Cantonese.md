import { IconArrowRight } from '@tabler/icons-react';
import { Section } from '@/components/Section';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { Typography } from '@/components/ui/Typography';
import { Layout } from '@/features/appShell/components/Layout';
import { GuessingGame } from '@/features/idioms/components/GuessingGame';
import { HeroSection } from '@/features/idioms/components/HeroSection';
import { JyutpingGames } from '@/features/idioms/components/JyutpingGames';
import { MarkdownRenderer } from '@/features/idioms/components/MarkdownRenderer';
import { useJyutpingReadings } from '@/features/idioms/hooks/useJyutpingReadings';
import { addresses } from '@/lib/addresses';
import { idiomPageSeo } from './IdiomPageSeo';
import type { IdiomPageProps } from './IdiomPageStaticProps';

export const IdiomPage = ({ entry }: IdiomPageProps) => {
  const seo = idiomPageSeo(entry);
  const jyutping = useJyutpingReadings(addresses.idiom(entry.fileName).path);

  return (
    <Layout seo={seo}>
      <HeroSection entry={entry} jyutping={jyutping}>
        <Typography variant="h1">
          {entry.term} ── {entry.answer}
        </Typography>
        <Typography variant="code" as="span" className="text-base">
          {entry.termJyutping} ── {entry.answerJyutping}
        </Typography>
      </HeroSection>
      <Section>
        <MarkdownRenderer
          content={entry.content}
          converter={jyutping.converter}
        />
      </Section>
      {/* Next.js keeps the state of a page when moving from one idiom to another.
          The key discards it, so that no round asks about the new idiom. */}
      <GuessingGame
        key={entry.fileName}
        exceptFileName={entry.fileName}
        footer={
          // The only link from an idiom to the others in the HTML, for readers
          // who don't play and for crawlers
          <div className="flex justify-center">
            <ButtonLink href={addresses.idioms.path} variant="link">
              睇全部歇後語
              <IconArrowRight />
            </ButtonLink>
          </div>
        }
      />
      <JyutpingGames />
    </Layout>
  );
};
