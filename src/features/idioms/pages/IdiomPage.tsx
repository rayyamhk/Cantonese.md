import { Container } from '@/components/Container';
import { Layout } from '@/components/Layout';
import { Typography } from '@/components/ui/Typography';
import { HeroSection } from '@/features/idioms/components/HeroSection';
import { IdiomSuggestions } from '@/features/idioms/components/IdiomSuggestions';
import { MarkdownRenderer } from '@/features/idioms/components/MarkdownRenderer';
import { useJyutping } from '@/features/idioms/hooks/useJyutping';
import { addresses } from '@/lib/addresses';
import { idiomPageSeo } from './IdiomPageSeo';
import type { IdiomPageProps } from './IdiomPageStaticProps';

export const IdiomPage = ({ entry, suggestions }: IdiomPageProps) => {
  const seo = idiomPageSeo(entry);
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
