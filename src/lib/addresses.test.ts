// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  addresses,
  audioAddresses,
  githubAddresses,
  staticPageAddresses,
} from './addresses';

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
    [addresses.idioms, 'idioms'],
  ])('should give %o no trailing slash', (address, name) => {
    expect(address.path).toBe(`/${name}`);
    expect(address.canonicalUrl).toBe(`https://cantonese.md/${name}`);
    expect(address.shareUrl).toBe(`https://cantonese.md/${name}`);
    expect(address.jsonLdId('breadcrumb')).toBe(
      `https://cantonese.md/#${name}:breadcrumb`,
    );
  });

  it.each([
    [addresses.jyutpingPractice, 'practice'],
    [addresses.jyutpingConverter, 'converter'],
    [addresses.jyutpingLadder, 'ladder'],
    [addresses.jyutdle, 'jyutdle'],
  ])('should put %o under /jyutping', (address, name) => {
    expect(address.path).toBe(`/jyutping/${name}`);
    expect(address.canonicalUrl).toBe(`https://cantonese.md/jyutping/${name}`);
    expect(address.shareUrl).toBe(`https://cantonese.md/jyutping/${name}`);
    expect(address.jsonLdId('breadcrumb')).toBe(
      `https://cantonese.md/#jyutping:${name}:breadcrumb`,
    );
  });

  it('should encode an idiom everywhere except its share link', () => {
    const { path, canonicalUrl, shareUrl, jsonLdId } =
      addresses.idiom('菠蘿雞');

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
    const { path, canonicalUrl, shareUrl, jsonLdId } =
      addresses.idiom('雞 ?#%/');

    expect(path).toBe('/idioms/%E9%9B%9E%20%3F%23%25%2F');
    expect(canonicalUrl).toBe(
      'https://cantonese.md/idioms/%E9%9B%9E%20%3F%23%25%2F',
    );
    expect(shareUrl).toBe('https://cantonese.md/idioms/雞%20%3F%23%25%2F');
    expect(jsonLdId('faq')).toBe(
      'https://cantonese.md/#idioms:%E9%9B%9E%20%3F%23%25%2F:faq',
    );
  });
});

describe('audioAddresses', () => {
  it('should file the clip of each syllable in the clip directory', () => {
    expect(audioAddresses.clip('hong4')).toBe(
      'https://cdn.cantonese.md/jyutping/hong4.mp3',
    );
    expect(
      audioAddresses.clip('hong4').startsWith(audioAddresses.clipDirectory),
    ).toBe(true);
  });
});

describe('githubAddresses', () => {
  const REPOSITORY = 'https://github.com/rayyamhk/Cantonese.md';

  it('should be the repository in package.json', () => {
    const { homepage } = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), 'package.json'), 'utf8'),
    );

    expect(githubAddresses.repository).toBe(homepage);
  });

  it('should lead to the Markdown file of an idiom on main, escaped', () => {
    expect(githubAddresses.idiomSource('菠蘿雞')).toBe(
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
      // The idioms pages are not static pages
      .filter((file) => !file.startsWith('idioms/'))
      .map((file) => `/${file.replace(/(^|\/)index\.tsx$|\.tsx$/, '')}`);

    expect(staticPageAddresses.map(({ path }) => path).toSorted()).toEqual(
      routes.toSorted(),
    );
  });
});
