// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  addresses,
  bannerImageUrl,
  dataAddresses,
  staticPageAddresses,
} from '@/lib/addresses';
import { contentTypes } from '@/configurations/registry';

describe('addresses', () => {
  it('should give the home page a single slash', () => {
    const { path, canonicalUrl, shareUrl, jsonLdId } = addresses.home;

    expect(path).toBe('/');
    expect(canonicalUrl).toBe('https://cantonese.md/');
    expect(shareUrl).toBe('https://cantonese.md/');
    expect(jsonLdId('breadcrumb')).toBe('https://cantonese.md/#breadcrumb');
  });

  it.each([
    [addresses.aboutUs, 'about-us'],
    [addresses.contribute, 'contribute'],
    [addresses.jyutpingPractice, 'jyutping'],
    [addresses.list('idioms'), 'idioms'],
  ])('should give %o no trailing slash', (address, name) => {
    expect(address.path).toBe(`/${name}`);
    expect(address.canonicalUrl).toBe(`https://cantonese.md/${name}`);
    expect(address.shareUrl).toBe(`https://cantonese.md/${name}`);
    expect(address.jsonLdId('breadcrumb')).toBe(
      `https://cantonese.md/#${name}:breadcrumb`,
    );
  });

  it('should encode an entry everywhere except its share link', () => {
    const { path, canonicalUrl, shareUrl, jsonLdId } = addresses.entry({
      contentType: 'idioms',
      fileName: '菠蘿雞',
    });

    expect(path).toBe('/idioms/%E8%8F%A0%E8%98%BF%E9%9B%9E');
    expect(canonicalUrl).toBe(
      'https://cantonese.md/idioms/%E8%8F%A0%E8%98%BF%E9%9B%9E',
    );
    expect(shareUrl).toBe('https://cantonese.md/idioms/菠蘿雞');
    expect(jsonLdId('faq')).toBe(
      'https://cantonese.md/#idioms:%E8%8F%A0%E8%98%BF%E9%9B%9E:faq',
    );
  });

  it('should keep characters with a URL meaning encoded in every form', () => {
    const { path, canonicalUrl, shareUrl, jsonLdId } = addresses.entry({
      contentType: 'idioms',
      fileName: '雞 ?#%/',
    });

    expect(path).toBe('/idioms/%E9%9B%9E%20%3F%23%25%2F');
    expect(canonicalUrl).toBe(
      'https://cantonese.md/idioms/%E9%9B%9E%20%3F%23%25%2F',
    );
    expect(shareUrl).toBe('https://cantonese.md/idioms/雞%20%3F%23%25%2F');
    expect(jsonLdId('faq')).toBe(
      'https://cantonese.md/#idioms:%E9%9B%9E%20%3F%23%25%2F:faq',
    );
  });

  it('should give the banner image an absolute URL', () => {
    expect(bannerImageUrl).toBe('https://cantonese.md/assets/brand_banner.png');
  });
});

describe('dataAddresses', () => {
  it('should put the entry summaries of each content type in its own file', () => {
    expect(dataAddresses.entrySummaries('idioms')).toBe('/api/idioms.json');
  });

  it('should keep every data file in one folder', () => {
    expect(
      contentTypes
        .map(dataAddresses.entrySummaries)
        .every((path) => path.startsWith(`${dataAddresses.directory}/`)),
    ).toBe(true);
    expect(dataAddresses.directory).toBe('/api');
  });
});

describe('staticPageAddresses', () => {
  it('should list exactly the static routes in src/pages', () => {
    const pagesDirectory = path.join(process.cwd(), 'src', 'pages');
    const routes = fs
      .globSync('**/*.tsx', { cwd: pagesDirectory })
      .filter((file) => !file.startsWith('_') && !file.includes('['))
      // A content type's own pages are not static pages
      .filter(
        (file) => !contentTypes.some((type) => file.startsWith(`${type}/`)),
      )
      .map((file) => `/${file.replace(/(^|\/)index\.tsx$|\.tsx$/, '')}`);

    expect(staticPageAddresses.map(({ path }) => path).toSorted()).toEqual(
      routes.toSorted(),
    );
  });
});
