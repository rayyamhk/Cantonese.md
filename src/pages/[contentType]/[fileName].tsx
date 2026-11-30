import { Container } from '@/components/Container';
import { MarkdownRenderer } from '@/components/MarkdownRenderer';
import { Layout } from '@/components/Layout';
import { ContentGrid } from '@/components/features/content/ContentGrid';
import { HeroSection } from '@/components/features/content/HeroSection';
import { seoProviders } from '@/configurations/seoProviders';
import {
  routeHandlers,
  type DetailPageProps,
} from '@/configurations/routeHandlers';
import type { ContentType } from '@/configurations/registry';

export default function DetailPage<T extends ContentType>({
  entry,
}: DetailPageProps<T>) {
  const { contentType } = entry;
  const seo = seoProviders[contentType].detailPage(entry);

  return (
    <Layout seo={seo}>
      <HeroSection entry={entry} />
      <Container>
        <MarkdownRenderer content={entry.content} />
      </Container>
      <ContentGrid contentType={contentType} excludedId={entry.id} />
    </Layout>
  );
}

export const getStaticPaths = routeHandlers.getDetailPageStaticPaths;

export const getStaticProps = routeHandlers.getDetailPageStaticProps;
