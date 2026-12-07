import { Typography } from '@/components/ui/Typography';
import { Container } from '@/components/Container';
import { MarkdownRenderer } from '@/components/MarkdownRenderer';
import { Layout } from '@/components/Layout';
import { Suggestions } from '@/components/features/content/Suggestions';
import { HeroSection } from '@/components/features/content/HeroSection';
import { seoProviders } from '@/configurations/seoProviders';
import {
  routeHandlers,
  type DetailPageProps,
} from '@/configurations/routeHandlers';
import { useJyutping } from '@/hooks/useJyutping';
import { addresses } from '@/lib/addresses';

export default function IdiomPage({
  entry,
  suggestions,
}: DetailPageProps<'idioms'>) {
  const seo = seoProviders.idioms.detailPage(entry);
  const jyutping = useJyutping(addresses.entry(entry).path);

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
      <Suggestions
        contentType="idioms"
        initialEntries={suggestions}
        currentFileName={entry.fileName}
      />
    </Layout>
  );
}

export const getStaticPaths = routeHandlers.getDetailPageStaticPaths('idioms');

export const getStaticProps = routeHandlers.getDetailPageStaticProps('idioms');
