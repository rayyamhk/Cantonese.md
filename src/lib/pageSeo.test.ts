// @vitest-environment node

import { describe, expect, it } from 'vitest';
import { addresses, bannerImageUrl } from './addresses';
import { pageSeo, type SeoMeta } from './pageSeo';

// Read like a crawler reads JSON-LD, without knowing the shape of each node
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const findNode = (seo: SeoMeta, type: string): any =>
  seo.jsonLd['@graph'].find((node) => node['@type'] === type);

const aboutUs = pageSeo({
  address: addresses.aboutUs,
  title: '關於我哋',
  description: '暸解 Cantonese.md 嘅理念。',
});

describe('pageSeo', () => {
  it('should end the title with the name of the site', () => {
    expect(aboutUs.title).toBe('關於我哋 | Cantonese.md');
  });

  it('should describe the page as a website, not an article', () => {
    expect(aboutUs).toMatchObject({
      description: '暸解 Cantonese.md 嘅理念。',
      ogType: 'website',
    });
  });

  it('should show the banner of the site, unless the page has a picture', () => {
    expect(aboutUs.imageUrl).toBe(bannerImageUrl);

    const imageUrl = 'https://cantonese.md/assets/own.png';
    expect(
      pageSeo({
        address: addresses.aboutUs,
        title: '關於我哋',
        description: '',
        imageUrl,
      }),
    ).toMatchObject({ imageUrl });
  });

  it('should describe the page in JSON-LD', () => {
    expect(findNode(aboutUs, 'WebPage')).toEqual({
      '@type': 'WebPage',
      '@id': addresses.aboutUs.canonicalUrl,
      url: addresses.aboutUs.canonicalUrl,
      name: '關於我哋 | Cantonese.md',
      description: '暸解 Cantonese.md 嘅理念。',
      inLanguage: 'yue-Hant',
    });
  });

  it('should leave out a breadcrumb and a main entity it was not given', () => {
    expect(aboutUs.jsonLd['@graph']).toHaveLength(1);
  });

  describe('of a page under others', () => {
    const entry = addresses.idiom('菠蘿雞');
    const term = { '@type': 'DefinedTerm', '@id': entry.jsonLdId('term') };
    const seo = pageSeo({
      address: entry,
      title: '菠蘿雞',
      description: '靠黐',
      breadcrumb: [
        { name: '歇後語', address: addresses.idioms },
        { name: '菠蘿雞', address: entry },
      ],
      mainEntity: term,
    });

    it('should lead the breadcrumb from the home page down to the page', () => {
      const breadcrumb = findNode(seo, 'BreadcrumbList');

      expect(findNode(seo, 'WebPage').breadcrumb).toEqual({
        '@id': breadcrumb['@id'],
      });
      expect(breadcrumb.itemListElement).toEqual([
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
          item: addresses.idioms.canonicalUrl,
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: '菠蘿雞',
          item: entry.canonicalUrl,
        },
      ]);
    });

    it('should say what the page is about', () => {
      expect(findNode(seo, 'WebPage').mainEntity).toEqual({
        '@id': term['@id'],
      });
      expect(findNode(seo, 'DefinedTerm')).toEqual(term);
    });
  });

  it('should tell when an article was published and updated, and by whom', () => {
    const article = {
      publishedTime: '2026-04-02T00:00:00.000Z',
      modifiedTime: '2026-04-10T00:00:00.000Z',
      authors: ['https://github.com/alice'],
    };
    const seo = pageSeo({
      address: addresses.idiom('菠蘿雞'),
      title: '菠蘿雞',
      description: '靠黐',
      article,
    });

    expect(seo).toMatchObject({ ogType: 'article', ...article });
  });

  describe('of the home page', () => {
    const homePage = pageSeo({
      address: addresses.home,
      title: '開源粵語知識庫',
      description: '一個開源嘅粵語知識庫。',
    });

    // Search engines take the name of the site from its home page
    it('should name the site', () => {
      expect(findNode(homePage, 'WebSite')).toMatchObject({
        name: 'Cantonese.md',
        url: 'https://cantonese.md/',
        description: '一個開源嘅粵語知識庫。',
        inLanguage: 'yue-Hant',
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
      expect(findNode(homePage, 'WebPage')).toMatchObject({
        url: addresses.home.canonicalUrl,
        description: homePage.description,
        isPartOf: { '@id': findNode(homePage, 'WebSite')['@id'] },
      });
    });

    it('should not describe the site on any other page', () => {
      expect(findNode(aboutUs, 'WebSite')).toBeUndefined();
      expect(findNode(aboutUs, 'Organization')).toBeUndefined();
    });
  });
});
