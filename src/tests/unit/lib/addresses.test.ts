// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { contentTypes } from '@/configurations/registry';
import {
  addresses,
  bannerImageUrl,
  dataAddresses,
  githubAddresses,
  staticPageAddresses,
} from '@/lib/addresses';
import { homepage } from '../../../../package.json';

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

describe('githubAddresses', () => {
  const REPOSITORY = 'https://github.com/rayyamhk/Cantonese.md';

  it('should be the repository in package.json', () => {
    expect(githubAddresses.repository).toBe(REPOSITORY);
    expect(githubAddresses.repository).toBe(homepage);
  });

  it('should lead to the Markdown file of an entry on main, escaped', () => {
    expect(
      githubAddresses.entrySource({
        contentType: 'idioms',
        fileName: '菠蘿雞',
      }),
    ).toBe(
      `${REPOSITORY}/blob/main/src/contents/idioms/%E8%8F%A0%E8%98%BF%E9%9B%9E.md`,
    );
  });

  it('should fill in a new issue from a template', () => {
    const url = new URL(
      githubAddresses.newIssue({
        template: 'report.yml',
        title: '問題 & 錯誤',
        body: 'a=b',
      }),
    );

    expect(`${url.origin}${url.pathname}`).toBe(`${REPOSITORY}/issues/new`);
    expect(Object.fromEntries(url.searchParams)).toEqual({
      template: 'report.yml',
      title: '問題 & 錯誤',
      body: 'a=b',
    });
  });

  it('should lead to an account and its small picture', () => {
    expect(githubAddresses.profile('alice')).toBe('https://github.com/alice');
    expect(githubAddresses.profilePicture('alice')).toBe(
      'https://github.com/alice.png?size=32',
    );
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
