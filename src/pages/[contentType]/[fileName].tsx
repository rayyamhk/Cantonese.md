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
import type { ContentType } from '@/configurations/registry';
import { useJyutping } from '@/hooks/useJyutping';
import { addresses } from '@/lib/addresses';

export default function DetailPage<T extends ContentType>({
  entry,
  suggestions,
}: DetailPageProps<T>) {
  const { contentType } = entry;
  const seo = seoProviders[contentType].detailPage(entry);
  const jyutping = useJyutping(addresses.entry(entry).path);

  return (
    <Layout seo={seo}>
      <HeroSection entry={entry} jyutping={jyutping} />
      <Container>
        <MarkdownRenderer
          content={entry.content}
          converter={jyutping.converter}
        />
      </Container>
      <Suggestions
        contentType={contentType}
        initialEntries={suggestions}
        currentFileName={entry.fileName}
      />
    </Layout>
  );
}

export const getStaticPaths = routeHandlers.getDetailPageStaticPaths;

export const getStaticProps = routeHandlers.getDetailPageStaticProps;
