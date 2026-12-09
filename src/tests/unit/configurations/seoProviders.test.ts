// @vitest-environment node

import { describe, expect, it } from 'vitest';
import { addresses } from '@/lib/addresses';
import type { SeoMeta } from '@/lib/pageSeo';
import { homePageSeo, seoProviders } from '@/configurations/seoProviders';
import type { Entry } from '@/configurations/types';

const idiom: Entry<'idioms'> = {
  id: 'aaaaaaaaaaaa',
  term: '菠蘿雞',
  termJyutping: 'bo1 lo4 gai1',
  answer: '靠黐',
  answerJyutping: 'kaau3 ci1',
  explanation: '形容人靠佔人便宜得到好處。',
  contentType: 'idioms',
  fileName: '菠蘿雞',
  contributors: [{ login: 'alice' }, { name: 'Bob' }, { login: 'carol' }],
  createdAt: '2026-04-02T00:00:00.000Z',
  updatedAt: '2026-04-10T00:00:00.000Z',
  content: '內容',
};

// Read like a crawler reads JSON-LD, without knowing the shape of each node
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const findNode = (seo: SeoMeta, type: string): any =>
  seo.jsonLd?.['@graph'].find((node) => node['@type'] === type);

describe('home page SEO', () => {
  const homePage = homePageSeo();

  // Search engines take the name of the site from its home page
  it('should name the site', () => {
    expect(findNode(homePage, 'WebSite')).toMatchObject({
      name: 'Cantonese.md',
      url: 'https://cantonese.md/',
    });
  });

  it('should publish the site as an organization with a logo', () => {
    const organization = findNode(homePage, 'Organization');

    expect(findNode(homePage, 'WebSite').publisher).toEqual({
      '@id': organization['@id'],
    });
    expect(organization).toMatchObject({
      name: 'Cantonese.md',
      url: 'https://cantonese.md/',
      logo: 'https://cantonese.md/assets/brand.webp',
      sameAs: ['https://github.com/rayyamhk/Cantonese.md'],
    });
  });

  it('should describe the home page as part of the site', () => {
    const webPage = findNode(homePage, 'WebPage');

    expect(webPage).toMatchObject({
      url: addresses.home.canonicalUrl,
      description: homePage.description,
      isPartOf: { '@id': findNode(homePage, 'WebSite')['@id'] },
    });
  });
});

describe('idiom SEO', () => {
  const listPage = seoProviders.idioms.listPage();
  const detailPage = seoProviders.idioms.detailPage(idiom);

  it('should use the canonical address of each page', () => {
    expect(listPage.canonicalUrl).toBe(addresses.list('idioms').canonicalUrl);
    expect(detailPage.canonicalUrl).toBe(addresses.entry(idiom).canonicalUrl);
  });

  it('should link the term to the term set declared on the list page', () => {
    const termSet = findNode(listPage, 'DefinedTermSet');
    const term = findNode(detailPage, 'DefinedTerm');

    expect(termSet['@id']).toBeTruthy();
    expect(term.inDefinedTermSet).toEqual({ '@id': termSet['@id'] });
  });

  // The set is the idioms, not the page that lists them
  it('should name the term set without the name of the site', () => {
    expect(findNode(listPage, 'DefinedTermSet').name).toBe(
      '廣東話歇後語大全：解構粵語民間智慧、意思與由來',
    );
  });

  it('should list the canonical address of every breadcrumb', () => {
    const breadcrumb = findNode(detailPage, 'BreadcrumbList');
    const items = breadcrumb.itemListElement.map(
      ({ item }: { item: string }) => item,
    );

    expect(items).toEqual([
      addresses.home.canonicalUrl,
      addresses.list('idioms').canonicalUrl,
      addresses.entry(idiom).canonicalUrl,
    ]);
  });

  it('should name the idiom in the title', () => {
    expect(detailPage.title).toBe(
      '菠蘿雞：歇後語解釋、典故由來及生活化例句 | Cantonese.md',
    );
  });

  it.each([
    ['ends with a period', '形容人孤寒。靠佔人便宜得到好處。'],
    ['does not end with a period', '形容人孤寒。靠佔人便宜得到好處'],
  ])('should describe an idiom whose explanation %s', (_, explanation) => {
    const seo = seoProviders.idioms.detailPage({ ...idiom, explanation });
    const description =
      '粵語歇後語「菠蘿雞──靠黐」，形容人孤寒。靠佔人便宜得到好處。立即查看更多有關依個歇後語嘅詳細解釋、典故由來及生活化例句。';

    expect(seo.description).toBe(description);
    expect(findNode(seo, 'WebPage').description).toBe(description);
  });

  // A definition, without the invitation to read the page
  it('should define the term by its answer and explanation', () => {
    expect(findNode(detailPage, 'DefinedTerm').description).toBe(
      '靠黐：形容人靠佔人便宜得到好處。',
    );
  });

  // Google shows FAQ results only for government and health sites, and expects
  // the questions to be on the page, which shows none
  it('should not mark up questions that the page does not show', () => {
    expect(findNode(detailPage, 'FAQPage')).toBeUndefined();
  });

  it('should tell when the entry was added and last updated', () => {
    expect(detailPage).toMatchObject({
      ogType: 'article', // Only an article shows its dates
      publishedTime: '2026-04-02T00:00:00.000Z',
      modifiedTime: '2026-04-10T00:00:00.000Z',
    });
  });

  it('should only name the authors with a known GitHub account', () => {
    expect(detailPage).toMatchObject({
      authors: ['https://github.com/alice', 'https://github.com/carol'],
    });
  });
});
