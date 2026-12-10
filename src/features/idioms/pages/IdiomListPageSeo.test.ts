// @vitest-environment node

import { describe, expect, it } from 'vitest';
import { addresses } from '@/lib/addresses';
import type { SeoMeta } from '@/lib/pageSeo';
import { idiomListPageSeo } from './IdiomListPageSeo';

// Read like a crawler reads JSON-LD, without knowing the shape of each node
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const findNode = (seo: SeoMeta, type: string): any =>
  seo.jsonLd['@graph'].find((node) => node['@type'] === type);

describe('idiom list page SEO', () => {
  const listPage = idiomListPageSeo();

  it('should use the canonical address of the list', () => {
    expect(listPage.canonicalUrl).toBe(addresses.idioms.canonicalUrl);
  });

  // The set is the idioms, not the page that lists them
  it('should name the term set without the name of the site', () => {
    expect(findNode(listPage, 'DefinedTermSet').name).toBe(
      '廣東話歇後語大全：解構粵語民間智慧、意思與由來',
    );
  });
});
