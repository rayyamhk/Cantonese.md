import { addresses } from '@/lib/addresses';
import { getGithubProfileUrl } from '@/lib/utils';
import { type ContentType } from './registry';
import type { Entry } from './types';

export const siteName = 'Cantonese.md';
export const toTitle = (title: string) =>
  title.endsWith(`| ${siteName}`) ? title : `${title} | ${siteName}`;

export type SeoMeta = {
  title: string;
  description: string;
  canonicalUrl: string;
  jsonLd?: {
    '@context': 'https://schema.org';
    '@graph': Record<string, unknown>[];
  };
} & (
  | {
      ogType: 'website';
    }
  | {
      ogType: 'article';
      publishedTime: string;
      modifiedTime: string;
      authors: string[];
    }
);

type SeoProviders = {
  [K in ContentType]: {
    listPage: () => SeoMeta;
    detailPage: (entry: Entry<K>) => SeoMeta;
  };
};

const language = 'yue-Hant';

export const seoProviders: SeoProviders = {
  idioms: (() => {
    const listPageAddress = addresses.list('idioms');
    const breadcrumbList = [
      {
        '@type': 'ListItem',
        position: 1,
        name: '首頁',
        item: addresses.home.canonicalUrl,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: '歇後語',
        item: listPageAddress.canonicalUrl,
      },
    ];
    return {
      listPage: () => {
        const title = toTitle('廣東話歇後語大全：解構粵語民間智慧、意思與由來');
        const description =
          '收錄超過 200 個粵語歇後語，提供精準意思解釋、典故由來及生活化例句。暸解粵語文化必備手冊，助你探索和掌握最道地嘅粵語民間智慧。';
        const definedTermSetId = listPageAddress.jsonLdId('defined_term_set');
        const breadcrumbId = listPageAddress.jsonLdId('breadcrumb');
        return {
          title,
          description,
          canonicalUrl: listPageAddress.canonicalUrl,
          ogType: 'website',
          jsonLd: {
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'WebPage',
                '@id': listPageAddress.canonicalUrl,
                url: listPageAddress.canonicalUrl,
                name: title,
                description,
                inLanguage: language,
                breadcrumb: {
                  '@id': breadcrumbId,
                },
                mainEntity: {
                  '@id': definedTermSetId,
                },
              },
              {
                '@type': 'BreadcrumbList',
                '@id': breadcrumbId,
                itemListElement: breadcrumbList,
              },
              {
                '@type': 'DefinedTermSet',
                '@id': definedTermSetId,
                name: title,
                description,
                url: listPageAddress.canonicalUrl,
                inLanguage: language,
              },
            ],
          },
        };
      },
      detailPage: (entry) => {
        const title = toTitle(
          `${entry.term}：歇後語解釋、典故由來及生活化例句`,
        );
        const explanationWithoutPeriod = entry.explanation.endsWith('。')
          ? entry.explanation.slice(0, -1)
          : entry.explanation;
        const description = `粵語歇後語「${entry.term}──${entry.answer}」，${explanationWithoutPeriod}。立即查看更多有關依個歇後語嘅詳細解釋、典故由來及生活化例句。`;
        const definition = `${entry.answer}：${entry.explanation}`;
        const address = addresses.entry(entry);
        const { canonicalUrl } = address;
        const defineTermId = address.jsonLdId('defined_term');
        const breadcrumbId = address.jsonLdId('breadcrumb');
        return {
          title,
          description,
          canonicalUrl,
          ogType: 'article',
          publishedTime: entry.createdAt,
          modifiedTime: entry.updatedAt,
          authors: entry.contributors
            .filter((contributor) => 'login' in contributor)
            .map(({ login }) => getGithubProfileUrl(login)),
          jsonLd: {
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'WebPage',
                '@id': canonicalUrl,
                url: canonicalUrl,
                name: title,
                description,
                inLanguage: language,
                breadcrumb: {
                  '@id': breadcrumbId,
                },
                mainEntity: {
                  '@id': defineTermId,
                },
              },
              {
                '@type': 'BreadcrumbList',
                '@id': breadcrumbId,
                itemListElement: [
                  ...breadcrumbList,
                  {
                    '@type': 'ListItem',
                    position: breadcrumbList.length + 1,
                    name: entry.term,
                    item: canonicalUrl,
                  },
                ],
              },
              {
                '@type': 'DefinedTerm',
                '@id': defineTermId,
                name: entry.term,
                description: definition,
                inDefinedTermSet: {
                  '@id': listPageAddress.jsonLdId('defined_term_set'),
                },
                url: canonicalUrl,
              },
              {
                '@type': 'FAQPage',
                '@id': address.jsonLdId('faq'),
                mainEntity: [
                  {
                    '@type': 'Question',
                    name: `「${entry.term}」呢句歇後語係咩意思？`,
                    acceptedAnswer: {
                      '@type': 'Answer',
                      text: definition,
                    },
                  },
                ],
              },
            ],
          },
        };
      },
    };
  })(),
};
