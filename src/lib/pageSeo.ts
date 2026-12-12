// What search engines and link previews learn about a page: its title, its
// description, its canonical address and its JSON-LD. Every page gets its SEO
// here, so that every title ends with the name of the site exactly once, and
// every page describes itself and its place in the site the same way.

import {
  addresses,
  bannerImageUrl,
  githubAddresses,
  logoImageUrl,
  type Address,
} from './addresses';

export const siteName = 'Cantonese.md';

// The language of every page
export const pageLanguage = 'yue-Hant';

export type JsonLdNode = { '@id': string } & Record<string, unknown>;

export type SeoMeta = {
  title: string; // Ends with the name of the site
  description: string;
  canonicalUrl: string;
  imageUrl: string; // For link previews
  jsonLd: {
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

type Crumb = { name: string; address: Address };

type Article = {
  publishedTime: string;
  modifiedTime: string;
  authors: string[]; // Each a web address
};

type PageSeoOptions = {
  address: Address;
  title: string; // Without the name of the site
  description: string;
  // For link previews, as a PNG of 1200 × 630. The banner of the site where
  // the page has none of its own.
  imageUrl?: string;
  // The pages from below the home page down to this one, which is last
  breadcrumb?: Crumb[];
  // What the page is about
  mainEntity?: JsonLdNode;
  // When an entry was published and updated, and by whom
  article?: Article;
};

const toBreadcrumbList = (id: string, crumbs: Crumb[]): JsonLdNode => ({
  '@type': 'BreadcrumbList',
  '@id': id,
  itemListElement: [{ name: '首頁', address: addresses.home }, ...crumbs].map(
    ({ name, address }, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name,
      item: address.canonicalUrl,
    }),
  ),
});

// Search engines take the name and logo of the site from its home page
const toSiteNodes = (description: string): JsonLdNode[] => {
  const { canonicalUrl, jsonLdId } = addresses.home;
  return [
    {
      '@type': 'WebSite',
      '@id': jsonLdId('website'),
      url: canonicalUrl,
      name: siteName,
      description,
      inLanguage: pageLanguage,
      publisher: { '@id': jsonLdId('organization') },
    },
    {
      '@type': 'Organization',
      '@id': jsonLdId('organization'),
      url: canonicalUrl,
      name: siteName,
      logo: logoImageUrl,
      sameAs: [githubAddresses.repository],
    },
  ];
};

export const pageSeo = ({
  address,
  title: pageTitle,
  description,
  imageUrl = bannerImageUrl,
  breadcrumb,
  mainEntity,
  article,
}: PageSeoOptions): SeoMeta => {
  const title = `${pageTitle} | ${siteName}`;
  const { canonicalUrl } = address;
  const isHome = address === addresses.home;
  const breadcrumbList =
    breadcrumb && toBreadcrumbList(address.jsonLdId('breadcrumb'), breadcrumb);
  const siteNodes = isHome ? toSiteNodes(description) : [];

  const webPage: JsonLdNode = {
    '@type': 'WebPage',
    '@id': canonicalUrl,
    url: canonicalUrl,
    name: title,
    description,
    inLanguage: pageLanguage,
    ...(isHome && { isPartOf: { '@id': siteNodes[0]!['@id'] } }),
    ...(breadcrumbList && { breadcrumb: { '@id': breadcrumbList['@id'] } }),
    ...(mainEntity && { mainEntity: { '@id': mainEntity['@id'] } }),
  };
  const jsonLd: SeoMeta['jsonLd'] = {
    '@context': 'https://schema.org',
    '@graph': [
      webPage,
      ...siteNodes,
      ...(breadcrumbList ? [breadcrumbList] : []),
      ...(mainEntity ? [mainEntity] : []),
    ],
  };

  return article
    ? {
        title,
        description,
        canonicalUrl,
        imageUrl,
        jsonLd,
        ogType: 'article',
        ...article,
      }
    : {
        title,
        description,
        canonicalUrl,
        imageUrl,
        jsonLd,
        ogType: 'website',
      };
};
