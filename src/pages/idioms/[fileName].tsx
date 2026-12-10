import { HeroSection } from '@/components/content/HeroSection';
import { MarkdownRenderer } from '@/components/MarkdownRenderer';
import { idiomEntrySeo } from '@/features/idioms/idiomSeo';
import {
  getIdiomStaticPaths,
  getIdiomStaticProps,
  type IdiomPageProps,
} from '@/features/idioms/idiomStaticProps';
import { IdiomSuggestions } from '@/features/idioms/IdiomSuggestions';
import { useJyutping } from '@/hooks/useJyutping';
import { addresses } from '@/lib/addresses';
import { Container } from '@/shared/layout/Container';
import { Layout } from '@/shared/layout/Layout';
import { Typography } from '@/shared/ui/Typography';

export default function IdiomPage({ entry, suggestions }: IdiomPageProps) {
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
}

export const getStaticPaths = getIdiomStaticPaths;

export const getStaticProps = getIdiomStaticProps;
