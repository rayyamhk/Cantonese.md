import { Container } from '@/components/Container';
import { HeroSection } from '@/components/content/HeroSection';
import { Suggestions } from '@/components/content/Suggestions';
import { Layout } from '@/components/Layout';
import { MarkdownRenderer } from '@/components/MarkdownRenderer';
import { Typography } from '@/components/ui/Typography';
import {
  routeHandlers,
  type DetailPageProps,
} from '@/configurations/routeHandlers';
import { seoProviders } from '@/configurations/seoProviders';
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
