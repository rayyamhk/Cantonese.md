import type { ContentType } from '@/configurations/registry';

const ORIGIN = 'https://cantonese.md';

// The homepage in package.json. Not imported from there, because the checks of
// a deployment load this module with Node, which would need { type: 'json' }.
const REPOSITORY = 'https://github.com/rayyamhk/Cantonese.md';

export type Address = {
  /** For links and navigation within the site. */
  path: string;
  /** The single permanent public location of the page. */
  canonicalUrl: string;
  /** The canonical URL with readable Chinese, for people to paste. */
  shareUrl: string;
  /** The id of a JSON-LD node that describes the page. */
  jsonLdId: (name: string) => string;
};

// Decodes Chinese only. Escaped ASCII such as %3F (?) must stay escaped.
const decodeNonAscii = (url: string) =>
  url.replace(/(?:%[89A-F][0-9A-F])+/g, decodeURIComponent);

const createAddress = (...segments: string[]): Address => {
  const encodedSegments = segments.map(encodeURIComponent);
  const path = `/${encodedSegments.join('/')}`;
  const canonicalUrl = `${ORIGIN}${path}`;

  return {
    path,
    canonicalUrl,
    // Always the production origin, so links copied from a preview deploy stay valid.
    shareUrl: decodeNonAscii(canonicalUrl),
    jsonLdId: (name) => `${ORIGIN}/#${[...encodedSegments, name].join(':')}`,
  };
};

export const addresses = {
  home: createAddress(),
  aboutUs: createAddress('about-us'),
  contribute: createAddress('contribute'),
  jyutpingPractice: createAddress('jyutping'),
  list: (contentType: ContentType) => createAddress(contentType),
  entry: (entry: { contentType: ContentType; fileName: string }) =>
    createAddress(entry.contentType, entry.fileName),
};

export const staticPageAddresses = [
  addresses.home,
  addresses.aboutUs,
  addresses.contribute,
  addresses.jyutpingPractice,
];

// The data that the build writes for the browser to load. They are not
// pages, so they have no canonical address of their own.
const DATA_DIRECTORY = '/api';

export const dataAddresses = {
  directory: DATA_DIRECTORY,
  entrySummaries: (contentType: ContentType) =>
    `${DATA_DIRECTORY}/${contentType}.json`,
};

// Where the site leads readers on GitHub: the repository, the source of an
// entry, a new issue and the accounts of contributors.
export const githubAddresses = {
  repository: REPOSITORY,
  entrySource: (entry: { contentType: ContentType; fileName: string }) =>
    `${REPOSITORY}/blob/main/src/contents/${entry.contentType}/${encodeURIComponent(
      entry.fileName,
    )}.md`,
  // From a template in .github/ISSUE_TEMPLATE, filled in for the reader to
  // send or change
  newIssue: (issue: { template: string; title: string; body: string }) =>
    `${REPOSITORY}/issues/new?${new URLSearchParams(issue)}`,
  profile: (login: string) => `https://github.com/${login}`,
  profilePicture: (login: string) => `https://github.com/${login}.png?size=32`,
};

export const bannerImageUrl = `${ORIGIN}/assets/brand_banner.png`;

export const logoImageUrl = `${ORIGIN}/assets/brand.webp`;
