import { Container } from '@/shared/layout/Container';
import { Layout } from '@/shared/layout/Layout';
import { addresses } from '@/shared/lib/addresses';
import { useJyutping } from '@/shared/lib/useJyutping';
import { Typography } from '@/shared/ui/Typography';
import { HeroSection } from './HeroSection';
import { idiomEntrySeo } from './idiomSeo';
import type { IdiomPageProps } from './idiomStaticProps';
import { IdiomSuggestions } from './IdiomSuggestions';
import { MarkdownRenderer } from './MarkdownRenderer';

export const IdiomPage = ({ entry, suggestions }: IdiomPageProps) => {
  const seo = idiomEntrySeo(entry);
  const jyutping = useJyutping(addresses.idiom(entry.fileName).path);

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
      <Container>
        <MarkdownRenderer
          content={entry.content}
          converter={jyutping.converter}
        />
      </Container>
      <IdiomSuggestions
        initialEntries={suggestions}
        currentFileName={entry.fileName}
      />
    </Layout>
  );
};
